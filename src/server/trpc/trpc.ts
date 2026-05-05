import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import type { Context } from "./context";
import { hasRole } from "@/server/auth/rbac";
import { recordAudit } from "@/server/db/audit";
import type { Role } from "@/server/db/schema/rbac";

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

export function roleProcedure(required: Role | Role[]) {
  return protectedProcedure.use(async ({ ctx, next, path }) => {
    if (!hasRole(ctx.user.roles, required)) {
      await recordAudit({
        actorId: ctx.user.id,
        actorClerkId: ctx.user.clerkUserId,
        action: "access_denied",
        entity: "trpc.procedure",
        entityId: path,
        metadata: { required },
      });
      throw new TRPCError({ code: "FORBIDDEN" });
    }
    return next();
  });
}
