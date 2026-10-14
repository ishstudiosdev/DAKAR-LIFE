const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const code = ts.transpileModule(fs.readFileSync("lib/daily-expenses.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const moduleBox = { exports: {} };
new Function("module", "exports", "require", code)(moduleBox, moduleBox.exports, require);
const { dailyExpenses, expenseTotal, settleDailyExpenses } = moduleBox.exports;

const transit = dailyExpenses(false), car = dailyExpenses(true);
assert.equal(transit.length, 4);
assert.ok(expenseTotal(car) > expenseTotal(transit));
assert.equal(dailyExpenses(true, 14000).find(line => line.id === "transport").amount, 14000);
assert.equal(settleDailyExpenses(10000, "2026-10-12", "2026-10-12", false), null);
assert.equal(settleDailyExpenses(10000, null, "2026-10-12", false).paid, 0);
const due = settleDailyExpenses(10000, "2026-10-11", "2026-10-12", false);
assert.equal(due.paid, due.due);
assert.equal(settleDailyExpenses(100, "2026-10-11", "2026-10-12", false).paid, 100);
console.log("Passed: daily living costs, vehicle upkeep, free first day, single settlement, and low-balance protection.");
