import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/routers/_app";
import {
  callTypeLabel,
  outcomeLabel,
  objectionLabel,
  formatDateTime,
} from "@/lib/format";
import { TRPCError } from "@trpc/server";

export default async function CallDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const { id } = await params;
  const ctx = await createContext();
  const caller = appRouter.createCaller(ctx);

  let call;
  try {
    call = await caller.calls.get({ id });
  } catch (e) {
    if (e instanceof TRPCError && e.code === "NOT_FOUND") notFound();
    throw e;
  }

  return (
    <div className="stack">
      <Link href="/sales" className="muted" style={{ fontSize: 13 }}>
        ← Pipeline
      </Link>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>
          {callTypeLabel[call.type]} call ·{" "}
          <Link href={{ pathname: `/sales/people/${call.person.id}` }}>
            {call.person.displayName}
          </Link>
        </h2>
        <div className="muted" style={{ fontSize: 13 }}>
          {formatDateTime(call.occurredAt ?? call.createdAt)}
        </div>
      </section>

      <section className="card stack">
        <Row k="Outcome" v={outcomeLabel[call.outcome] ?? call.outcome} />
        <Row k="Objection" v={objectionLabel[call.objection] ?? call.objection} />
        <Row k="Intent" v={call.intentRating ? `${call.intentRating} / 5` : "—"} />
        <Row
          k="Duration"
          v={
            call.durationSeconds
              ? `${Math.round(call.durationSeconds / 60)} min`
              : "—"
          }
        />
        <Row
          k="Recording"
          v={
            call.recordingUrl ? (
              <a href={call.recordingUrl} target="_blank" rel="noreferrer">
                Open
              </a>
            ) : (
              "—"
            )
          }
        />
      </section>

      {call.notes && (
        <section className="card">
          <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
            Notes
          </div>
          <div style={{ whiteSpace: "pre-wrap" }}>{call.notes}</div>
        </section>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="row" style={{ justifyContent: "space-between" }}>
      <span className="muted">{k}</span>
      <span>{v}</span>
    </div>
  );
}
