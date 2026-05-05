import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  jsonb,
  uuid,
  index,
} from "drizzle-orm/pg-core";
import { organizations } from "./organizations";
import { appUsers } from "./rbac";

export const personTypeEnum = pgEnum("person_type", [
  "contact",
  "lead",
  "member",
  "team",
  "alumni",
]);

export const pipelineStageEnum = pgEnum("pipeline_stage", [
  "new",
  "discovery",
  "strategy",
  "enrollment",
  "closed_won",
  "closed_lost",
  "nurture",
]);

export const people = pgTable(
  "people",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    type: personTypeEnum("type").notNull().default("lead"),
    pipelineStage: pipelineStageEnum("pipeline_stage")
      .notNull()
      .default("new"),
    firstName: text("first_name"),
    lastName: text("last_name"),
    displayName: text("display_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    source: text("source"),
    sourceDetail: text("source_detail"),
    organizationId: uuid("organization_id").references(() => organizations.id),
    ownerId: uuid("owner_id").references(() => appUsers.id),
    notes: text("notes"),
    externalIds: jsonb("external_ids").$type<{
      stripeCustomerId?: string;
      ghlContactId?: string;
      acuityClientId?: string;
      clerkUserId?: string;
    }>(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => ({
    emailIdx: index("people_email_idx").on(t.email),
    ownerIdx: index("people_owner_idx").on(t.ownerId),
    stageIdx: index("people_stage_idx").on(t.pipelineStage),
    typeIdx: index("people_type_idx").on(t.type),
  }),
);

export type Person = typeof people.$inferSelect;
export type NewPerson = typeof people.$inferInsert;
