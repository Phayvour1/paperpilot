import type { Metadata } from "next";
import { AutomationsWorkspace } from "@/components/automations/automations-workspace";

export const metadata: Metadata = { title: "Exports & automations" };

export default function AutomationsPage() {
  return <AutomationsWorkspace />;
}
