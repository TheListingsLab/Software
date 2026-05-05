import { router, protectedProcedure } from "../trpc";

export const meRouter = router({
  whoami: protectedProcedure.query(({ ctx }) => ({
    id: ctx.user.id,
    email: ctx.user.email,
    displayName: ctx.user.displayName,
    roles: ctx.user.roles,
  })),
});
