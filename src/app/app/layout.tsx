import type { Metadata } from "next";
import { Suspense } from "react";
import { AppNav } from "@/components/app/app-nav";

export const metadata: Metadata = { title: "App" };

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Suspense fallback={<div className="hidden w-[248px] shrink-0 border-r border-border lg:block" />}>
        <AppNav />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
