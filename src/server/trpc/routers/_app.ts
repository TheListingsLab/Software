import { router } from "../trpc";
import { healthRouter } from "./health";
import { meRouter } from "./me";

export const appRouter = router({
  health: healthRouter,
  me: meRouter,
});

export type AppRouter = typeof appRouter;
