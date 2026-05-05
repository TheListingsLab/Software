import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { appUsers, roleAssignments, type Role } from "@/server/db/schema/rbac";

export type SyncedUser = {
  id: string;
  clerkUserId: string;
  email: string;
  displayName: string | null;
  roles: Role[];
};

export async function syncUserFromClerk(input: {
  clerkUserId: string;
  email: string;
  displayName: string | null;
}): Promise<SyncedUser> {
  const existing = await db.query.appUsers.findFirst({
    where: eq(appUsers.clerkUserId, input.clerkUserId),
  });

  let userId: string;
  if (existing) {
    userId = existing.id;
    if (
      existing.email !== input.email ||
      existing.displayName !== input.displayName
    ) {
      await db
        .update(appUsers)
        .set({ email: input.email, displayName: input.displayName })
        .where(eq(appUsers.id, userId));
    }
  } else {
    const inserted = await db
      .insert(appUsers)
      .values({
        clerkUserId: input.clerkUserId,
        email: input.email,
        displayName: input.displayName,
      })
      .returning({ id: appUsers.id });
    userId = inserted[0]!.id;
  }

  const roles = await db.query.roleAssignments.findMany({
    where: eq(roleAssignments.userId, userId),
  });

  return {
    id: userId,
    clerkUserId: input.clerkUserId,
    email: input.email,
    displayName: input.displayName,
    roles: roles.map((r) => r.role),
  };
}
