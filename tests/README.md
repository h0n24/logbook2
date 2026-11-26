# Timetable regression tests

The fixture reproduces the timetable DOM supplied from the live site on October 28, 2026. Tests cover the moved date picker, concurrent lessons, preserved invoicing history, week and year boundaries, asynchronous rendering, observer stability, the selected-week heading, checkbox state, and UTC iCal export in winter and summer.

From the repository root, install the test/build tools locally if they are not already available:

```sh
npm install --no-save esbuild jsdom
node tests/timetable.test.cjs
```

Run with the machine timezone set to Europe/Prague, matching the timetable. In PowerShell, the test process can use:

```powershell
$env:TZ = 'Europe/Prague'
node tests/timetable.test.cjs
```

Prepros remains the normal build workflow. The injected page script can also be rebuilt with:

```sh
npx esbuild assets/script.ts --bundle --minify --target=chrome110 --outfile=out/script-dist.js
```
