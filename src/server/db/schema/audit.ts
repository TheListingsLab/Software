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
import { appUsers } from "./rbac";

export const auditActionEnum = pgEnum("audit_action", [
  "create",
  "update",
  "delete",
  "login",
  "logout",
  "access_denied",
]);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    actorId: uuid("actor_id").references(() => appUsers.id),
    actorClerkId: text("actor_clerk_id"),
    action: auditActionEnum("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    metadata: jsonb("metadata"),
  },
  (t) => ({
    occurredAtIdx: index("audit_log_occurred_at_idx").on(t.occurredAt),
    entityIdx: index("audit_log_entity_idx").on(t.entity, t.entityId),
    actorIdx: index("audit_log_actor_idx").on(t.actorId),
  }),
);
