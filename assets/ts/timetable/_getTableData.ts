import { getScheduleRange } from "./_dateRange";

const storageKey = "logbook-rework-calendar";
const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

function validEvent(item: any): boolean {
  return item && typeof item.subject === "string" && typeof item.group === "string" &&
    Number.isFinite(Date.parse(item.dateFrom)) && Number.isFinite(Date.parse(item.dateTo)) &&
    Date.parse(item.dateTo) > Date.parse(item.dateFrom);
}

function readLesson(lesson: Element, date: Date) {
  const time = lesson.querySelector(".schedule__lesson > div:first-child > div:first-child")?.textContent;
  const subject = lesson.querySelector(".schedule__lesson > div:first-child > div:nth-child(2)")?.textContent?.trim();
  const group = lesson.querySelector(".schedule__lesson > div:nth-child(2) > div:first-child span")?.textContent?.trim() ||
    lesson.querySelector(".schedule__lesson > div:nth-child(2) > div:first-child")?.textContent?.replace(/^\s*group\s*/, "").trim();
  const times = time?.match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
  if (!times || !subject || !group) throw new Error("Neznámá struktura lekce rozvrhu.");
  const [hourFrom, minuteFrom, hourTo, minuteTo] = times.slice(1).map(Number);
  if (hourFrom > 23 || hourTo > 23 || minuteFrom > 59 || minuteTo > 59)
    throw new Error("Neplatný čas lekce rozvrhu.");
  const from = new Date(date);
  const to = new Date(date);
  from.setHours(hourFrom, minuteFrom, 0, 0);
  to.setHours(hourTo, minuteTo, 0, 0);
  if (to <= from) to.setDate(to.getDate() + 1);
  return { dateFrom: from.toISOString(), dateTo: to.toISOString(),
    dateCreated: new Date().toISOString(), subject, group,
    isOnline: group.split("-")[0].includes("O") };
}

export function getTableData(): void {
  try {
    const range = getScheduleRange();
    const tables = document.querySelectorAll<HTMLTableElement>("app-schedule-table table");
    if (!range || !tables.length || document.querySelector("app-root mat-progress-bar")) return;
    const lessons = [];
    for (const table of tables) {
      // A picker can change before Angular replaces the previous week's table.
      const monday = table.querySelector("thead .mat-column-monday");
      if (monday && Number(monday.textContent?.match(/\d+/)?.[0]) !== range.from.getDate()) return;
      for (const row of table.querySelectorAll<HTMLTableRowElement>("tbody tr")) {
        for (const cell of row.querySelectorAll<HTMLTableCellElement>("td")) {
          if (cell.classList.contains("mat-column-time")) continue;
          const namedDay = days.findIndex((day) => cell.classList.contains(`mat-column-${day}`));
          const day = namedDay >= 0 ? namedDay : cell.cellIndex - 1;
          if (day < 0 || day > 6) continue;
          const date = new Date(range.from);
          date.setDate(date.getDate() + day);
          for (const lesson of cell.querySelectorAll("app-schedule-lesson"))
            lessons.push(readLesson(lesson, date));
        }
      }
    }
    if (!lessons.length) return;
    const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(stored)) throw new Error("Uložený rozvrh není seznam událostí.");
    // Preserve invoice history and concurrent lessons in different groups.
    const merged = new Map<string, any>();
    for (const item of [...stored.filter(validEvent), ...lessons])
      merged.set(`${item.dateFrom}|${item.group}`, item);
    const sorted = [...merged.values()].sort((a, b) => Date.parse(a.dateFrom) - Date.parse(b.dateFrom));
    localStorage.setItem(storageKey, JSON.stringify(sorted));
  } catch (error) {
    console.error("Logbook: nepodařilo se načíst rozvrh pro export.", error);
  }
}
