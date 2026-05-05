import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  integer,
  boolean,
  uuid,
  index,
} from "drizzle-orm/pg-core";
import { people } from "./people";

export const programTierEnum = pgEnum("program_tier", [
  "starter",
  "core",
  "elite",
  "mastermind",
]);

export const enrollmentStatusEnum = pgEnum("enrollment_status", [
  "pending",
  "active",
  "paused",
  "churned",
  "completed",
  "refunded",
]);

export const programs = pgTable("programs", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  tier: programTierEnum("tier").notNull().default("core"),
  priceCents: integer("price_cents").notNull().default(0),
  currency: text("currency").notNull().default("USD"),
  active: boolean("active").notNull().default(true),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    personId: uuid("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    programId: uuid("program_id")
      .notNull()
      .references(() => programs.id),
    status: enrollmentStatusEnum("status").notNull().default("pending"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    churnReason: text("churn_reason"),
    mrrCents: integer("mrr_cents").notNull().default(0),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    personIdx: index("enrollments_person_idx").on(t.personId),
    programIdx: index("enrollments_program_idx").on(t.programId),
    statusIdx: index("enrollments_status_idx").on(t.status),
  }),
);

export type Program = typeof programs.$inferSelect;
export type Enrollment = typeof enrollments.$inferSelect;
