import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/routers/_app";
import { stageLabel, formatPercent } from "@/lib/format";
import { pipelineStageEnum } from "@/server/db/schema/people";

const KANBAN_STAGES = [
  "new",
  "discovery",
  "strategy",
  "enrollment",
  "closed_won",
  "nurture",
] as const satisfies ReadonlyArray<
  (typeof pipelineStageEnum.enumValues)[number]
>;

export default async function PipelinePage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const ctx = await createContext();
  const caller = appRouter.createCaller(ctx);

  const [counts, people, conversion] = await Promise.all([
    caller.people.countsByStage(),
    caller.people.list({ limit: 200 }),
    caller.calls.conversionRates({}),
  ]);

  const peopleByStage = new Map<string, typeof people>();
  for (const stage of KANBAN_STAGES) peopleByStage.set(stage, []);
  for (const p of people) {
    if (peopleByStage.has(p.pipelineStage)) {
      peopleByStage.get(p.pipelineStage)!.push(p);
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Pipeline</h2>
          <div className="row muted" style={{ gap: 16, fontSize: 13 }}>
            <span>
              Disc → Strat:{" "}
              <strong>{formatPercent(conversion.discoveryToStrategy)}</strong>
            </span>
            <span>
              Strat → Enrol:{" "}
              <strong>{formatPercent(conversion.strategyToEnrollment)}</strong>
            </span>
            <span>
              Enrol → Won:{" "}
              <strong>{formatPercent(conversion.enrollmentToWon)}</strong>
            </span>
          </div>
        </div>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${KANBAN_STAGES.length}, minmax(180px, 1fr))`,
          gap: 12,
          overflowX: "auto",
        }}
      >
        {KANBAN_STAGES.map((stage) => {
          const list = peopleByStage.get(stage) ?? [];
          return (
            <div
              key={stage}
              className="card"
              style={{ padding: 12, minHeight: 320 }}
            >
              <div
                className="row"
                style={{
                  justifyContent: "space-between",
                  marginBottom: 8,
                  fontWeight: 600,
                }}
              >
                <span>{stageLabel[stage]}</span>
                <span className="muted">{counts[stage] ?? 0}</span>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {list.length === 0 ? (
                  <div className="muted" style={{ fontSize: 12 }}>
                    Empty
                  </div>
                ) : (
                  list.map((p) => (
                    <Link
                      key={p.id}
                      href={{ pathname: `/sales/people/${p.id}` }}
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
                      <div style={{ fontWeight: 500 }}>{p.displayName}</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {p.source ?? "—"}
                        {p.email ? ` · ${p.email}` : ""}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
