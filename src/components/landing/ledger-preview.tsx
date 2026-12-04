import { AlertTriangle, CheckCircle2, CopyX, Download, FileText, Image as ImageIcon, Search, Sigma } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A static rendering of the Documents screen for the hero. Every row is a real
 * document from the sample company, with the values PaperPilot extracts from it.
 */
type Row = {
  file: "pdf" | "png";
  vendor: string;
  number: string;
  type: string;
  date: string;
  amount: string;
  flag?: { icon: typeof Sigma; label: string; tone: "warning" | "danger" };
  status: "review" | "ready" | "approved";
  confidence: string;
};

const ROWS: Row[] = [
  { file: "pdf", vendor: "Harbor & Pine Print Co.", number: "HP-5521", type: "Invoice", date: "04 Nov", amount: "$2,430.00", flag: { icon: Sigma, label: "Off by $90.00", tone: "warning" }, status: "review", confidence: "93" },
  { file: "pdf", vendor: "Kestrel Analytics Ltd", number: "KA-INV-1187", type: "Invoice", date: "18 Nov", amount: "£5,880.00", flag: { icon: CopyX, label: "Duplicate", tone: "danger" }, status: "review", confidence: "96" },
  { file: "png", vendor: "Bukka Republic Café", number: "R-0932", type: "Receipt", date: "21 Nov", amount: "₦59,125.00", flag: { icon: AlertTriangle, label: "3 fields to check", tone: "warning" }, status: "review", confidence: "77" },
  { file: "pdf", vendor: "Voltgrid Energy Services", number: "VG-2209", type: "Invoice", date: "24 Nov", amount: "$2,014.50", status: "ready", confidence: "98" },
  { file: "pdf", vendor: "Cloudworks Lagos Ltd", number: "CWL-2026-0418", type: "Invoice", date: "12 Nov", amount: "₦1,795,250.00", status: "approved", confidence: "98" },
  { file: "pdf", vendor: "Sahel Office Supplies Ltd", number: "PO-2026-0342", type: "Purchase order", date: "09 Nov", amount: "₦4,205,400.00", status: "approved", confidence: "95" },
  { file: "pdf", vendor: "Swiftline Couriers", number: "SWL-0931", type: "Invoice", date: "28 Oct", amount: "₦511,700.00", status: "approved", confidence: "94" },
];

const STATUS = {
  review: { label: "Needs review", className: "text-warning" },
  ready: { label: "Ready", className: "text-primary" },
  approved: { label: "Approved", className: "text-success" },
};

export function LedgerPreview({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-surface shadow-[0_1px_0_rgb(0_0_0/0.03),0_30px_70px_-30px_rgb(15_20_30/0.35)]", className)}>
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
        <p className="text-[14px] font-semibold">Documents</p>
        <div className="flex items-center gap-1 text-[12.5px]">
          {[
            ["All", "31"],
            ["Needs review", "3"],
            ["Ready", "1"],
            ["Approved", "26"],
          ].map(([label, count], index) => (
            <span key={label} className={cn("rounded-md px-2 py-1", index === 1 ? "bg-surface-2 font-medium text-foreground" : "text-muted")}>
              {label} <span className="num text-subtle">{count}</span>
            </span>
          ))}
        </div>
        <div className="ml-auto hidden items-center gap-2 sm:flex">
          <span className="flex h-8 w-48 items-center gap-2 rounded-md border border-border px-2.5 text-[12.5px] text-subtle">
            <Search className="size-3.5" /> Vendor, number, amount
          </span>
          <span className="flex h-8 items-center gap-1.5 rounded-md bg-foreground px-3 text-[12.5px] font-medium text-background">
            <Download className="size-3.5" /> Export .xlsx
          </span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-border bg-surface-2/60 text-[11.5px] text-muted">
              <th className="py-2 pl-4 font-medium">Vendor</th>
              <th className="py-2 font-medium">Number</th>
              <th className="py-2 font-medium">Issued</th>
              <th className="py-2 pr-6 text-right font-medium">Amount</th>
              <th className="py-2 font-medium">Checks</th>
              <th className="py-2 text-right font-medium">Conf.</th>
              <th className="py-2 pr-4 pl-6 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.number} className="border-b border-border/70 last:border-0">
                <td className="py-2.5 pl-4">
                  <span className="flex items-center gap-2">
                    {row.file === "pdf" ? <FileText className="size-3.5 text-subtle" /> : <ImageIcon className="size-3.5 text-subtle" />}
                    <span className="font-medium">{row.vendor}</span>
                    <span className="hidden text-[12px] text-subtle xl:inline">{row.type}</span>
                  </span>
                </td>
                <td className="num py-2.5 text-[12.5px] text-muted">{row.number}</td>
                <td className="num py-2.5 text-[12.5px] text-muted">{row.date}</td>
                <td className="num py-2.5 pr-6 text-right font-medium">{row.amount}</td>
                <td className="py-2.5">
                  {row.flag ? (
                    <span className={cn("inline-flex items-center gap-1 text-[12px] font-medium", row.flag.tone === "danger" ? "text-danger" : "text-warning")}>
                      <row.flag.icon className="size-3.5" /> {row.flag.label}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12px] text-subtle">
                      <CheckCircle2 className="size-3.5" /> All passed
                    </span>
                  )}
                </td>
                <td className="num py-2.5 text-right text-[12.5px] text-muted">{row.confidence}%</td>
                <td className={cn("py-2.5 pr-4 pl-6 text-[12.5px] font-medium", STATUS[row.status].className)}>{STATUS[row.status].label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
