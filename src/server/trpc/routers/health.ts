import { sql } from "drizzle-orm";
import { router, publicProcedure } from "../trpc";

export const healthRouter = router({
  ping: publicProcedure.query(() => ({ ok: true, ts: new Date().toISOString() })),
  db: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.execute(sql`select 1 as ok`);
    return { ok: rows.length === 1 };
  }),
});
