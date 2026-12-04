import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppNav } from "@/components/app/app-nav";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Documents" };

async function Nav() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <AppNav user={{ name: session.name, company: session.company, sample: Boolean(session.sample) }} />;
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Suspense fallback={<div className="hidden w-[232px] shrink-0 border-r border-border bg-surface lg:block" />}>
        <Nav />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
