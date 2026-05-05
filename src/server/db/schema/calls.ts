import { sql } from "drizzle-orm";
import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  integer,
  jsonb,
  uuid,
  index,
} from "drizzle-orm/pg-core";
import { people } from "./people";
import { appUsers } from "./rbac";

export const callTypeEnum = pgEnum("call_type", [
  "discovery",
  "strategy",
  "enrollment",
  "coaching",
  "follow_up",
  "other",
]);

export const callOutcomeEnum = pgEnum("call_outcome", [
  "scheduled",
  "no_show",
  "rescheduled",
  "booked_strategy",
  "booked_enrollment",
  "closed_won",
  "closed_lost",
  "nurture",
  "completed",
]);

export const callObjectionEnum = pgEnum("call_objection", [
  "none",
  "price",
  "timing",
  "spouse",
  "fit",
  "competitor",
  "ghosted",
  "other",
]);

export const calls = pgTable(
  "calls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    personId: uuid("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    type: callTypeEnum("type").notNull(),
    outcome: callOutcomeEnum("outcome").notNull().default("scheduled"),
    objection: callObjectionEnum("objection").notNull().default("none"),
    intentRating: integer("intent_rating"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }),
    durationSeconds: integer("duration_seconds"),
    setterId: uuid("setter_id").references(() => appUsers.id),
    closerId: uuid("closer_id").references(() => appUsers.id),
    notes: text("notes"),
    recordingUrl: text("recording_url"),
    source: text("source"),
    externalIds: jsonb("external_ids").$type<{
      acuityAppointmentId?: string;
      ghlAppointmentId?: string;
      zoomMeetingId?: string;
    }>(),
    createdById: uuid("created_by_id").references(() => appUsers.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => ({
    personIdx: index("calls_person_idx").on(t.personId),
    setterIdx: index("calls_setter_idx").on(t.setterId),
    closerIdx: index("calls_closer_idx").on(t.closerId),
    typeIdx: index("calls_type_idx").on(t.type),
    outcomeIdx: index("calls_outcome_idx").on(t.outcome),
    occurredAtIdx: index("calls_occurred_at_idx").on(t.occurredAt),
  }),
);

export type Call = typeof calls.$inferSelect;
export type NewCall = typeof calls.$inferInsert;
