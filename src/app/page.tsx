import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

export default function Home() {
  return (
    <div className="container stack">
      <header className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ margin: 0 }}>Lab OS</h1>
        <div className="row">
          <SignedOut>
            <SignInButton mode="modal">
              <button>Sign in</button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <Link href="/dashboard">Dashboard</Link>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </header>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>The Listings Lab — internal platform</h2>
        <p className="muted">
          Phase 0 foundations: auth, RBAC, audit log, schema migrations.
        </p>
        <p className="muted">
          See <code>PLAN.md</code> for the full roadmap.
        </p>
      </section>
    </div>
  );
}
