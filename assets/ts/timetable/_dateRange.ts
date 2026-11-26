export interface ScheduleRange { from: Date; to: Date; }

function parseDate(day: string, month: string, year: string): Date | null {
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day) ? date : null;
}

// The picker moved out of app-timetable-filters. Never fall back to today's date.
export function getScheduleRange(): ScheduleRange | null {
  for (const input of document.querySelectorAll<HTMLInputElement>("app-timetable input")) {
    const dates = [...input.value.matchAll(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/g)];
    if (dates.length !== 2) continue;
    const from = parseDate(dates[0][1], dates[0][2], dates[0][3]);
    const to = parseDate(dates[1][1], dates[1][2], dates[1][3]);
    if (from && to && to >= from) return { from, to };
  }
  return null;
}

export function updateScheduleHeading(): void {
  const range = getScheduleRange();
  if (!range) return;
  const format = (date: Date) => date.toLocaleDateString("cs-CZ");
  const start = range.from.getDay() === 1 ? "pondělí " : "";
  document.querySelectorAll<HTMLElement>("app-schedule-table .schedule__name").forEach((heading) => {
    const text = `Týden od ${start}${format(range.from)} do ${format(range.to)}`;
    let label = heading.querySelector<HTMLElement>(".logbook-week-label");
    if (!label) {
      label = document.createElement("span");
      label.className = "logbook-week-label";
      heading.prepend(label);
      Object.assign(heading.style, { display: "flex", alignItems: "center",
        justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" });
    }
    // Angular can update its original text node again when changing weeks.
    // Keep that node in place, but suppress its misleading current date.
    heading.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) node.textContent = "";
    });
    if (label.textContent !== text) label.textContent = text;
  });
}
