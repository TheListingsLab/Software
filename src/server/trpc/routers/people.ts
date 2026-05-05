import { z } from "zod";
import { and, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, roleProcedure } from "../trpc";
import { people, pipelineStageEnum, personTypeEnum } from "@/server/db/schema/people";
import { recordAudit } from "@/server/db/audit";

const salesAccess = ["sales", "success", "ops"] as const;

const personTypeSchema = z.enum(personTypeEnum.enumValues);
const pipelineStageSchema = z.enum(pipelineStageEnum.enumValues);

export const peopleRouter = router({
  list: roleProcedure([...salesAccess])
    .input(
      z
        .object({
          q: z.string().trim().min(1).optional(),
          type: personTypeSchema.optional(),
          stage: pipelineStageSchema.optional(),
          limit: z.number().int().min(1).max(200).default(100),
        })
        .default({}),
    )
    .query(async ({ ctx, input }) => {
      const params = input;
      const filters = [isNull(people.archivedAt)];
      if (params.type) filters.push(eq(people.type, params.type));
      if (params.stage) filters.push(eq(people.pipelineStage, params.stage));
      if (params.q) {
        const q = `%${params.q}%`;
        filters.push(
          or(
            ilike(people.displayName, q),
            ilike(people.email, q),
            ilike(people.phone, q),
          )!,
        );
      }

      return ctx.db
        .select()
        .from(people)
        .where(and(...filters))
        .orderBy(desc(people.updatedAt))
        .limit(params.limit);
    }),

  get: roleProcedure([...salesAccess])
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const row = await ctx.db.query.people.findFirst({
        where: eq(people.id, input.id),
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });
      return row;
    }),

  create: roleProcedure([...salesAccess])
    .input(
      z.object({
        firstName: z.string().trim().optional(),
        lastName: z.string().trim().optional(),
        displayName: z.string().trim().min(1).optional(),
        email: z.string().email().optional(),
        phone: z.string().trim().optional(),
        type: personTypeSchema.default("lead"),
        source: z.string().trim().optional(),
        sourceDetail: z.string().trim().optional(),
        notes: z.string().trim().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const fallback =
        [input.firstName, input.lastName].filter(Boolean).join(" ").trim() ||
        input.email ||
        "Unnamed";
      const displayName = input.displayName ?? fallback;

      const [row] = await ctx.db
        .insert(people)
        .values({
          ...input,
          displayName,
          ownerId: ctx.user.id,
        })
        .returning();

      await recordAudit({
        actorId: ctx.user.id,
        actorClerkId: ctx.user.clerkUserId,
        action: "create",
        entity: "people",
        entityId: row!.id,
        after: row,
      });

      return row!;
    }),

  updateStage: roleProcedure([...salesAccess])
    .input(
      z.object({
        id: z.string().uuid(),
        stage: pipelineStageSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const before = await ctx.db.query.people.findFirst({
        where: eq(people.id, input.id),
      });
      if (!before) throw new TRPCError({ code: "NOT_FOUND" });

      const [after] = await ctx.db
        .update(people)
        .set({ pipelineStage: input.stage, updatedAt: new Date() })
        .where(eq(people.id, input.id))
        .returning();

      await recordAudit({
        actorId: ctx.user.id,
        actorClerkId: ctx.user.clerkUserId,
        action: "update",
        entity: "people",
        entityId: input.id,
        before: { pipelineStage: before.pipelineStage },
        after: { pipelineStage: after!.pipelineStage },
      });

      return after!;
    }),

  countsByStage: roleProcedure([...salesAccess]).query(async ({ ctx }) => {
    const rows = await ctx.db
      .select({
        stage: people.pipelineStage,
        count: sql<number>`count(*)::int`,
      })
      .from(people)
      .where(isNull(people.archivedAt))
      .groupBy(people.pipelineStage);

    const byStage = Object.fromEntries(
      pipelineStageEnum.enumValues.map((s) => [s, 0]),
    ) as Record<(typeof pipelineStageEnum.enumValues)[number], number>;
    for (const r of rows) byStage[r.stage] = r.count;
    return byStage;
  }),
});
