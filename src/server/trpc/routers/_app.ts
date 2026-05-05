import { router } from "../trpc";
import { healthRouter } from "./health";
import { meRouter } from "./me";
import { peopleRouter } from "./people";
import { callsRouter } from "./calls";

export const appRouter = router({
  health: healthRouter,
  me: meRouter,
  people: peopleRouter,
  calls: callsRouter,
});

export type AppRouter = typeof appRouter;
