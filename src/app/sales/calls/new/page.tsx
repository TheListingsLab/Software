import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/routers/_app";
import { LogCallForm } from "./form";

export default async function NewCallPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const ctx = await createContext();
  const caller = appRouter.createCaller(ctx);
  const people = await caller.people.list({ limit: 200 });

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Log a call</h2>
      <LogCallForm people={people.map((p) => ({ id: p.id, name: p.displayName }))} />
    </div>
  );
}
