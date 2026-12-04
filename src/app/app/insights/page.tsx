import type { Metadata } from "next";
import { InsightsWorkspace } from "@/components/insights/insights-workspace";

export const metadata: Metadata = { title: "Spend" };

export default function InsightsPage() {
  return <InsightsWorkspace />;
}
