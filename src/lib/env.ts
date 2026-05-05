import { z } from "zod";

const serverSchema = z.object({
  DATABASE_URL: z.string().url(),
  CLERK_SECRET_KEY: z.string().min(1),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const clientSchema = z.object({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
});

const isServer = typeof window === "undefined";

export const env = isServer
  ? { ...serverSchema.parse(process.env), ...clientSchema.parse(process.env) }
  : (clientSchema.parse({
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    }) as z.infer<typeof clientSchema> & z.infer<typeof serverSchema>);
