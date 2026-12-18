import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import vm from "node:vm";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

async function mock() {
  const files = ["finished-stock-orders.js", "finished-stock.js", "materials.js", "intake-duplicates.js", "intake-learning.js", "app.js"];
  const sources = await Promise.all(files.map(file => readFile(new URL(`../src/${file}`, import.meta.url), "utf8")));
  const storage = new Map();
  const c = vm.createContext({ Date, Intl, Math, Number, Object, String, Array, RegExp, Set, Map, JSON, URL, structuredClone,
    setTimeout, clearTimeout, crypto: webcrypto, window: { crypto: webcrypto }, navigator: {},
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    document: { querySelector: () => null, querySelectorAll: () => [] },
    fetch: async (url, request) => ({ ok: true, json: async () => url === "/api/local/product-metadata" ? { jobs: JSON.parse(request.body).jobs } : {} }),
  });
  vm.runInContext(`${sources.slice(0, 5).join("\n")}\n${sources[5].slice(0, sources[5].indexOf("async function init()"))}\ndelay = () => Promise.resolve(); globalThis.ui = { api, state };`, c);
  const data = c.ui.api.read(); data.jobs = []; data.intake = []; data.finishedStockEvents = []; c.ui.api.write(data);
  const role = value => { c.ui.state.access = { role: value, canEdit: ["owner", "admin", "editor"].includes(value) }; };
  role("editor");
  return { api: c.ui.api, jobs: () => c.ui.api.read().jobs, role,
    amendStoredJob(id, changes) {
      const data = c.ui.api.read();
      Object.assign(data.jobs.find(job => job.id === id), changes);
      c.ui.api.write(data);
    },
  };
}

async function server() {
  const h = await sheetsFixture(["src/finished-stock-orders.js", "src/finished-stock.js", "src/materials.js", "apps-script/Materials.gs", "apps-script/FinishedStock.gs", "apps-script/Polishing.gs"]);
  h.context.syncPolishingMirrorBestEffort_ = () => "";
  let currentRole = "editor";
  h.context.requireEditorAccess_ = () => {
    if (!["owner", "admin", "editor"].includes(currentRole)) throw new Error("EDITOR_REQUIRED: 編集権限が必要です。");
    return { role: currentRole, email: "fixture@example.invalid", canEdit: true };
  };
  h.context.requireWorkerAccess_ = () => {
    if (!["owner", "admin", "editor", "worker"].includes(currentRole)) throw new Error("WORKER_REQUIRED: 工程を更新する権限が必要です。");
    return { role: currentRole, email: "fixture@example.invalid", canEdit: currentRole !== "worker", canWork: true };
  };
  return { ...h, api: h.context, jobs: () => h.context.readJobs_(), role: value => { currentRole = value; },
    amendStoredJob(id, changes) {
      const { APP } = h.context;
      const row = h.grids.get(APP.SHEETS.JOBS).find(row => row[APP.JOB_HEADERS.indexOf("id")] === id);
      for (const [field, value] of Object.entries(changes)) row[APP.JOB_HEADERS.indexOf(field)] = value;
    },
  };
}

async function setup(h) {
  const a = h.api;
  const stages = Object.fromEntries(["welding", "base", "grinding", "heat", "finish"].map(key => [key, { status: "not_started", assignee: "" }]));
  let order = await a.saveJob({ customer: "検証受注", product: "Tezoe スタンツェ 直・上向", productCode: "26001", quantity: 5, stockPlannedQuantity: 0, serialNo: "FULFILLMENT", requestId: "order", stages });
  await a.openFinishedStock({ requestId: "opening", expectedVersion: 0, productId: "26001", quantity: 5, date: "2026-10-01", note: "合成fixture" });
  await a.saveFinishedStockSchedule({ requestId: "schedule", expectedVersion: 1, jobId: order.id, jobVersion: order.version, orderQuantity: 5, stockQuantity: 5, shipmentMode: "split", shipDate: "", completionDate: "" });
  order = await a.saveJob({ ...order, quantity: 0, requestId: "zero" });
  const ship = (quantity, date, requestId, expectedVersion) => a.shipFinishedStock({ requestId, expectedVersion, productId: "26001", orderJobId: order.id, jobVersion: order.version, customer: order.customer, orderRef: order.serialNo, quantity, date, purpose: "sale" });
  return { order, ship };
}

for (const [name, factory] of [["server", server], ["MockApi", mock]]) {
  test(`${name}: active partial and full stock shipments protect customer and serial edits`, async () => {
    const h = await factory(), a = h.api, { order, ship } = await setup(h);
    for (const [quantity, version] of [[2, 2], [3, 3]]) {
      const shipped = await ship(quantity, "2026-10-02", `identity-ship-${version}`, version);
      const before = JSON.stringify(h.jobs());
      for (const [field, value] of [["customer", "別の得意先"], ["serialNo", "B-789"], ["customer", "在庫用"]]) {
        await assert.rejects(async () => a.saveJob({ ...order, [field]: value, requestId: `identity-${field}-${value}` }), /出荷履歴.*取り消/);
      }
      assert.equal(JSON.stringify(h.jobs()), before);
      assert.equal((await a.getFinishedStock()).version, shipped.version);
      assert.equal(shipped.orders[0].shippedQuantity, version === 2 ? 2 : 5);
    }
    const unaffected = await a.saveJob({ ...order, note: "発送後の連絡事項", requestId: "save-note" });
    assert.equal(unaffected.note, "発送後の連絡事項");
    const complete = await a.saveJob({ ...unaffected, shippingStatus: "shipped", requestId: "identity-fulfill" });
    assert.equal(complete.completionKind, "stock_fulfillment");
  });

  test(`${name}: an already mismatched order cannot schedule, ship or complete against the old destination`, async () => {
    const h = await factory(), a = h.api, { order, ship } = await setup(h);
    const shipped = await ship(5, "2026-10-02", "original-shipment", 2);
    h.amendStoredJob(order.id, { customer: "別の得意先", serialNo: "B-789" });
    const changed = h.jobs().find(job => job.id === order.id);
    const conflictSnapshot = await a.getFinishedStock();
    assert.equal(conflictSnapshot.orders.some(entry => entry.jobId === order.id), false);
    assert.match(conflictSnapshot.issues.find(entry => entry.jobId === order.id).message, /出荷履歴.*取り消/);
    assert.equal(conflictSnapshot.products.find(product => product.id === "26001").stockQuantity, 0);
    assert.equal(conflictSnapshot.version, shipped.version);
    assert.equal(conflictSnapshot.history.find(event => event.requestId === "original-shipment").customer, order.customer);
    await assert.rejects(async () => a.saveFinishedStockSchedule({ requestId: "mismatched-schedule", expectedVersion: shipped.version,
      jobId: order.id, jobVersion: order.version, orderQuantity: 5, stockQuantity: 5, shipmentMode: "split" }), /出荷履歴.*取り消/);
    await assert.rejects(async () => a.saveJob({ ...changed, shippingStatus: "shipped", requestId: "mismatched-completion" }), /出荷履歴.*取り消/);
    await assert.rejects(async () => a.saveJobProcess({ id: order.id, version: order.version, stages: order.stages, shippingStatus: "shipped", requestId: "mismatched-process-completion" }), /出荷履歴.*取り消/);
    await assert.rejects(async () => ship(1, "2026-10-02", "mismatched-shipment", shipped.version), /製品・残数/);
    assert.equal(h.jobs().find(job => job.id === order.id).version, order.version);
    assert.equal((await a.getFinishedStock()).version, shipped.version);
    const corrected = await a.saveJob({ ...changed, customer: order.customer, serialNo: order.serialNo, shippingStatus: "shipped", requestId: "corrected-completion" });
    assert.equal(corrected.completionKind, "stock_fulfillment");
    assert.equal(corrected.customerShipmentQuantity, 5);
  });

  test(`${name}: stock reads, unrelated writes and reload preserve archived fulfillment for undo`, async () => {
    const h = await factory(), a = h.api, { order, ship } = await setup(h);
    const shipped = await ship(5, "2026-10-02", "archive-ship", 2);
    const completed = await a.saveJob({ ...order, shippingStatus: "shipped", requestId: "archive-fulfill" });
    const removed = await a.setJobArchived({ id: order.id, version: completed.version, archived: true });

    await a.getFinishedStock();
    await a.openFinishedStock({ requestId: "unrelated-opening", expectedVersion: shipped.version, productId: "26002", quantity: 1, date: "2026-10-02", note: "別製品の合成在庫" });
    const afterRead = await a.getFinishedStock();
    const stillArchived = h.jobs().find(job => job.id === order.id);
    assert.equal(stillArchived.version, removed.version);
    assert.equal(stillArchived.completedAt, completed.completedAt);
    assert.equal(stillArchived.completionKind, "stock_fulfillment");
    assert.equal(stillArchived.archived, true);
    assert.equal(afterRead.products.find(p => p.id === "26001").stockQuantity, 0);
    assert.equal(afterRead.history.filter(event => event.action === "reverse").length, 0);

    const restored = await a.setJobArchived({ id: order.id, version: removed.version, archived: false });
    assert.equal(restored.version, removed.version + 1);
    assert.equal(restored.completedAt, completed.completedAt);
    assert.equal(restored.completionKind, "stock_fulfillment");
    assert.equal(restored.shippingStatus, "shipped");
    assert.equal(restored.archived, false);
    if (name === "server") assert.equal(a.readRows_(a.APP.SHEETS.LOG, a.APP.LOG_HEADERS).filter(row => row.action === "job.fulfillment.reopen").length, 0);
  });

  test(`${name}: a real reversal while archived remains in stock history and reopens the restored order`, async () => {
    const h = await factory(), a = h.api, { order, ship } = await setup(h);
    const shipped = await ship(5, "2026-10-02", "archived-reversal-shipment", 2);
    const done = await a.saveJob({ ...order, shippingStatus: "shipped", requestId: "archive-before-reversal" });
    const removed = await a.setJobArchived({ id: order.id, version: done.version, archived: true });
    const shipment = shipped.history.find(event => event.requestId === "archived-reversal-shipment");
    const reverse = { requestId: "archive-real-reversal", expectedVersion: shipped.version, eventId: shipment.id, date: "2026-10-03", note: "合成取消" };
    await a.reverseFinishedStock(reverse);
    const stock = await a.getFinishedStock();
    assert.equal(stock.products.find(p => p.id === "26001").stockQuantity, 5);
    assert.equal(stock.orders.length, 0);
    const stillArchived = h.jobs().find(job => job.id === order.id);
    assert.equal(stillArchived.version, removed.version);
    assert.equal(stillArchived.completedAt, done.completedAt);

    const restored = await a.setJobArchived({ id: order.id, version: removed.version, archived: false });
    assert.equal(restored.version, removed.version + 1);
    assert.equal(restored.shippingStatus, "not_ready");
    assert.equal(restored.completionKind, "");
    assert.equal(restored.completedAt, "");
    await a.reverseFinishedStock(reverse);
    assert.equal((await a.getFinishedStock()).orders.find(entry => entry.jobId === order.id).remainingQuantity, 5);
    assert.equal(h.jobs().find(job => job.id === order.id).version, restored.version);
    if (name === "server") assert.equal(a.readRows_(a.APP.SHEETS.LOG, a.APP.LOG_HEADERS).filter(row => row.action === "job.fulfillment.reopen").length, 1);
  });

  test(`${name}: manual stock fulfillment preserves manufacturing, uses last shipment day, and cancellation reopens exactly once`, async () => {
    const h = await factory(), a = h.api, { order, ship } = await setup(h);
    const completion = { ...order, shippingStatus: "shipped", requestId: "fulfill" };
    await ship(2, "2026-10-01", "ship-first", 2);
    await assert.rejects(async () => a.saveJob(completion), /研磨|最終仕上げ|出荷予定/);
    const shipped = await ship(3, "2026-10-02", "ship-last", 3);
    for (const role of ["worker", "viewer", "revoked"]) {
      h.role(role);
      await assert.rejects(async () => a.saveJob(completion), /権限|EDITOR_REQUIRED/);
    }
    h.role("editor");
    await assert.rejects(async () => a.saveJob({ ...completion, stages: { ...order.stages, finish: { status: "done", assignee: "" } } }), /最終仕上げ/);
    const saved = await a.saveJob(completion);
    assert.equal(saved.completionKind, "stock_fulfillment");
    assert.equal(saved.shippingStatus, "shipped");
    assert.equal(saved.quantity, 0);
    assert.equal(saved.stages.finish.status, order.stages.finish.status);
    assert.equal(saved.completedAt, "2026-10-01T15:00:00.000Z");
    assert.equal((await a.saveJob(completion)).version, saved.version, "lost response retries the same request without another completion");
    assert.equal((await a.getFinishedStock()).products.find(p => p.id === "26001").stockQuantity, 0);
    assert.equal((await a.getFinishedStock()).orders.length, 0);
    const firstShip = shipped.history.find(e => e.requestId === "ship-first");
    const reversal = { requestId: "reverse", expectedVersion: shipped.version, eventId: firstShip.id, date: "2026-10-03", note: "合成取消" };
    const reversed = await a.reverseFinishedStock(reversal);
    const reopened = h.jobs().find(j => j.id === order.id);
    assert.equal(reopened.shippingStatus, "not_ready");
    assert.equal(reopened.completionKind, "");
    assert.equal(reopened.completedAt, "");
    assert.equal(reopened.version, saved.version + 1);
    assert.equal(reversed.orders[0].remainingQuantity, 2);
    assert.equal(reversed.products.find(p => p.id === "26001").stockQuantity, 2);
    await a.reverseFinishedStock(reversal);
    assert.equal(h.jobs().find(j => j.id === order.id).version, reopened.version);
    await assert.rejects(async () => a.saveJob({ ...reopened, shippingStatus: "shipped", requestId: "too-soon" }), /研磨|最終仕上げ|出荷予定/);
    await a.shipFinishedStock({ requestId: "replacement", expectedVersion: reversed.version, productId: "26001", orderJobId: reopened.id, jobVersion: reopened.version, customer: reopened.customer, orderRef: reopened.serialNo, quantity: 2, date: "2026-10-03", purpose: "sale" });
    const fulfilledAgain = await a.saveJob({ ...reopened, shippingStatus: "shipped", requestId: "fulfill-again" });
    assert.equal(fulfilledAgain.completedAt, "2026-10-02T15:00:00.000Z");
    assert.equal(fulfilledAgain.stages.finish.status, order.stages.finish.status);
  });
}

for (const [failure, sheet, logAction] of [
  ["afterWrite", "FINISHED_STOCK"],
  ["beforeWrite", "LOG", "finished-stock.reverse"],
  ["afterWrite", "LOG", "finished-stock.reverse"],
  ["beforeWrite", "LOG", "job.fulfillment.reopen"],
  ["afterWrite", "LOG", "job.fulfillment.reopen"],
  ["beforeWrite", "JOBS"],
  ["afterWrite", "JOBS"],
]) {
  test(`server repairs a committed cancellation and its audit after ${failure} on ${logAction || sheet}`, async () => {
    const h = await server(), a = h.api, { order, ship } = await setup(h);
    const shipped = await ship(5, "2026-10-02", "ship-all", 2);
    const done = await a.saveJob({ ...order, shippingStatus: "shipped", requestId: "fulfill" });
    h.state[failure] = operation => {
      if (operation.name === a.APP.SHEETS[sheet] && (!logAction || operation.rows[0][a.APP.LOG_HEADERS.indexOf("action")] === logAction)) {
        h.state[failure] = null;
        throw new Error("reversal write failed");
      }
    };
    const request = { requestId: "reverse", expectedVersion: shipped.version, eventId: shipped.history.find(e => e.requestId === "ship-all").id, date: "2026-10-03", note: "訂正" };
    await assert.rejects(async () => a.reverseFinishedStock(request), /reversal write failed/);
    const repaired = await a.getFinishedStock();
    assert.equal(h.jobs()[0].shippingStatus, "not_ready");
    assert.equal(h.jobs()[0].version, done.version + 1);
    assert.equal(repaired.orders[0].remainingQuantity, 5);
    assert.equal(repaired.products.find(p => p.id === "26001").stockQuantity, 5);
    const writes = h.state.writes;
    await a.reverseFinishedStock(request);
    assert.equal(h.state.writes, writes, "replayed cancellations do not write an additional row");
    assert.equal((await a.getFinishedStock()).products.find(p => p.id === "26001").stockQuantity, 5);
    const audit = a.readRows_(a.APP.SHEETS.LOG, a.APP.LOG_HEADERS).filter(row => JSON.parse(row.detailJson).requestId === request.requestId);
    assert.deepEqual([...audit.map(row => row.action)], ["finished-stock.reverse", "job.fulfillment.reopen"]);
    assert.ok(audit.every(row => row.actor === "fixture@example.invalid"), "read repair preserves the cancelling editor in the audit");
  });
}

async function manufacturingReady(h, { quantity = 3, stockPlannedQuantity = 0, initialStock = 0, scheduledStock = 2, customer = "検証受注", product = "Tezoe スタンツェ 直・上向" } = {}) {
  const a = h.api;
  let job = await a.saveJob({ customer, product, productCode: "26001", quantity, stockPlannedQuantity, serialNo: "MIXED", requestId: "mixed-order", stages: { finish: { status: "working", assignee: "豊" } } });
  if (initialStock) await a.openFinishedStock({ requestId: "mixed-opening", expectedVersion: 0, productId: "26001", quantity: initialStock, date: "2026-10-01", note: "合成在庫" });
  if (scheduledStock !== null) await a.saveFinishedStockSchedule({ requestId: "mixed-schedule", expectedVersion: (await a.getFinishedStock()).version, jobId: job.id, jobVersion: job.version, orderQuantity: 5, stockQuantity: scheduledStock, shipmentMode: "split", shipDate: "2026-10-02" });
  const sent = await a.savePolishingMovement({ action: "send", requestId: "mixed-send", date: "2026-10-01", items: [{ id: job.id, version: job.version, quantity }] });
  const returned = await a.savePolishingMovement({ action: "return", requestId: "mixed-return", date: "2026-10-02", items: [{ id: job.id, version: sent.jobs[0].version, quantity }] });
  job = returned.jobs[0];
  return a.saveJob({ ...job, requestId: "mixed-finish", stages: { ...job.stages, finish: { status: "done", assignee: "豊" } } });
}

async function shipMixed(a, job, quantity) {
  return a.shipFinishedStock({ requestId: "mixed-stock-ship", expectedVersion: (await a.getFinishedStock()).version, productId: "26001", orderJobId: job.id, jobVersion: job.version, customer: job.customer, orderRef: job.serialNo, quantity, date: "2026-10-02", purpose: "sale" });
}

for (const [name, factory] of [["server", server], ["MockApi", mock]]) {
  test(`${name}: linked shipment validates the confirmed destination even with the current job version`, async () => {
    const h = await factory(), a = h.api;
    const old = await manufacturingReady(h, { initialStock: 7 });
    const latest = await a.saveJob({ ...old, customer: "新しい得意先", serialNo: "B-202", requestId: "changed-destination" });
    const request = { requestId: "confirmed-destination", expectedVersion: (await a.getFinishedStock()).version, productId: "26001", orderJobId: latest.id,
      jobVersion: latest.version, quantity: 2, date: "2026-10-02", purpose: "sale" };
    for (const confirmation of [{ customer: old.customer, orderRef: latest.serialNo }, { customer: latest.customer, orderRef: old.serialNo }, {}]) {
      await assert.rejects(async () => a.shipFinishedStock({ ...request, ...confirmation }), /得意先.*連番.*確認/);
    }
    assert.equal((await a.getFinishedStock()).products[0].stockQuantity, 7);
    const confirmed = { ...request, customer: latest.customer, orderRef: latest.serialNo };
    await a.shipFinishedStock(confirmed);
    const result = await a.shipFinishedStock(confirmed);
    assert.equal(result.products[0].stockQuantity, 5);
    assert.equal(result.history.filter(event => event.action === "ship").length, 1);
  });

  test(`${name}: already shipped production cannot be counted again as replenishment`, async () => {
    const h = await factory(), a = h.api;
    const job = await manufacturingReady(h, { initialStock: 2 });
    await shipMixed(a, job, 2);
    const completed = await a.saveJob({ ...job, shippingStatus: "shipped", requestId: "customer-completion" });
    assert.equal(completed.customerShipmentQuantity, 5);
    await assert.rejects(async () => a.saveJob({ ...completed, stockPlannedQuantity: 3, requestId: "extra-receipts" }), /出荷.*再開/);
    const updated = await a.saveJob({ ...completed, note: "無関係な連絡", requestId: "after-shipment-note" });
    assert.equal(updated.customerShipmentQuantity, 5);
    assert.equal(updated.stockPlannedQuantity, 0);
    assert.equal((await a.getFinishedStock()).lots.filter(lot => lot.jobId === job.id).length, 0);
  });

  test(`${name}: production in excess of a fixed completed order can still be received`, async () => {
    const h = await factory(), a = h.api;
    const job = await manufacturingReady(h, { quantity: 6, initialStock: 2 });
    await shipMixed(a, job, 2);
    const completed = await a.saveJob({ ...job, shippingStatus: "shipped", requestId: "surplus-completion" });
    const surplus = await a.saveJob({ ...completed, stockPlannedQuantity: 3, requestId: "set-surplus" });
    const beforeReceipt = await a.getFinishedStock();
    const received = await a.receiveFinishedStock({ requestId: "receive-surplus", expectedVersion: beforeReceipt.version,
      productId: "26001", receiptKey: beforeReceipt.plans.find(plan => plan.jobId === surplus.id).receiptKey,
      jobId: surplus.id, jobVersion: surplus.version, quantity: 3, date: "2026-10-02", productionDate: "2026-10-02", producers: ["豊"] });
    assert.equal(surplus.customerShipmentQuantity, 5);
    assert.equal(received.products[0].stockQuantity, 3);
    assert.equal(received.lots.find(lot => lot.jobId === job.id).quantity, 3);
  });

  test(`${name}: received units prevent reverting finishing and polishing until their movements are canceled`, async () => {
    const h = await factory(), a = h.api;
    const job = await manufacturingReady(h, { quantity: 5, stockPlannedQuantity: 3, scheduledStock: 0 });
    const beforeReceipt = await a.getFinishedStock();
    const received = await a.receiveFinishedStock({ requestId: "partial-receipt", expectedVersion: beforeReceipt.version,
      productId: "26001", receiptKey: beforeReceipt.plans.find(plan => plan.jobId === job.id).receiptKey, jobId: job.id, jobVersion: job.version,
      quantity: 2, date: "2026-10-02", productionDate: "2026-10-02", producers: ["豊"] });
    const undo = { action: "undo-return", requestId: "undo-received-return", items: [{ id: job.id, version: job.version, quantity: 5, returnRequestId: "mixed-return" }] };
    const reset = { id: job.id, version: job.version, stages: { ...job.stages, finish: { status: "working", assignee: "豊" } }, requestId: "reset-received-finish" };
    const before = JSON.stringify(h.jobs());
    await assert.rejects(async () => a.savePolishingMovement(undo), /在庫受領.*取り消/);
    await assert.rejects(async () => a.saveJobProcess(reset), /在庫受領.*取り消/);
    assert.equal(JSON.stringify(h.jobs()), before);
    const independent = await a.shipFinishedStock({ requestId: "received-shipment", expectedVersion: received.version, productId: "26001", quantity: 1,
      date: "2026-10-02", customer: "別の得意先", orderRef: "別出荷", purpose: "sale" });
    assert.equal(independent.products[0].stockQuantity, 1);
    const receiptId = received.lots.find(lot => lot.jobId === job.id).id;
    await assert.rejects(async () => a.reverseFinishedStock({ requestId: "undo-used-receipt", expectedVersion: independent.version, eventId: receiptId,
      date: "2026-10-03", note: "合成訂正" }), /出荷済み/);
    const canceledShip = await a.reverseFinishedStock({ requestId: "undo-independent", expectedVersion: independent.version,
      eventId: independent.history.find(event => event.action === "ship").id, date: "2026-10-03", note: "合成訂正" });
    const canceledReceipt = await a.reverseFinishedStock({ requestId: "undo-receipt", expectedVersion: canceledShip.version,
      eventId: receiptId, date: "2026-10-03", note: "合成訂正" });
    const undone = await a.savePolishingMovement(undo);
    assert.equal(undone.jobs[0].polishing.returnedQuantity, 0);
    assert.equal(undone.jobs[0].stages.finish.status, "not_started");
    assert.equal(canceledReceipt.products[0].stockQuantity, 0);
    assert.equal(canceledReceipt.history.filter(event => event.action === "reverse").length, 2);
  });

  test(`${name}: together-shipment uses current demand, manufactured quantity and reserved stock`, async () => {
    const h = await factory(), a = h.api;
    const job = await manufacturingReady(h, { initialStock: 2 });
    const schedule = async (orderQuantity, shipmentMode, stockQuantity = 2) => a.saveFinishedStockSchedule({
      requestId: `attach-${orderQuantity}-${shipmentMode}-${stockQuantity}`, expectedVersion: (await a.getFinishedStock()).version,
      jobId: job.id, jobVersion: job.version, orderQuantity, stockQuantity, shipmentMode, shipDate: "2026-10-02" });
    const ship = async (quantity, requestId) => a.shipFinishedStock({ requestId, expectedVersion: (await a.getFinishedStock()).version,
      productId: "26001", orderJobId: job.id, jobVersion: job.version, customer: job.customer, orderRef: job.serialNo, quantity,
      date: "2026-10-02", purpose: "sale" });
    await schedule(8, "together");
    await assert.rejects(() => ship(2, "too-little-manufacturing"), /必要.*製造/);
    assert.equal((await a.getFinishedStock()).products[0].stockQuantity, 2);
    await schedule(5, "together");
    let result = await ship(1, "together-partial");
    assert.equal(result.products[0].stockQuantity, 1);
    assert.equal(result.orders[0].remainingQuantity, 4);
    await schedule(6, "together", 3);
    await assert.rejects(() => ship(1, "not-enough-reserved-stock"), /在庫.*揃/);
    await schedule(8, "split");
    result = await ship(1, "split-next");
    assert.equal(result.products[0].stockQuantity, 0);
    assert.equal(result.orders[0].remainingQuantity, 6);
    assert.equal(result.history.filter(event => event.action === "ship").length, 2);
  });
}

for (const [name, factory] of [["server", server], ["MockApi", mock]]) {
  for (const brand of ["Tezoe", "TEZOE", "tezoe", "Ｔｅｚｏｅ", "ＴＥＺＯＥ"]) {
    for (const [initialStock, shippedQuantity] of [[0, 0], [1, 1], [2, 0], [2, 2]]) {
      test(`N01 ${name}: ${brand} stock ${initialStock}, shipped ${shippedQuantity} has the same completion boundary`, async () => {
        const h = await factory(), a = h.api;
        const job = await manufacturingReady(h, { product: `${brand} スタンツェ 直・上向`, initialStock });
        if (shippedQuantity) await shipMixed(a, job, shippedQuantity);
        const before = await a.getFinishedStock(), stored = JSON.stringify(h.jobs());
        for (const method of ["saveJob", "saveJobProcess"]) {
          const input = method === "saveJob" ? { ...job } : { id: job.id, version: job.version, stages: job.stages };
          input.shippingStatus = "shipped"; input.requestId = `wide-complete-${method}`;
          if (shippedQuantity < 2) {
            await assert.rejects(async () => a[method](input), /在庫からの出荷予定分が残っています/);
            assert.equal(JSON.stringify(h.jobs()), stored, "rejection preserves the job and version");
          } else {
            const saved = await a[method](input);
            assert.equal(saved.shippingStatus, "shipped");
            assert.equal(saved.product, job.product, "stored spelling is preserved");
            // Reopen explicitly so both entry points start from the same boundary.
            const reopened = await a.saveJob({ ...saved, shippingStatus: "waiting", requestId: `wide-reopen-${method}` });
            Object.assign(job, reopened);
          }
          const after = await a.getFinishedStock();
          for (const key of ["version", "products", "lots", "history"]) assert.equal(JSON.stringify(after[key]), JSON.stringify(before[key]), "completion never changes inventory or history");
        }
      });
    }
  }
  for (const [initialStock, shippedQuantity] of [[0, 0], [1, 1], [2, 0], [2, 2]]) {
    test(`${name}: order5/manufacture3/stock target2 with stock ${initialStock} and shipped ${shippedQuantity}`, async () => {
      const h = await factory(), a = h.api;
      const job = await manufacturingReady(h, { initialStock });
      if (shippedQuantity) await shipMixed(a, job, shippedQuantity);
      const before = await a.getFinishedStock(), order = before.orders.find(order => order.jobId === job.id);
      assert.equal(order.stockTargetQuantity, 2 - shippedQuantity);
      assert.equal(job.polishing.sentQuantity, 3); assert.equal(job.polishing.returnedQuantity, 3);
      assert.equal(job.stages.finish.status, "done");
      const complete = { ...job, shippingStatus: "shipped", requestId: "mixed-complete" };
      if (shippedQuantity < 2) {
        await assert.rejects(async () => a.saveJob(complete), /在庫からの出荷予定分が残っています/);
        await assert.rejects(async () => a.saveJobProcess({ id: job.id, version: job.version, stages: job.stages, shippingStatus: "shipped", requestId: "mixed-process-complete" }), /在庫からの出荷予定分が残っています/);
        assert.notEqual(h.jobs().find(entry => entry.id === job.id).shippingStatus, "shipped");
        assert.equal((await a.getFinishedStock()).orders.find(order => order.jobId === job.id).stockTargetQuantity, 2 - shippedQuantity);
      } else {
        const saved = await a.saveJob(complete);
        assert.equal(saved.shippingStatus, "shipped");
        assert.equal((await a.saveJob(complete)).version, saved.version);
        assert.equal((await a.getFinishedStock()).orders.some(order => order.jobId === job.id), false);
      }
      const after = await a.getFinishedStock();
      assert.equal(after.version, before.version, "completion never records an extra inventory movement");
      assert.equal(after.products.find(product => product.id === "26001").stockQuantity, initialStock - shippedQuantity);
    });
  }

  for (const options of [
    { quantity: 5, scheduledStock: 0, initialStock: 2 },
    { quantity: 5, scheduledStock: null },
    { quantity: 10, stockPlannedQuantity: 5, scheduledStock: null },
    { quantity: 10, stockPlannedQuantity: 5, scheduledStock: 0 },
    { quantity: 5, customer: "在庫用", scheduledStock: null },
  ]) {
    test(`${name}: direct manufacturing completion preserves ${JSON.stringify(options)}`, async () => {
      const h = await factory(), a = h.api, job = await manufacturingReady(h, options);
      const before = await a.getFinishedStock();
      const saved = await a.saveJob({ ...job, shippingStatus: "shipped", requestId: "direct-complete" });
      assert.equal(saved.shippingStatus, "shipped");
      assert.equal(saved.quantity, options.quantity);
      const after = await a.getFinishedStock();
      assert.equal(after.version, before.version);
      assert.equal(after.orders.some(order => order.jobId === job.id), false);
      if (options.stockPlannedQuantity === 5 || options.customer === "在庫用") {
        assert.equal(after.plans.find(plan => plan.jobId === job.id).quantity, 5, "unreceived replenishment stays actionable after customer completion");
        const received = await a.receiveFinishedStock({ requestId: "replenish-after-completion", expectedVersion: after.version,
          productId: "26001", receiptKey: after.plans.find(plan => plan.jobId === saved.id).receiptKey, jobId: saved.id, jobVersion: saved.version, quantity: 5, date: "2026-10-02", productionDate: "2026-10-02", producers: ["豊"] });
        assert.equal(received.products.find(product => product.id === "26001").stockQuantity, 5);
        assert.equal(received.lots.find(lot => lot.jobId === job.id).quantity, 5);
      }
    });
  }

  test(`${name}: completion checks the submitted customer manufacturing quantity against a fixed order`, async () => {
    const h = await factory(), a = h.api, job = await manufacturingReady(h, { quantity: 5, scheduledStock: 0 });
    await assert.rejects(async () => a.saveJob({ ...job, stockPlannedQuantity: 2, shippingStatus: "shipped", requestId: "reduce-customer-production" }), /注文数量.*製造|製造.*不足/);
    assert.equal(h.jobs().find(entry => entry.id === job.id).stockPlannedQuantity, 0);
    assert.notEqual(h.jobs().find(entry => entry.id === job.id).shippingStatus, "shipped");
  });

  test(`${name}: mixed completion/reopen retains role, version and cancellation checks`, async () => {
    const h = await factory(), a = h.api, job = await manufacturingReady(h, { initialStock: 2 });
    const shipped = await shipMixed(a, job, 2);
    const completion = { ...job, shippingStatus: "shipped", requestId: "mixed-role-complete" };
    for (const role of ["worker", "viewer", "revoked"]) {
      h.role(role);
      await assert.rejects(async () => a.saveJob(completion), /権限|EDITOR_REQUIRED/);
      await assert.rejects(async () => a.saveJobProcess({ id: job.id, version: job.version, stages: job.stages, shippingStatus: "shipped", requestId: `process-${role}` }), /権限|REQUIRED/);
    }
    h.role("editor");
    const saved = await a.saveJob(completion);
    await assert.rejects(async () => a.saveJob({ ...job, requestId: "stale-completion", shippingStatus: "shipped" }), /別の端末/);
    for (const role of ["worker", "viewer", "revoked"]) {
      h.role(role);
      await assert.rejects(async () => a.saveJob({ ...saved, shippingStatus: "waiting", requestId: `reopen-${role}` }), /権限|EDITOR_REQUIRED/);
    }
    h.role("editor");
    const reopened = await a.saveJob({ ...saved, shippingStatus: "waiting", requestId: "mixed-reopen" });
    const reversal = { requestId: "mixed-reverse", expectedVersion: shipped.version, eventId: shipped.history.find(event => event.requestId === "mixed-stock-ship").id, date: "2026-10-03", note: "合成取消" };
    await a.reverseFinishedStock(reversal); await a.reverseFinishedStock(reversal);
    assert.equal((await a.getFinishedStock()).orders.find(order => order.jobId === job.id).stockTargetQuantity, 2);
    await assert.rejects(async () => a.saveJob({ ...reopened, shippingStatus: "shipped", requestId: "after-cancel-complete" }), /在庫からの出荷予定分が残っています/);
    assert.equal((await a.getFinishedStock()).products.find(product => product.id === "26001").stockQuantity, 2);
  });

  test(`N02 ${name}: mixed shipment reversal requires reopening and survives lost replies and later completion`, async () => {
    const h = await factory(), a = h.api, job = await manufacturingReady(h, { initialStock: 2 });
    const shipped = await shipMixed(a, job, 2);
    const done = await a.saveJob({ ...job, shippingStatus: "shipped", requestId: "n02-complete" });
    const request = { requestId: "n02-reverse", expectedVersion: shipped.version, eventId: shipped.history.find(event => event.requestId === "mixed-stock-ship").id, date: "2026-10-03", note: "訂正" };
    const before = JSON.stringify(await a.getFinishedStock()), beforeJobs = JSON.stringify(h.jobs());
    for (let attempt = 0; attempt < 2; attempt++) {
      await assert.rejects(async () => a.reverseFinishedStock(request), /再開.*在庫出荷.*取り消/);
      assert.equal(JSON.stringify(await a.getFinishedStock()), before, "rejected cancellation appends no event and restores no stock");
      assert.equal(JSON.stringify(h.jobs()), beforeJobs, "rejected cancellation preserves job/version");
    }
    await assert.rejects(async () => a.reverseFinishedStock({ ...request, expectedVersion: 0 }), /別の端末/);
    assert.equal(JSON.stringify(h.jobs()), beforeJobs);
    const reopened = await a.saveJob({ ...done, shippingStatus: "waiting", requestId: "n02-reopen" });
    await assert.rejects(async () => { await a.reverseFinishedStock(request); throw new Error("synthetic lost reply after persistence"); }, /lost reply/);
    const reversed = await a.reverseFinishedStock(request);
    assert.equal(reversed.version, shipped.version + 1);
    assert.equal(reversed.products.find(product => product.id === "26001").stockQuantity, 2);
    assert.equal(reversed.orders.find(order => order.jobId === job.id).stockTargetQuantity, 2);
    assert.equal(h.jobs().find(entry => entry.id === job.id).version, reopened.version);
    await assert.rejects(async () => a.saveJob({ ...reopened, shippingStatus: "shipped", requestId: "n02-premature-complete" }), /在庫からの出荷予定分が残っています/);
    await a.shipFinishedStock({ requestId: "n02-replacement", expectedVersion: reversed.version, productId: "26001", orderJobId: job.id, jobVersion: reopened.version, customer: reopened.customer, orderRef: reopened.serialNo, quantity: 2, date: "2026-10-03", purpose: "sale" });
    await a.saveJob({ ...reopened, shippingStatus: "shipped", requestId: "n02-complete-again" });
    const completedAgain = JSON.stringify(h.jobs()), stockAgain = JSON.stringify(await a.getFinishedStock());
    await a.reverseFinishedStock(request);
    assert.equal(JSON.stringify(h.jobs()), completedAgain, "a committed cancellation retry never reopens a later completion");
    assert.equal(JSON.stringify(await a.getFinishedStock()), stockAgain);
    await assert.rejects(async () => a.reverseFinishedStock({ ...request, note: "different content" }), /同じリクエストID/);
  });

  test(`N02 ${name}: unlinked shipment reversal is independent of completed manufacturing orders`, async () => {
    const h = await factory(), a = h.api;
    const job = await manufacturingReady(h, { initialStock: 2, quantity: 5, scheduledStock: 0 });
    const done = await a.saveJob({ ...job, shippingStatus: "shipped", requestId: "n02-unlinked-complete" });
    const shipped = await a.shipFinishedStock({ requestId: "n02-unlinked-ship", expectedVersion: (await a.getFinishedStock()).version, productId: "26001", quantity: 2, date: "2026-10-02", customer: "別得意先", orderRef: "別注文", purpose: "sale" });
    const result = await a.reverseFinishedStock({ requestId: "n02-unlinked-reverse", expectedVersion: shipped.version, eventId: shipped.history.find(event => event.requestId === "n02-unlinked-ship").id, date: "2026-10-03", note: "訂正" });
    assert.equal(result.products.find(product => product.id === "26001").stockQuantity, 2);
    assert.equal(h.jobs().find(entry => entry.id === job.id).version, done.version);
    assert.equal(h.jobs().find(entry => entry.id === job.id).shippingStatus, "shipped");
  });
}
