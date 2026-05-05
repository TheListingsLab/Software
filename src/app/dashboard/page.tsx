import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { createContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/routers/_app";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const ctx = await createContext();
  const caller = appRouter.createCaller(ctx);
  const me = await caller.me.whoami();

  return (
    <div className="container stack">
      <header className="row" style={{ justifyContent: "space-between" }}>
        <Link href="/" style={{ fontWeight: 600 }}>
          Lab OS
        </Link>
        <UserButton afterSignOutUrl="/" />
      </header>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Today</h2>
        <p className="muted">Welcome, {me.displayName ?? me.email}.</p>
        <div className="row" style={{ gap: 12 }}>
          <Link href="/sales">→ Sales pipeline</Link>
          <Link href="/sales/calls/new">+ Log a call</Link>
        </div>
      </section>

      <section className="card">
        <h3 style={{ marginTop: 0 }}>Your access</h3>
        <div className="stack">
          <div>
            <span className="muted">User ID:</span>{" "}
            <code>{me.id}</code>
          </div>
          <div>
            <span className="muted">Email:</span> {me.email}
          </div>
          <div>
            <span className="muted">Roles:</span>{" "}
            {me.roles.length === 0 ? (
              <em className="muted">none assigned</em>
            ) : (
              me.roles.join(", ")
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
