import { z } from "zod";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { router, roleProcedure } from "../trpc";
import {
  calls,
  callTypeEnum,
  callOutcomeEnum,
  callObjectionEnum,
} from "@/server/db/schema/calls";
import { people, pipelineStageEnum } from "@/server/db/schema/people";
import { recordAudit } from "@/server/db/audit";

const salesAccess = ["sales", "success", "ops"] as const;

const callTypeSchema = z.enum(callTypeEnum.enumValues);
const callOutcomeSchema = z.enum(callOutcomeEnum.enumValues);
const callObjectionSchema = z.enum(callObjectionEnum.enumValues);

// Outcome → next pipeline stage. Drives the kanban automatically.
const OUTCOME_STAGE: Partial<
  Record<
    (typeof callOutcomeEnum.enumValues)[number],
    (typeof pipelineStageEnum.enumValues)[number]
  >
> = {
  booked_strategy: "strategy",
  booked_enrollment: "enrollment",
  closed_won: "closed_won",
  closed_lost: "closed_lost",
  nurture: "nurture",
};

export const callsRouter = router({
  list: roleProcedure([...salesAccess])
    .input(
      z
        .object({
          personId: z.string().uuid().optional(),
          type: callTypeSchema.optional(),
          since: z.date().optional(),
          limit: z.number().int().min(1).max(500).default(100),
        })
        .default({}),
    )
    .query(async ({ ctx, input }) => {
      const filters = [];
      if (input.personId) filters.push(eq(calls.personId, input.personId));
      if (input.type) filters.push(eq(calls.type, input.type));
      if (input.since) filters.push(gte(calls.occurredAt, input.since));

      return ctx.db
        .select()
        .from(calls)
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(calls.occurredAt), desc(calls.createdAt))
        .limit(input.limit);
    }),

  get: roleProcedure([...salesAccess])
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const row = await ctx.db.query.calls.findFirst({
        where: eq(calls.id, input.id),
        with: { person: true },
      });
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });
      return row;
    }),

  log: roleProcedure([...salesAccess])
    .input(
      z.object({
        personId: z.string().uuid(),
        type: callTypeSchema,
        outcome: callOutcomeSchema.default("completed"),
        objection: callObjectionSchema.default("none"),
        intentRating: z.number().int().min(1).max(5).optional(),
        occurredAt: z.date().default(() => new Date()),
        durationSeconds: z.number().int().min(0).optional(),
        notes: z.string().trim().optional(),
        recordingUrl: z.string().url().optional(),
        setterId: z.string().uuid().optional(),
        closerId: z.string().uuid().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.transaction(async (tx) => {
        const [row] = await tx
          .insert(calls)
          .values({ ...input, createdById: ctx.user.id })
          .returning();

        const nextStage = OUTCOME_STAGE[input.outcome];
        if (nextStage) {
          await tx
            .update(people)
            .set({ pipelineStage: nextStage, updatedAt: new Date() })
            .where(eq(people.id, input.personId));
        }
        return row!;
      });

      await recordAudit({
        actorId: ctx.user.id,
        actorClerkId: ctx.user.clerkUserId,
        action: "create",
        entity: "calls",
        entityId: result.id,
        after: result,
      });

      return result;
    }),

  conversionRates: roleProcedure([...salesAccess])
    .input(
      z
        .object({
          since: z.date().optional(),
        })
        .default({}),
    )
    .query(async ({ ctx, input }) => {
      const since =
        input.since ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const rows = await ctx.db
        .select({
          type: calls.type,
          outcome: calls.outcome,
          count: sql<number>`count(*)::int`,
        })
        .from(calls)
        .where(gte(calls.occurredAt, since))
        .groupBy(calls.type, calls.outcome);

      const totals: Record<string, number> = {};
      const byOutcome: Record<string, Record<string, number>> = {};
      for (const r of rows) {
        totals[r.type] = (totals[r.type] ?? 0) + r.count;
        byOutcome[r.type] = byOutcome[r.type] ?? {};
        byOutcome[r.type]![r.outcome] = r.count;
      }

      const rate = (
        type: (typeof callTypeEnum.enumValues)[number],
        outcomes: (typeof callOutcomeEnum.enumValues)[number][],
      ) => {
        const total = totals[type] ?? 0;
        if (!total) return 0;
        const hit = outcomes.reduce(
          (sum, o) => sum + (byOutcome[type]?.[o] ?? 0),
          0,
        );
        return hit / total;
      };

      return {
        discoveryToStrategy: rate("discovery", ["booked_strategy"]),
        strategyToEnrollment: rate("strategy", ["booked_enrollment"]),
        enrollmentToWon: rate("enrollment", ["closed_won"]),
        windowStart: since,
      };
    }),
});
