"use client";

import { useRouter } from "next/navigation";
import { ReceiptPrinter } from "@/components/ReceiptPrinter";

// Standalone preview of the receipt animation (handy for the demo video).
export default function ReceiptPreview() {
  const router = useRouter();
  return (
    <ReceiptPrinter
      onClose={() => router.push("/app")}
      data={{
        sample: true,
        kind: "setup",
        title: "Allowance set up",
        amount: "15,000 cNGN",
        rows: [
          ["To", "Ada · 0x5b38…ddC4"],
          ["Schedule", "every Friday"],
          ["Spend cap", "15,000 cNGN / week"],
          ["Allowlist", "child only"],
          ["Key expires", "90 days"],
          ["Parent", "0xA11C…0001 · Self ✓"],
        ],
        tx: "0x9f2c4b7e1a0d3c5e8f6a2b4c7d9e1f3a5b7c9d2e4f6a8b0c1d3e5f7a9b2c4d6e",
        at: "2026-11-28T09:00:00.000Z",
      }}
    />
  );
}
