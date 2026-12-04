import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const [source, stockOrders] = await Promise.all(["app.js", "finished-stock-orders.js"].map((file) => readFile(new URL(`../src/${file}`, import.meta.url), "utf8")));
const storage = new Map();
const context = vm.createContext({
  Date, Intl, URL,
  window: {},
  document: { querySelector: () => null, querySelectorAll: () => [] },
  localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
});
vm.runInContext(`${stockOrders}\n${source.slice(0, source.indexOf("async function init()"))}`, context);
const { dashboardShipments } = context;
const shipped = (completedAt, quantity, fields = {}) => ({ completedAt, quantity, shippingStatus: "shipped", ...fields });
const shipmentSchedule = (jobId, orderQuantity, fields = {}) => ({ action: "schedule", jobId, orderQuantity, ...fields });
const shipment = (id, orderJobId, quantity, date) => ({ id, action: "ship", orderJobId, quantity, date });

test("the six shipment months span years, include empty months, and use Japan dates through today", () => {
  const rows = Array.from(dashboardShipments([
    shipped("2025-07-31T14:59:59Z", 123),
    shipped("2025-07-31T15:00:00Z", 3),
    shipped("2025-12-31T14:59:59Z", 7),
    shipped("2025-12-31T15:00:00Z", "11"),
    shipped("2026-01-04T14:59:59Z", 13),
    shipped("2026-01-04T15:00:00Z", 123),
  ], "2026-01-04"), row => [row.key, row.label, row.count, row.quantity]);
  assert.deepEqual(rows, [
    ["2025-08", "8月", 1, 3], ["2025-09", "9月", 0, 0], ["2025-10", "10月", 0, 0],
    ["2025-11", "11月", 0, 0], ["2025-12", "12月", 1, 7], ["2026-01", "1月", 2, 24],
  ]);
});

test("counts completed jobs and distinguishes missing historical quantities from zero", () => {
  const date = "2026-02-05";
  const rows = dashboardShipments([
    shipped(date, 9), shipped(date, 0), shipped(date, ""),
    shipped(date, 0, { completionKind: "stock_fulfillment" }),
    shipped(date, 100, { archived: true }), shipped(date, 100, { shippingStatus: "waiting" }),
    shipped("", 100, { updatedAt: date }), shipped("invalid", 100, { updatedAt: date }),
  ], date);
  assert.deepEqual({ ...rows.at(-1) }, { key: "2026-02", label: "2月", count: 4, quantity: 9, unknownQuantity: 2 });
  assert.equal(rows.reduce((sum, row) => sum + row.count, 0), 4);
});

test("credits five stock-only or manufactured customer units once in the completion month", () => {
  const day = "2026-02-05";
  const examples = [
    [shipped(day, 0, { id: "STOCK", completionKind: "stock_fulfillment" }), [
      shipmentSchedule("STOCK", 5),
      shipment("first", "STOCK", 2, "2026-01-26"),
      shipment("cancelled", "STOCK", 2, "2026-01-29"),
      { action: "reverse", eventId: "cancelled" },
      shipment("last", "STOCK", 3, day),
      shipment("unlinked", "", 100, day),
    ]],
    [shipped(day, 10, { id: "REPLENISH", stockPlannedQuantity: 5 }), []],
    [shipped(day, 3, { id: "SPLIT" }), [
      shipmentSchedule("SPLIT", 7), shipmentSchedule("SPLIT", 5),
      shipment("stock-part", "SPLIT", 2, "2026-01-29"),
      shipmentSchedule("SPLIT", 90, { completionOnly: true }),
    ]],
  ];
  for (const [job, events] of examples) {
    const rows = dashboardShipments(context.FinishedStockOrders.withCompletedShipmentQuantities([job], events), day);
    assert.deepEqual({ ...rows.at(-1) }, { key: "2026-02", label: "2月", count: 1, quantity: 5, unknownQuantity: 0 }, job.id);
    assert.equal(rows.at(-2).count, 0, job.id);
    assert.equal(rows.at(-2).quantity, 0, job.id);
  }
});

test("Apps Script supplies completed customer quantities from stored stock events without exposing history", async () => {
  const { context: server, grids } = await sheetsFixture([
    "src/finished-stock-orders.js", "src/finished-stock.js", "apps-script/FinishedStock.gs", "apps-script/Code.gs",
  ]);
  server.ScriptApp = { getScriptId: () => "synthetic" };
  const day = "2026-02-05";
  const tezoe = { id: "STOCK", customer: "検証得意先", product: "Tezoe スタンツェ 直上", productCode: "26001", completionKind: "stock_fulfillment" };
  const jobs = [shipped(day, 0, tezoe), shipped(day, 10, { ...tezoe, id: "MAKE", stockPlannedQuantity: 5, completionKind: "" })];
  grids.get(server.APP.SHEETS.JOBS).push(...jobs.map((job) => server.APP.JOB_HEADERS.map((field) => job[field] ?? "")));
  const events = [shipmentSchedule("STOCK", 5), shipment("a", "STOCK", 2, "2026-01-29"), shipment("b", "STOCK", 3, day)];
  grids.set(server.APP.SHEETS.FINISHED_STOCK, [
    ["id", "requestId", "action", "date", "eventJson"],
    ...events.map((event) => [event.id || "schedule", "fixture", event.action, event.date || day, JSON.stringify(event)]),
  ]);

  const readEvents = server.readFinishedStockEventsIfPresent_;
  let historyReads = 0;
  server.readFinishedStockEventsIfPresent_ = () => { historyReads += 1; return readEvents(); };
  assert.equal(server.getSnapshot({ scope: "orders" }).jobs.length, 0);
  assert.equal(historyReads, 0);
  const snapshot = server.getSnapshot({ scope: "jobs" });
  assert.equal(historyReads, 1);
  assert.equal(snapshot.jobs[0].quantity, 0);
  assert.equal(snapshot.jobs[0].customerShipmentQuantity, 5);
  assert.equal(snapshot.finishedStockEvents, undefined);
  assert.equal(dashboardShipments(snapshot.jobs, day).at(-1).quantity, 10);
  assert.equal(server.decorateJobForResponse_(server.readJobs_()[0]).customerShipmentQuantity, 5);

  grids.get(server.APP.SHEETS.FINISHED_STOCK)[1][4] = "unreadable";
  assert.equal(server.getSnapshot({ scope: "jobs" }).jobs[0].customerShipmentQuantity, null);
  const worker = () => ({ role: "worker", canEdit: false, canWork: true });
  server.requireAppAccess_ = worker;
  assert.equal(server.getSnapshot({ scope: "jobs" }).jobs[0].customerShipmentQuantity, undefined);
});

test("the current summary and six-month chart show pieces alongside shipment counts", () => {
  const elements = new Map();
  context.document.querySelector = (selector) => {
    if (!elements.has(selector)) elements.set(selector, { contains: () => false, innerHTML: "", textContent: "" });
    return elements.get(selector);
  };
  context.shipments = [
    shipped("2026-01-15", ""), shipped("2025-12-15", 0, { customer: "在庫用" }),
    shipped("2026-02-05", 0, { completionKind: "stock_fulfillment", customerShipmentQuantity: 5 }),
    shipped("2026-02-05", 10, { stockPlannedQuantity: 5 }),
    shipped("2026-02-05", null),
    shipped("2026-02-06", 100),
  ];
  vm.runInContext(`
    state.jobs = shipments;
    const months = dashboardShipments(shipments, "2026-02-05");
    renderMetrics(months.at(-1));
    renderDashboardCharts(months);
  `, context);

  assert.equal(elements.get("#metric-done").textContent, "3");
  assert.equal(elements.get("#metric-done-quantity").textContent, "10丁（数量未設定1件）");
  const columns = elements.get("#dashboard-shipments").innerHTML.match(/<li>[\s\S]*?<\/li>/g);
  assert.equal(columns.length, 6);
  assert.match(columns[0], /class="shipment-quantity">0丁</);
  assert.match(columns[3], /class="shipment-quantity">0丁</);
  assert.match(columns[4], /class="shipment-quantity">—丁<small>数量未設定1件<\/small>/);
  assert.match(columns[5], /class="shipment-value">3<small>件<\/small>/);
  assert.match(columns[5], /class="shipment-quantity">10丁<small>数量未設定1件<\/small>/);
});
