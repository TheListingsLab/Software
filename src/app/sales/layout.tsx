import Link from "next/link";
import { UserButton } from "@clerk/nextjs";

export default function SalesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container stack">
      <header className="row" style={{ justifyContent: "space-between" }}>
        <div className="row" style={{ gap: 24 }}>
          <Link href="/" style={{ fontWeight: 600 }}>
            Lab OS
          </Link>
          <nav className="row" style={{ gap: 16 }}>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/sales">Pipeline</Link>
            <Link href="/sales/calls/new">+ Log Call</Link>
          </nav>
        </div>
        <UserButton afterSignOutUrl="/" />
      </header>
      {children}
    </div>
  );
}
