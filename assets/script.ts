// file name: script.ts

// imports ---------------------------------------------------------------------
// import * as incl from "./ts/_incl"; // TODO: check for unnecessary parts
import { checkForUrlChanges, observeProgressBar } from "./ts/_loading/loading";
import { changeDocumentLanguage } from "./ts/_loading/language";
import { autoLogin, onLogout } from "./ts/_loading/autoLogin";
import { getTranslations } from "./ts/_loading/translations";
import { sidemenu } from "./ts/_loading/sidemenu";

import { attendance } from "./ts/attendance/attendance"; // TODO: incorporate replaceDates
import { homeworkMulti } from "./ts/homework/homework-multi";
import { homeworkSingle } from "./ts/homework/homework-single";

// import { homeworkEnhancements } from "./ts/presenceAddHomework"; //TODO + incorporate into attendance
import { timetable } from "./ts/timetable/timetable";
import { materials } from "./ts/materials/materials";

// init ------------------------------------------------------------------------

function anyOtherPageLoaded(url) {
  // console.log("Stránka je načtená: ", url);
}

function loginPageLoaded() {
  // console.log("Login, stránka je načtená");
  autoLogin();
}

function attendancePageLoaded() {
  // console.log("Přítomnost, stránka je načtená");
  attendance();
}

function homeworkMultiPageLoaded() {
  // console.log("Domácí úkoly multi, stránka je načtená");
  homeworkMulti();
}

function homeworkSinglePageLoaded() {
  // console.log("Domácí úkoly single, stránka je načtená");
  homeworkSingle();
}

function timetablePageLoaded() {
  // console.log("Rozvrh, stránka je načtená");
  timetable();
}

function materialsPageLoaded() {
  // console.log("Materiály, stránka je načtená");
  materials();
}

function withSidemenu(handler) {
  return (url) => {
    handler(url);
    sidemenu();
  };
}

const urlHandlers = {
  "https://lb.itstep.org/auth/login": withSidemenu(loginPageLoaded),
  "https://lb.itstep.org/attendance": withSidemenu(attendancePageLoaded),
  "https://lb.itstep.org/homework": withSidemenu(homeworkMultiPageLoaded),
  "https://lb.itstep.org/homework/homeworks": withSidemenu(
    homeworkSinglePageLoaded
  ),
  "https://lb.itstep.org/timetable": withSidemenu(timetablePageLoaded),
  "https://lb.itstep.org/materials": withSidemenu(materialsPageLoaded),
  default: withSidemenu(anyOtherPageLoaded),
};

(function () {
  changeDocumentLanguage();
  onLogout(); // needs to be added to all pages to prevent silent access
  getTranslations(); // get translations so we can use them later

  checkForUrlChanges(urlHandlers);
})();
