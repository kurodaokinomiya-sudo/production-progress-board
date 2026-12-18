import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const sources = await Promise.all(["Config.gs", "Parser.gs", "Repository.gs"].map(
  (name) => readFile(new URL(`../apps-script/${name}`, import.meta.url), "utf8"),
));

const fixedNow = "2026-09-24T03:04:05.000Z";

test("customer names use measured widths for preview and print and longer names can wrap", async () => {
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
  const layout = vm.runInNewContext(app.slice(app.indexOf("function labelCustomerLayout"), app.indexOf("function labelDueMonth")) + "\nlabelCustomerLayout");
  assert.match(layout(8), /--customer-lines: 1; --customer-columns: 8/);
  assert.match(layout(15.5), /--customer-lines: 2; --customer-columns: 9/);
  assert.match(layout(30), /--customer-lines: 4/);
  assert.match(app, /\.label-customer, \.label-product-name, \.label-spec-value/);
  assert.match(css, /\.label-print-sheet \.label-customer\s*\{[^}]*var\(--customer-fit\)/);
  assert.match(css, /\.label-customer\s*\{[^}]*word-break: break-all/);
});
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

async function sharedLabelFixture() {
  const h = await sheetsFixture(["apps-script/ProductMaster.gs", "src/intake-duplicates.js"]);
  const c = h.context;
  c.loadProductMaster_ = () => [{ productCode: "06-01-01", product: "鋭匙鉗子 ｱﾘｼﾞ", customer: "田中",
    shape: "直", bladeWidth: "3mm", specLength: "210", material: "西端" }];
  const base = { customer: "田中", product: "鋭匙鉗子", productCode: "06-01-01", specShape: "直",
    specLength: "21cm", bladeWidth: "3mm", quantity: 2, labelPrintStatus: "waiting" };
  const create = (id, overrides = {}) => c.saveJob({ ...base, id, serialNo: id, ...overrides });
  const settings = () => c.readSettings_();
  const read = (id) => c.decorateProductJobs_(c.readJobs_().filter((job) => job.id === id), settings())[0];
  const printItem = (job) => ({ id: job.id, version: job.version, content: c.productLabelSignature_(job) });
  const change = (job, keywords = ["白銅"]) => c.saveJob({ ...job, productLabelRule: {
    mode: "manual", keywords, expectedRules: settings().productLabelRules || "{}",
  } });
  return { ...h, c, create, settings, read, printItem, change };
}

test("共有材料表示を変えると別案件の旧ラベルを拒否し、一致する印刷済み案件だけ再印刷に戻す", async () => {
  const h = await sharedLabelFixture(), { c, create, read, change, printItem } = h;
  const editor = create("A"), waiting = create("B"), printed = create("C");
  const otherCustomer = create("D", { customer: "別得意先", labelPrintStatus: "printed" });
  const otherSpec = create("E", { specShape: "曲", labelPrintStatus: "printed" });
  const noLabel = create("F", { labelPrintStatus: "not_required" });
  const archived = create("G", { labelPrintStatus: "printed" });
  c.setJobArchived({ id: archived.id, version: archived.version, archived: true });
  const before = c.markLabelsPrinted({ requestId: "prior-print", jobs: [printItem(printed)] })[0];
  const stale = printItem(waiting);
  assert.match(stale.content, /ｱﾘｼﾞ/);

  const changed = change(editor);
  assert.match(printItem(read("B")).content, /白銅/);
  assert.equal(read("B").version, waiting.version, "waiting row need not be rewritten to reject old content");
  const writes = h.state.writes;
  assert.throws(() => c.markLabelsPrinted({ requestId: "stale-batch", jobs: [printItem(read("D")), stale] }), /新しいラベルを印刷/);
  assert.throws(() => c.markLabelsPrinted({ jobs: [{ id: waiting.id, version: waiting.version }] }), /新しいラベルを印刷/);
  assert.equal(h.state.writes, writes);
  const queued = read("C");
  assert.equal(queued.labelPrintStatus, "reprint");
  assert.equal(queued.labelPrintedAt, "");
  assert.equal(queued.version, before.version + 1);
  assert.deepEqual(Array.from(changed.relatedLabelJobs, (job) => job.id), ["C"]);
  for (const untouched of [otherCustomer, otherSpec, noLabel]) {
    assert.equal(read(untouched.id).labelPrintStatus, untouched.labelPrintStatus);
    assert.equal(read(untouched.id).version, untouched.version);
  }
  assert.equal(read("G").labelPrintStatus, "printed");
  const latest = c.markLabelsPrinted({ requestId: "new-batch", jobs: [printItem(read("B")), printItem(queued)] });
  assert.deepEqual(Array.from(latest, (job) => job.labelPrintStatus), ["printed", "printed"]);
});

test("共有材料の変更前に途中失敗した印刷確定は古い内容で再開せず、現行内容を一回ずつ確定する", async () => {
  const h = await sharedLabelFixture(), { c, create, read, change, printItem } = h;
  const editor = create("A"), first = create("B"), second = create("C");
  const request = { requestId: "before-change", jobs: [first, second].map(printItem) };
  h.state.beforeWrite = ({ name, row }) => {
    if (name === c.APP.SHEETS.JOBS && row === 4) throw new Error("synthetic second row failure");
  };
  assert.throws(() => c.markLabelsPrinted(request), /synthetic second row failure/);
  h.state.beforeWrite = null;
  assert.equal(read("B").labelPrintStatus, "printed");
  assert.equal(read("C").labelPrintStatus, "waiting");
  change(editor);
  assert.throws(() => c.markLabelsPrinted(request), /ラベル内容/);
  assert.equal(read("B").labelPrintStatus, "reprint");
  assert.equal(read("C").labelPrintStatus, "waiting");
  const current = { requestId: "after-change", jobs: [read("B"), read("C")].map(printItem) };
  c.markLabelsPrinted(current);
  const writes = h.state.writes;
  c.markLabelsPrinted(current);
  assert.equal(h.state.writes, writes);
  const audit = c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS).filter((row) => row.action === "label.print");
  assert.deepEqual(Array.from(audit, (row) => [row.entityId, JSON.parse(row.detailJson).requestId]),
    [["B", "before-change"], ["B", "after-change"], ["C", "after-change"]]);
});

test("取込名から共通の材料表示を作った場合も再印刷になる案件の旧形式セルを保つ", async () => {
  const h = await sharedLabelFixture(), { c, create, read } = h;
  const prior = create("LEGACY", { labelPrintStatus: "printed" });
  const persisted = h.grids.get(c.APP.SHEETS.JOBS)[1];
  const header = c.APP.JOB_HEADERS;
  persisted[header.indexOf("quantity")] = "4";
  persisted[header.indexOf("weldingStatus")] = "";
  persisted[header.indexOf("stockPlannedQuantity")] = "";
  const before = persisted.slice();
  const order = { ...prior, product: "鋭匙鉗子 白銅", serialNo: "FRESH" };
  c.appendIntake_({ id: "FRESH-INTAKE", sourceType: "text", sourceRef: "fresh-record", parsed: order, status: "pending" });
  assert.ok(c.approveIntake({ intakeId: "FRESH-INTAKE", order }).id);
  const after = h.grids.get(c.APP.SHEETS.JOBS)[1];
  const allowed = new Set(["labelPrintStatus", "labelPrintedAt", "updatedAt", "version"]);
  header.forEach((name, index) => { if (!allowed.has(name)) assert.equal(after[index], before[index], name); });
  assert.equal(read("LEGACY").labelPrintStatus, "reprint");
  assert.match(c.productLabelSignature_(read("LEGACY")), /白銅/);
});
