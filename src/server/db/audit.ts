import "server-only";
import { db } from "./index";
import { auditLog } from "./schema/audit";

type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "login"
  | "logout"
  | "access_denied";

export type AuditEvent = {
  actorId?: string | null;
  actorClerkId?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown>;
};

export async function recordAudit(event: AuditEvent): Promise<void> {
  await db.insert(auditLog).values({
    actorId: event.actorId ?? null,
    actorClerkId: event.actorClerkId ?? null,
    action: event.action,
    entity: event.entity,
    entityId: event.entityId ?? null,
    before: event.before === undefined ? null : (event.before as object),
    after: event.after === undefined ? null : (event.after as object),
    metadata: event.metadata ?? null,
  });
}
