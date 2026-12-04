import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const sources = await Promise.all(["Config.gs", "Parser.gs", "Repository.gs"].map(
  (name) => readFile(new URL(`../apps-script/${name}`, import.meta.url), "utf8"),
));

const fixedNow = "2026-09-24T03:04:05.000Z";
class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [fixedNow])); }
}

function harness() {
  const values = [];
  const writes = [];
  let context;
  const sheet = {
    getLastRow: () => values.length + 1,
    getRange: (row, column, rowCount = 1, columnCount) => ({
      getValues: () => values.slice(row - 2, row - 2 + rowCount).map((entry) => entry.slice(column - 1, column - 1 + columnCount)),
      setValues: (newValues) => {
        newValues.forEach((newRow, rowIndex) => {
          const target = row - 2 + rowIndex;
          values[target] = [...newRow];
          writes.push({ rowNumber: row + rowIndex, values: [...newRow] });
        });
      },
    }),
  };
  context = vm.createContext({ requireAppAccess_: () => ({email: "owner@example.com", role: "owner", isOwner: true, isAdmin: true, canEdit: true}), requireAdminAccess_: () => ({email: "owner@example.com", role: "owner", isOwner: true, isAdmin: true, canEdit: true}), requireEditorAccess_: () => ({email: "owner@example.com", role: "owner", isOwner: true, isAdmin: true, canEdit: true}), requireOwnerAccess_: () => ({email: "owner@example.com", role: "owner", isOwner: true, isAdmin: true, canEdit: true}), getAccessSettings: () => ({emails: [], version: 1}),
    Date: FixedDate, Math, Number, Object, RegExp, String, Array, JSON,
    Utilities: { getUuid: () => "test-uuid" },
    SpreadsheetApp: { flush: () => {} },
  });
  vm.runInContext(sources.join("\n"), context);
  Object.assign(context, {
    getSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    ensureSystem_: () => {},
    withDocumentLock_: (callback) => callback(),
    appendLog_: () => {},
  });
  return {
    context,
    writes,
    addJobs: (jobs) => values.push(...jobs.map((entry) => context.jobToRow_(entry))),
    jobs: () => context.readJobs_(),
  };
}

function job(context, id, labelPrintStatus, overrides = {}) {
  const normalized = context.normalizeJobInput_({
    customer: "テスト商事", product: "ケリソンパンチ", quantity: 1,
    shippingStatus: "waiting", labelPrintStatus, ...overrides,
  }, null);
  return { ...normalized, id, version: overrides.version ?? 3, updatedAt: "2026-09-01T00:00:00.000Z", ...overrides };
}

test("印刷待ちと再印刷待ちを印刷済みに保存し、時刻と版数を更新する", () => {
  const fixture = harness();
  const { context, jobs } = fixture;
  fixture.addJobs([
    job(context, "JOB-WAITING", "waiting"),
    job(context, "JOB-REPRINT", "reprint", { version: 7, labelPrintedAt: "" }),
  ]);

  const updated = context.markLabelsPrinted({ jobs: [
    { id: "JOB-WAITING", version: 3 },
    { id: "JOB-REPRINT", version: 7 },
  ] });

  assert.deepEqual(updated.map((entry) => entry.labelPrintStatus), ["printed", "printed"]);
  assert.deepEqual(updated.map((entry) => entry.labelPrintedAt), [fixedNow, fixedNow]);
  assert.deepEqual(updated.map((entry) => entry.updatedAt), [fixedNow, fixedNow]);
  assert.deepEqual(updated.map((entry) => entry.version), [4, 8]);
  assert.deepEqual(jobs().map((entry) => [entry.id, entry.labelPrintStatus, entry.labelPrintedAt, entry.version]), [
    ["JOB-WAITING", "printed", fixedNow, 4],
    ["JOB-REPRINT", "printed", fixedNow, 8],
  ]);
});

test("指定外の案件はそのまま保持する", () => {
  const fixture = harness();
  const { context } = fixture;
  fixture.addJobs([
    job(context, "JOB-TARGET", "waiting"),
    job(context, "JOB-OTHER", "reprint", { version: 9, note: "変更しない" }),
  ]);
  const before = fixture.jobs()[1];

  context.markLabelsPrinted({ jobs: [{ id: "JOB-TARGET", version: 3 }] });

  assert.deepEqual(fixture.jobs()[1], before);
  assert.equal(fixture.writes.length, 1);
});

test("対象の版数が一つでも古ければ部分書込を行わない", () => {
  const fixture = harness();
  const { context } = fixture;
  fixture.addJobs([
    job(context, "JOB-FIRST", "waiting", { version: 2 }),
    job(context, "JOB-STALE", "reprint", { version: 5 }),
  ]);
  const before = fixture.jobs();

  assert.throws(() => context.markLabelsPrinted({ jobs: [
    { id: "JOB-FIRST", version: 2 },
    { id: "JOB-STALE", version: 4 },
  ] }), /別の端末で更新されています/);

  assert.deepEqual(fixture.jobs(), before);
  assert.equal(fixture.writes.length, 0);
});

async function retryFixture() {
  const h = await sheetsFixture();
  const c = h.context;
  const first = c.saveJob({ customer: "合成", product: "鋭匙鉗子", quantity: 4, labelPrintStatus: "waiting" });
  const process = { id: first.id, version: first.version, requestId: "fixture-process",
    stages: { welding: { status: "working", assignee: "豊" } } };
  const withProcess = c.saveJobProcess(process);
  const second = c.saveJob({ customer: "合成", product: "ケリソンパンチ", quantity: 5, labelPrintStatus: "waiting" });
  const request = { requestId: "fixture-print", jobs: [withProcess, second].map(({ id, version }) => ({ id, version })) };
  const printLogs = () => Array.from(c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS).filter(row => row.action === "label.print"),
    row => [row.entityId, JSON.parse(row.detailJson)]);
  return { ...h, c, process, withProcess, second, request, printLogs };
}

test("two-job label print retries the remaining job after the second row fails, keeping the first update and audit", async () => {
  const h = await retryFixture(), { c, withProcess, second, request } = h;
  h.state.beforeWrite = ({ name, row }) => {
    if (name === c.APP.SHEETS.JOBS && row === 3) throw new Error("synthetic second job failure");
  };
  assert.throws(() => c.markLabelsPrinted(request), /synthetic second job failure/);
  h.state.beforeWrite = null;
  const [printed, waiting] = c.readJobs_();
  assert.equal(printed.labelPrintStatus, "printed");
  assert.equal(waiting.labelPrintStatus, "waiting");
  assert.equal(h.printLogs().length, 1);

  const retried = c.markLabelsPrinted(request);
  assert.equal(retried[0].version, withProcess.version + 1);
  assert.equal(retried[0].labelPrintedAt, printed.labelPrintedAt);
  assert.equal(retried[1].version, second.version + 1);
  assert.equal(retried[1].labelPrintStatus, "printed");
  assert.deepEqual(h.printLogs().map(([id, detail]) => [id, detail.requestId]), [
    [withProcess.id, request.requestId], [second.id, request.requestId],
  ]);
  const writes = h.state.writes;
  assert.deepEqual(c.markLabelsPrinted(request), retried);
  assert.equal(c.saveJobProcess(h.process).version, retried[0].version, "the earlier process receipt was preserved");
  assert.equal(h.state.writes, writes);
});

for (const phase of ["beforeWrite", "afterWrite"]) {
  test(`label print reconciles one audit after a ${phase} audit error`, async () => {
    const h = await retryFixture(), { c, request } = h;
    h.state[phase] = ({ name, rows }) => {
      if (name === c.APP.SHEETS.LOG && rows[0][1] === "label.print") throw new Error("synthetic audit failure");
    };
    assert.throws(() => c.markLabelsPrinted(request), /synthetic audit failure/);
    h.state[phase] = null;
    const first = c.readJobs_()[0];
    assert.equal(first.labelPrintStatus, "printed");
    assert.equal(h.printLogs().length, phase === "beforeWrite" ? 0 : 1);

    const saved = c.markLabelsPrinted(request);
    assert.equal(saved[0].version, first.version);
    assert.equal(saved[0].labelPrintedAt, first.labelPrintedAt);
    assert.deepEqual(h.printLogs().map(([id, detail]) => [id, detail.printedAt]), Array.from(saved, row => [row.id, row.labelPrintedAt]));
  });
}

test("a real label edit blocks the old partially applied print operation and permits a new confirmation", async () => {
  const h = await retryFixture(), { c, request, second } = h;
  h.state.beforeWrite = ({ name, row }) => {
    if (name === c.APP.SHEETS.JOBS && row === 3) throw new Error("synthetic second job failure");
  };
  assert.throws(() => c.markLabelsPrinted(request), /synthetic second job failure/);
  h.state.beforeWrite = null;
  const first = c.readJobs_()[0];
  const changed = c.saveJob({ ...first, quantity: first.quantity + 1 });
  assert.equal(changed.labelPrintStatus, "reprint");
  const writes = h.state.writes;
  assert.throws(() => c.markLabelsPrinted(request), /別の端末で更新されています/);
  assert.equal(h.state.writes, writes);
  assert.equal(c.readJobs_()[1].labelPrintStatus, "waiting");

  const newPrint = c.markLabelsPrinted({ requestId: "fixture-reprint", jobs: [
    { id: changed.id, version: changed.version }, { id: second.id, version: second.version },
  ] });
  assert.deepEqual(Array.from(newPrint, job => job.labelPrintStatus), ["printed", "printed"]);
  assert.equal(newPrint[0].quantity, changed.quantity);
  assert.equal(h.printLogs().length, 3);
});
