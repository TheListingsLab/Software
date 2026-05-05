import { sql } from "drizzle-orm";
import { pgTable, pgEnum, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const organizationTypeEnum = pgEnum("organization_type", [
  "brokerage",
  "partner",
  "vendor",
  "other",
]);

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  type: organizationTypeEnum("type").notNull().default("brokerage"),
  website: text("website"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});
