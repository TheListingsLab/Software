import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/routers/_app";
import {
  stageLabel,
  callTypeLabel,
  outcomeLabel,
  formatDateTime,
} from "@/lib/format";
import { TRPCError } from "@trpc/server";

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const { id } = await params;
  const ctx = await createContext();
  const caller = appRouter.createCaller(ctx);

  let person;
  try {
    person = await caller.people.get({ id });
  } catch (e) {
    if (e instanceof TRPCError && e.code === "NOT_FOUND") notFound();
    throw e;
  }

  const calls = await caller.calls.list({ personId: id, limit: 50 });

  return (
    <div className="stack">
      <Link href="/sales" className="muted" style={{ fontSize: 13 }}>
        ← Pipeline
      </Link>

      <section className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 style={{ margin: 0 }}>{person.displayName}</h2>
            <div className="muted" style={{ fontSize: 13 }}>
              {person.email ?? "—"} · {person.phone ?? "—"}
            </div>
          </div>
          <div className="muted" style={{ fontSize: 13, textAlign: "right" }}>
            <div>
              <strong>{stageLabel[person.pipelineStage]}</strong>
            </div>
            <div>{person.source ?? "Unknown source"}</div>
          </div>
        </div>
      </section>

      <section className="card">
        <div
          className="row"
          style={{ justifyContent: "space-between", marginBottom: 8 }}
        >
          <h3 style={{ margin: 0 }}>Calls ({calls.length})</h3>
          <Link href="/sales/calls/new">+ Log call</Link>
        </div>
        {calls.length === 0 ? (
          <div className="muted">No calls yet.</div>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {calls.map((c) => (
              <Link
                key={c.id}
                href={{ pathname: `/sales/calls/${c.id}` }}
                style={{
                  background: "#0e1217",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: 10,
                  color: "var(--fg)",
                  textDecoration: "none",
                  display: "block",
                }}
              >
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span>
                    <strong>{callTypeLabel[c.type]}</strong>{" "}
                    <span className="muted">· {outcomeLabel[c.outcome]}</span>
                  </span>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {formatDateTime(c.occurredAt ?? c.createdAt)}
                  </span>
                </div>
                {c.notes && (
                  <div
                    className="muted"
                    style={{
                      fontSize: 12,
                      marginTop: 4,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {c.notes}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>

      {person.notes && (
        <section className="card">
          <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
            Notes
          </div>
          <div style={{ whiteSpace: "pre-wrap" }}>{person.notes}</div>
        </section>
      )}
    </div>
  );
}
