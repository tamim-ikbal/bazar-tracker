export type MonthRow = {
  monthKey: string;
  monthLabel: string;
};

export function buildMonthRows(start: Date, end: Date): MonthRow[] {
  const rows: MonthRow[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const last = new Date(end.getFullYear(), end.getMonth(), 1);

  while (cursor <= last) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth() + 1;
    rows.push({
      monthKey: `${year}-${String(month).padStart(2, "0")}`,
      monthLabel: cursor.toLocaleString("en-US", {
        month: "long",
        year: "numeric"
      })
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return rows;
}
