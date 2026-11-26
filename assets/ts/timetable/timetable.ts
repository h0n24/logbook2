import { generateICalFromSchedule } from "./_generateICal";
import { getTableData } from "./_getTableData";
import { hideEmptyRows } from "./_hideEmpty";
import { updateScheduleHeading } from "./_dateRange";

let observer: MutationObserver | null = null;
let pending: ReturnType<typeof setTimeout> | undefined;

function refresh() {
  if (location.pathname !== "/timetable") return;
  getTableData();
  hideEmptyRows();
  updateScheduleHeading();
  generateICalFromSchedule();
}

function scheduleRefresh() {
  clearTimeout(pending);
  pending = setTimeout(refresh, 150);
}

export function timetable() {
  // Week changes and delayed lesson rendering do not necessarily navigate or
  // show a progress bar. One observer handles all table replacements.
  if (!observer) {
    const root = document.querySelector("app-root") || document.body;
    observer = new MutationObserver((records) => {
      if (location.pathname !== "/timetable") return;
      if (records.some((record) => {
        const element = record.target instanceof Element ? record.target : record.target.parentElement;
        return element?.closest("app-timetable") || [...record.addedNodes].some((node) =>
          node instanceof Element && (node.matches("app-timetable") || node.querySelector("app-timetable")));
      })) scheduleRefresh();
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    root.addEventListener("change", scheduleRefresh, true);
    root.addEventListener("input", scheduleRefresh, true);
    root.addEventListener("click", scheduleRefresh, true);
  }
  scheduleRefresh();
}
