const assert = require('node:assert/strict');
const path = require('node:path');
const esbuild = require(process.env.LOGBOOK_ESBUILD || 'esbuild');
const { JSDOM } = require(process.env.LOGBOOK_JSDOM || 'jsdom');
const root = path.resolve(__dirname, '..');
const bundle = esbuild.buildSync({entryPoints:[path.join(__dirname,'timetable-entry.ts')], bundle:true,
  format:'iife', globalName:'ScheduleTest', write:false}).outputFiles[0].text;
const lesson = (subject='AI Design', group='JA-MO-02-26', time='15:30 - 16:30') =>
  `<app-schedule-lesson><div class="bg-primary schedule__lesson w-100 rounded-2"><div><div>${time}</div><div class="text-truncate w-100">${subject}</div></div><div><div class="w-100 d-flex align-items-center"><mat-icon>group</mat-icon><span class="text-truncate">${group}</span></div><div><mat-icon>group</mat-icon><span>13</span></div></div></div></app-schedule-lesson>`;
// Structure and displayed picker value captured from the live page on 2026-10-28.
const fixture = () => `<app-root><app-timetable><app-schedule-menu></app-schedule-menu><div sticky-element><input matinput disabled value="26.10.2026 - 01.11.2026"></div><div class="parent-sticky-container"><app-schedule-table><div class="schedule"><div class="schedule__name">28. 10. 2026</div><table><thead><tr><th class="mat-column-time"></th><th class="mat-column-monday">26, Pondělí</th><th class="mat-column-tuesday">27, Úterý</th></tr></thead><tbody><tr><td class="mat-column-time">15:00</td><td class="mat-column-monday">${lesson()}${lesson('Web Design','UIUXO-MO-09-25')}</td><td class="mat-column-tuesday">${lesson('Unity','JAO-TU-Y-11-21','16:40 - 17:40')}</td></tr></tbody></table></div></app-schedule-table></div></app-timetable></app-root>`;
function page() {
  const dom = new JSDOM(fixture(),{url:'https://lb.itstep.org/timetable',runScripts:'outside-only'});
  Object.defineProperty(dom.window.HTMLElement.prototype,'innerText',{get(){return this.textContent;},set(v){this.textContent=v;}});
  dom.window.eval(bundle);
  return dom;
}
const key = 'logbook-rework-calendar';
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function run() {
  const dom=page(), w=dom.window, api=w.ScheduleTest;
  assert.equal(w.document.querySelector('app-timetable-filters mat-form-field .mat-mdc-form-field-infix input'),null,'old selector reproduces the failure');
  const history={dateFrom:'2026-09-01T08:00:00.000Z',dateTo:'2026-09-01T09:00:00.000Z',subject:'History',group:'JA-TU-09-25'};
  w.localStorage.setItem(key,JSON.stringify([history]));
  api.getTableData();
  let events=JSON.parse(w.localStorage.getItem(key));
  assert.equal(events.length,4,'all lessons, including simultaneous groups, plus invoice history');
  const ai=events.find(e=>e.subject==='AI Design');
  assert.equal(ai.group,'JA-MO-02-26');
  assert.equal(new Date(ai.dateFrom).getDate(),26);
  assert.equal(new Date(ai.dateFrom).getHours(),15);
  assert.equal(new Date(ai.dateFrom).getMinutes(),30);
  assert.equal(events.find(e=>e.subject==='Unity').isOnline,true);
  api.getTableData();
  assert.equal(JSON.parse(w.localStorage.getItem(key)).length,4,'repeated rendering does not duplicate events');
  api.updateScheduleHeading();
  assert.match(w.document.querySelector('.schedule__name').textContent,/pondělí 26\. 10\. 2026 do 1\. 11\. 2026/);
  w.document.querySelector('input').value='31.02.2026 - 07.03.2026';
  assert.equal(api.getScheduleRange(),null,'invalid dates are not rolled into another month');
  w.document.querySelector('input').value='02.11.2026 - 08.11.2026';
  const before=w.localStorage.getItem(key);
  api.getTableData();
  assert.equal(w.localStorage.getItem(key),before,'old table is not assigned to the newly selected week');
  w.document.querySelector('.mat-column-monday').textContent='02, Pondělí';
  api.getTableData();
  assert.equal(JSON.parse(w.localStorage.getItem(key)).length,7,'next week is collected without deleting invoice history');
  w.document.querySelector('input').value='28.12.2026 – 03.01.2027';
  w.document.querySelector('.mat-column-monday').textContent='28, Pondělí';
  api.getTableData();
  assert.equal(JSON.parse(w.localStorage.getItem(key)).find(e=>e.dateFrom.startsWith('2026-12-28')).subject,'AI Design','year boundary');
  dom.window.close();

  const observed=page(), o=observed.window;
  let writes=0;
  const original=o.Storage.prototype.setItem;
  o.Storage.prototype.setItem=function(...args){writes++;return original.apply(this,args);};
  o.ScheduleTest.timetable();o.ScheduleTest.timetable();
  await wait(500);
  assert.equal(o.document.querySelectorAll('#download-ical').length,1,'export button uses new toolbar');
  assert.equal(o.document.querySelectorAll('#hideEmptyRows').length,1);
  assert.match(o.document.querySelector('.schedule__name').textContent,/Týden od pondělí/);
  const stableWrites=writes;
  await wait(400);
  assert.equal(writes,stableWrites,'observer settles rather than refreshing itself forever');
  o.document.querySelector('tbody .mat-column-tuesday').insertAdjacentHTML('beforeend',lesson('Late lesson','NEWO-TU-26','18:00 - 19:00'));
  await wait(400);
  assert.equal(JSON.parse(o.localStorage.getItem(key)).length,4,'late asynchronous lessons are collected');
  o.document.querySelector('#hideEmptyRows').click();
  await wait(400);
  assert.equal(o.document.querySelector('table').classList.contains('hide-empty-rows'),false,'checkbox choice survives refresh');
  // Re-render the entire table, as Angular does during navigation.
  const table=o.document.querySelector('table'); table.replaceWith(table.cloneNode(true));
  await wait(400);
  assert.equal(o.document.querySelectorAll('#download-ical').length,1);
  assert.equal(o.document.querySelector('table').classList.contains('hide-empty-rows'),false);
  let ical='';
  o.Blob=class {constructor(parts){ical=parts.join('');}};
  o.URL.createObjectURL=()=> 'blob:test';
  o.HTMLAnchorElement.prototype.click=function(){};
  o.localStorage.setItem(key,JSON.stringify([
    {...history,dateFrom:'2027-01-04T14:30:00.000Z',dateTo:'2027-01-04T15:30:00.000Z'},
    {...history,dateFrom:'2027-07-05T13:30:00.000Z',dateTo:'2027-07-05T14:30:00.000Z'}
  ]));
  o.document.querySelector('#download-ical').dispatchEvent(new o.MouseEvent('click',{bubbles:true,cancelable:true}));
  assert.match(ical,/DTSTART:20270104T143000Z/,'winter lesson remains the same UTC instant');
  assert.match(ical,/DTSTART:20270705T133000Z/,'summer lesson remains the same UTC instant');
  assert.equal((ical.match(/BEGIN:VEVENT/g)||[]).length,2);
  assert.ok(!ical.includes('Invalid Date'));
  observed.window.close();
  console.log('PASS: current DOM, all lessons, history, repeat capture, week changes, year boundary, observer lifecycle, heading, checkbox, winter/summer iCal times.');
}
module.exports = { fixture, lesson, bundle };
if (require.main === module) run().catch(error=>{console.error(error);process.exitCode=1;});
