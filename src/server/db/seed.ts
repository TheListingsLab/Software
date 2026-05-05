import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { eq } from "drizzle-orm";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

async function main() {
  const client = postgres(url!, { max: 1 });
  const db = drizzle(client, { schema, casing: "snake_case" });

  console.log("seeding programs…");
  const existingPrograms = await db.select().from(schema.programs);
  if (existingPrograms.length === 0) {
    await db.insert(schema.programs).values([
      { name: "Core Coaching", slug: "core", tier: "core", priceCents: 1200_00 },
      { name: "Elite Mastermind", slug: "elite", tier: "elite", priceCents: 2400_00 },
      { name: "Mastermind Inner Circle", slug: "mastermind", tier: "mastermind", priceCents: 5000_00 },
    ]);
  }

  console.log("seeding people…");
  const demoPeople = [
    { displayName: "Jordan Carter", email: "jordan@example.com", source: "FB Ad", pipelineStage: "discovery" as const },
    { displayName: "Maya Lee", email: "maya@example.com", source: "Referral", pipelineStage: "strategy" as const },
    { displayName: "Sam Patel", email: "sam@example.com", source: "Webinar", pipelineStage: "enrollment" as const },
    { displayName: "Riley Owens", email: "riley@example.com", source: "Podcast", pipelineStage: "closed_won" as const, type: "member" as const },
    { displayName: "Avery Kim", email: "avery@example.com", source: "FB Ad", pipelineStage: "new" as const },
    { displayName: "Drew Park", email: "drew@example.com", source: "IG Ad", pipelineStage: "nurture" as const },
  ];

  const peopleIds: Record<string, string> = {};
  for (const p of demoPeople) {
    const existing = await db.query.people.findFirst({
      where: eq(schema.people.email, p.email),
    });
    if (existing) {
      peopleIds[p.email] = existing.id;
      continue;
    }
    const [row] = await db.insert(schema.people).values(p).returning();
    peopleIds[p.email] = row!.id;
  }

  console.log("seeding calls…");
  const existingCalls = await db.select().from(schema.calls).limit(1);
  if (existingCalls.length === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    await db.insert(schema.calls).values([
      {
        personId: peopleIds["jordan@example.com"]!,
        type: "discovery",
        outcome: "booked_strategy",
        objection: "none",
        intentRating: 4,
        occurredAt: new Date(now - 2 * day),
        notes: "High intent. Wants to scale to 30 listings/year.",
      },
      {
        personId: peopleIds["maya@example.com"]!,
        type: "strategy",
        outcome: "booked_enrollment",
        objection: "spouse",
        intentRating: 4,
        occurredAt: new Date(now - 1 * day),
        notes: "Needs spouse buy-in. Booked enrollment for next week.",
      },
      {
        personId: peopleIds["sam@example.com"]!,
        type: "enrollment",
        outcome: "scheduled",
        objection: "none",
        intentRating: 5,
        scheduledAt: new Date(now + 2 * day),
        notes: "Hot — verbal yes pending payment plan review.",
      },
      {
        personId: peopleIds["riley@example.com"]!,
        type: "enrollment",
        outcome: "closed_won",
        objection: "none",
        intentRating: 5,
        occurredAt: new Date(now - 7 * day),
        durationSeconds: 45 * 60,
        notes: "Joined Elite. $24k/yr.",
      },
      {
        personId: peopleIds["drew@example.com"]!,
        type: "discovery",
        outcome: "nurture",
        objection: "timing",
        intentRating: 2,
        occurredAt: new Date(now - 14 * day),
        notes: "Not ready until Q3.",
      },
    ]);
  }

  await client.end();
  console.log("✓ seed complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
