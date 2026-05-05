import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "@/server/db";
import { syncUserFromClerk, type SyncedUser } from "@/server/auth/sync-user";

export type Context = {
  db: typeof db;
  user: SyncedUser | null;
};

export async function createContext(): Promise<Context> {
  const { userId } = await auth();
  if (!userId) return { db, user: null };

  const clerkUser = await currentUser();
  if (!clerkUser) return { db, user: null };

  const email = clerkUser.primaryEmailAddress?.emailAddress;
  if (!email) return { db, user: null };

  const displayName =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null;

  const user = await syncUserFromClerk({
    clerkUserId: userId,
    email,
    displayName,
  });

  return { db, user };
}
