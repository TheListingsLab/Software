import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

async function main() {
  const client = postgres(url!, { max: 1 });
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: "./src/server/db/migrations" });
  await client.end();
  console.log("✓ migrations applied");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
