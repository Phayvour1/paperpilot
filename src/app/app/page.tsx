import type { Metadata } from "next";
import { DocumentsWorkspace } from "@/components/app/documents-workspace";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return <DocumentsWorkspace />;
}
