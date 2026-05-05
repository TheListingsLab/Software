"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc-client";
import {
  callTypeLabel,
  outcomeLabel,
  objectionLabel,
} from "@/lib/format";

const TYPES = [
  "discovery",
  "strategy",
  "enrollment",
  "coaching",
  "follow_up",
  "other",
] as const;
const OUTCOMES = [
  "scheduled",
  "no_show",
  "rescheduled",
  "booked_strategy",
  "booked_enrollment",
  "closed_won",
  "closed_lost",
  "nurture",
  "completed",
] as const;
const OBJECTIONS = [
  "none",
  "price",
  "timing",
  "spouse",
  "fit",
  "competitor",
  "ghosted",
  "other",
] as const;

type Person = { id: string; name: string };

export function LogCallForm({ people }: { people: Person[] }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const log = trpc.calls.log.useMutation({
    onSuccess: async () => {
      await utils.people.invalidate();
      await utils.calls.invalidate();
      router.push("/sales");
      router.refresh();
    },
  });

  const [personId, setPersonId] = useState(people[0]?.id ?? "");
  const [type, setType] = useState<(typeof TYPES)[number]>("discovery");
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number]>("completed");
  const [objection, setObjection] =
    useState<(typeof OBJECTIONS)[number]>("none");
  const [intentRating, setIntentRating] = useState<number | "">("");
  const [notes, setNotes] = useState("");

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personId) return;
    log.mutate({
      personId,
      type,
      outcome,
      objection,
      intentRating: intentRating === "" ? undefined : Number(intentRating),
      notes: notes.trim() || undefined,
      occurredAt: new Date(),
    });
  };

  return (
    <form onSubmit={onSubmit} className="stack">
      <Field label="Person">
        <select
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          required
        >
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Type">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as (typeof TYPES)[number])}
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {callTypeLabel[t]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Outcome">
        <select
          value={outcome}
          onChange={(e) =>
            setOutcome(e.target.value as (typeof OUTCOMES)[number])
          }
        >
          {OUTCOMES.map((o) => (
            <option key={o} value={o}>
              {outcomeLabel[o]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Objection">
        <select
          value={objection}
          onChange={(e) =>
            setObjection(e.target.value as (typeof OBJECTIONS)[number])
          }
        >
          {OBJECTIONS.map((o) => (
            <option key={o} value={o}>
              {objectionLabel[o]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Intent (1–5)">
        <input
          type="number"
          min={1}
          max={5}
          value={intentRating}
          onChange={(e) =>
            setIntentRating(e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      </Field>
      <Field label="Notes">
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>
      {log.error && (
        <div style={{ color: "#ff7a7a" }}>{log.error.message}</div>
      )}
      <div className="row" style={{ gap: 8 }}>
        <button type="submit" disabled={log.isPending || !personId}>
          {log.isPending ? "Saving…" : "Log call"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="stack" style={{ gap: 4 }}>
      <span className="muted" style={{ fontSize: 12 }}>
        {label}
      </span>
      {children}
    </label>
  );
}
