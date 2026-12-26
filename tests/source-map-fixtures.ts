import { screen } from "@testing-library/react"
import type { SourceMapField } from "../src/ai/SourceMap"

export const source =
  "Vendor Northwind Traders. Invoice INV-2048. Total due $5,994.00. Terms Net 30. Remit to Northwind Traders."

export const fields: SourceMapField[] = [
  {
    id: "vendor",
    label: "Vendor",
    value: "Northwind Traders",
    spans: [
      { start: source.indexOf("Northwind Traders"), end: source.indexOf("Northwind Traders") + 17 },
      {
        start: source.lastIndexOf("Northwind Traders"),
        end: source.lastIndexOf("Northwind Traders") + 17,
      },
    ],
    confidence: 0.98,
  },
  {
    id: "invoice",
    label: "Invoice #",
    value: "INV-2048",
    spans: [{ start: source.indexOf("INV-2048"), end: source.indexOf("INV-2048") + 8 }],
    confidence: 91,
  },
  {
    id: "total",
    label: "Total due",
    value: "$5,994.00",
    spans: [
      { start: source.indexOf("Total due"), end: source.indexOf("Total due") + 9 },
      { start: source.indexOf("$5,994.00"), end: source.indexOf("$5,994.00") + 9 },
    ],
  },
  {
    id: "po",
    label: "Purchase order",
    value: "PO-7781",
    provenance: "not_in_input",
  },
  {
    id: "owner",
    label: "Account owner",
    value: "Priya Shah",
    provenance: "lookup",
    lookupSource: "Looked up in CRM",
  },
]

export function fieldOption(name: string | RegExp) {
  return screen.getByRole("button", { name })
}
