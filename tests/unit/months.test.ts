import { describe, expect, it } from "vitest";
import { buildMonthRows } from "@/lib/months";

describe("buildMonthRows", () => {
  it("returns inclusive month list", () => {
    const rows = buildMonthRows(new Date(2026, 0, 1), new Date(2026, 2, 20));

    expect(rows.map((item) => item.monthKey)).toEqual([
      "2026-01",
      "2026-02",
      "2026-03"
    ]);
  });
});
