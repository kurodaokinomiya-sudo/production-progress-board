import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const [materials, duplicates, learning, app] = await Promise.all([
  "src/materials.js", "src/intake-duplicates.js", "src/intake-learning.js", "src/app.js",
].map(file => readFile(new URL(`../${file}`, import.meta.url), "utf8")));

function harness() {
  const storage = new Map();
  let queue = Promise.resolve();
  const context = vm.createContext({
    Date, Intl, Math, Number, Object, String, Array, RegExp, Set, Map, JSON, URL, structuredClone,
    FormData: class {
      constructor(form) { this.entries = Object.entries(form.elements).map(([name, input]) => [name, input.value]); }
      [Symbol.iterator]() { return this.entries[Symbol.iterator](); }
    },
    setTimeout, clearTimeout, crypto: webcrypto, window: { crypto: webcrypto },
    navigator: { locks: { request(name, action) { assert.match(name, /intake-approval$/); const result = queue.then(action); queue = result.catch(() => {}); return result; } } },
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    document: { querySelector: () => null, querySelectorAll: () => [] },
    fetch: async (url, request) => ({ ok: true, json: async () => url === "/api/local/product-metadata" ? { jobs: JSON.parse(request.body).jobs } : {} }),
  });
  vm.runInContext(`${materials}\n${duplicates}\n${learning}\n${app.slice(0, app.indexOf("async function init()"))}\ndelay = () => Promise.resolve(); globalThis.ui = {api, state, canAccessView, orderFromForm};`, context);
  const { ui } = context;
  ui.state.access = { email: "editor@example.com", role: "editor", canEdit: true };
  const data = ui.api.read();
  data.jobs = [];
  data.intake = [];
  ui.api.write(data);
  return ui;
}

const order = (extra = {}) => ({ customer: "松井", product: "慈大式 彫骨器（直・上向）", productCode: "CK001", specShape: "直・上向", quantity: 3, serialNo: "MATERIAL-LOCAL-1", ...extra });
const stock = (snapshot, id) => snapshot.materials.find(material => material.id === id);

test("local confirmed orders, shared Tezoe stock and dedicated stock survive API reload", async () => {
  const ui = harness();
  assert.equal(stock(await ui.api.getMaterialInventory(), "CK001").stockQuantity, 28);
  const input = order({ requestId: "manual-1" });
  const saved = await ui.api.saveJob(input);
  const retry = await ui.api.saveJob(input);
  assert.equal(retry.id, saved.id);
  assert.equal(ui.api.read().jobs.length, 1);
  await assert.rejects(ui.api.saveJob({ ...input, quantity: 4 }), /リクエストID/);
  await ui.api.saveJob(order({ product: "Tezoe スタンツェ（直・上向）", productCode: "26001", quantity: 2, serialNo: "MATERIAL-LOCAL-2", requestId: "tezoe-shared" }));
  await ui.api.saveJob(order({ product: "Tezoe スタンツェ（直・下向）", productCode: "26002", specShape: "直・下向", quantity: 2, serialNo: "MATERIAL-LOCAL-3", requestId: "tezoe-dedicated" }));
  const snapshot = await ui.api.getSnapshot();
  assert.equal(stock(snapshot.materialInventory, "CK001").stockQuantity, 23);
  assert.equal(stock(snapshot.materialInventory, "CK002").stockQuantity, 42);
  assert.equal(stock(snapshot.materialInventory, "TEZOE26002").stockQuantity, -1);
  assert.equal(snapshot.materialInventory.history.filter(event => event.action === "use").length, 3);
});

test("orders from the form retain material words and material transfers through reopening", async () => {
  const { api, orderFromForm } = harness();
  const form = (fields, existing = null, display = "") => ({
    elements: Object.fromEntries(Object.entries({ ...fields, labelKeywords: display }).map(([name, value]) => [name, { value: String(value), dataset: {} }])),
    dataset: {}, _productBase: existing?.product || "", _labelKeywordsBase: existing?.productMaster?.labelKeywords?.join("・") || "",
    querySelector: () => null,
  });
  const name = "慈大式 彫骨器";
  const base = order({ product: name, quantity: 4 });
  const first = await api.saveJob(orderFromForm(form(base)));
  assert.equal(stock(await api.getMaterialInventory(), "CK001").stockQuantity, 24);
  const snapshotFields = () => api.read().jobs.find((job) => job.id === first.id);
  for (const [material, note] of [["白銅", "修正"], ["アリジ", "全角"], ["ｱﾘｼﾞ", "半角"]]) {
    const previous = snapshotFields();
    const payload = orderFromForm(form({ ...base, id: previous.id, version: previous.version, product: `${name} ${material}`, note }, previous));
    assert.equal(payload.product, `${name} ${material}`);
    if (material !== "ｱﾘｼﾞ") assert.equal(payload.productLabelRule.keywords.length, 1);
    await api.saveJob(payload);
    const inventory = await api.getMaterialInventory();
    assert.equal(stock(inventory, "CK001").stockQuantity, 28);
    assert.deepEqual(snapshotFields().materials.allocation, []);
    assert.equal(inventory.unresolved.length, 1);
  }
  const previous = snapshotFields();
  await api.saveJob(orderFromForm(form({ ...base, id: previous.id, version: previous.version, productCode: "CK011", specShape: "弱弯・上向" }, previous)));
  const inventory = await api.getMaterialInventory();
  assert.equal(stock(inventory, "CK001").stockQuantity, 28);
  assert.equal(stock(inventory, "CK011").stockQuantity, 8);
  assert.equal(inventory.unresolved.length, 0);
  assert.deepEqual(snapshotFields().materials.history.map((entry) => [entry.action, entry.materialId, entry.quantity]),
    [["use", "CK001", 4], ["release", "CK001", 4], ["use", "CK011", 4]]);
});

test("MockApi excludes weak-bend-down variants without changing stock or persisted material history", async () => {
  const ui = harness();
  const weakDownOrders = [
    order({ product: "慈大式 彫骨器", productCode: "CK012", specShape: "", quantity: 4, serialNo: "CK012" }),
    order({ product: "Tezoe スタンツェ", productCode: "26012", specShape: "", quantity: 5, serialNo: "26012" }),
    order({ product: "慈大式 彫骨器 弱弯・下向", productCode: "", specShape: "弱弯・下向", quantity: 6, serialNo: "NO-CODE" }),
  ];
  for (const [index, input] of weakDownOrders.entries()) {
    const saved = await ui.api.saveJob({ ...input, requestId: `excluded-${index}` });
    assert.deepEqual(JSON.parse(JSON.stringify(saved.materials.allocation)), [], input.serialNo);
    assert.deepEqual(JSON.parse(JSON.stringify(saved.materials.history)), [], input.serialNo);
  }
  let snapshot = await ui.api.getMaterialInventory();
  assert.deepEqual(snapshot.materials.map(material => material.stockQuantity), [28, 12, 42, 1, 0, 0]);
  assert.equal(snapshot.unresolved.length, 0);
  assert.equal(snapshot.history.filter(event => event.action === "use" || event.action === "release").length, 0);

  const priorMaterialState = {
    version: 1,
    baseline: { allocation: [], at: "2026-10-20T00:00:00.000Z" },
    allocation: [],
    history: [
      { id: "prior-use", action: "use", materialId: "CK001", quantity: 2, at: "2026-10-20T00:00:00.000Z", date: "2026-10-20", actor: "", jobId: "legacy-weak-down", product: "慈大式 彫骨器", customer: "松井", serialNo: "LEGACY", orderId: "", note: "既存の材料記録" },
      { id: "prior-release", action: "release", materialId: "CK001", quantity: 2, at: "2026-10-20T01:00:00.000Z", date: "2026-10-20", actor: "", jobId: "legacy-weak-down", product: "慈大式 彫骨器", customer: "松井", serialNo: "LEGACY", orderId: "", note: "既存の訂正記録" },
    ],
    requests: [],
  };
  const legacy = {
    id: "legacy-weak-down", ...weakDownOrders[0], quantity: 4, version: 1,
    createdAt: "2026-10-01T00:00:00.000Z", updatedAt: "2026-10-20T00:00:00.000Z", archived: false,
    shippingStatus: "not_ready", completedAt: "", stages: { finish: { status: "working", assignee: "" } },
    materials: priorMaterialState,
  };
  const data = ui.api.read();
  data.jobs.push(legacy);
  ui.api.write(data);
  snapshot = await ui.api.getMaterialInventory();
  const beforeHistory = JSON.parse(JSON.stringify(snapshot.history.filter(event => event.jobId === legacy.id)));
  assert.equal(snapshot.unresolved.some(item => item.id === legacy.id), false);

  const edited = await ui.api.saveJob({ ...legacy, quantity: 7, requestId: "legacy-excluded-quantity" });
  assert.equal(edited.quantity, 7);
  assert.deepEqual(JSON.parse(JSON.stringify(edited.materials.history)), priorMaterialState.history);
  snapshot = await ui.api.getMaterialInventory();
  assert.equal(snapshot.unresolved.some(item => item.id === legacy.id), false);
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot.history.filter(event => event.jobId === legacy.id))), beforeHistory);
  assert.deepEqual(snapshot.materials.map(material => material.stockQuantity), [28, 12, 42, 1, 0, 0]);
});

test("local product material exclusion persists across orders and restores unresolved checks without ledger edits", async () => {
  const ui = harness();
  const initial = await ui.api.saveJob(order({ product: "確認対象 CK099", productCode: "CK099", specShape: "弱弯・上向", quantity: 3, requestId: "local-unresolved" }));
  let snapshot = await ui.api.getMaterialInventory();
  const unresolved = snapshot.unresolved.find(item => item.id === initial.id);
  assert.ok(unresolved?.productKey);
  const stockBefore = snapshot.materials.map(item => item.stockQuantity);
  const historyBefore = snapshot.history.map(item => item.id);

  snapshot = await ui.api.saveMaterialExclusion({ requestId: "local-exclude", action: "exclude", jobId: initial.id, productKey: unresolved.productKey });
  assert.equal(snapshot.excludedProducts.length, 1);
  assert.equal(snapshot.unresolved.some(item => item.id === initial.id), false);
  assert.deepEqual(snapshot.materials.map(item => item.stockQuantity), stockBefore);
  assert.deepEqual(snapshot.history.map(item => item.id), historyBefore);
  const next = await ui.api.saveJob(order({ product: initial.product, productCode: initial.productCode, specShape: initial.specShape, quantity: 8, serialNo: "LOCAL-SECOND", requestId: "local-same-product" }));
  assert.deepEqual(JSON.parse(JSON.stringify(next.materials.allocation)), []);
  assert.equal((await ui.api.getMaterialInventory()).unresolved.length, 0);

  const active = (await ui.api.getMaterialInventory()).excludedProducts[0];
  const duplicate = { requestId: "local-already-excluded", action: "exclude", jobId: next.id, productKey: active.key };
  assert.equal((await ui.api.saveMaterialExclusion(duplicate)).excludedProducts[0].id, active.id);
  snapshot = await ui.api.saveMaterialExclusion({ requestId: "local-restore", action: "restore", ruleId: active.id, productKey: active.key });
  assert.equal(snapshot.excludedProducts.length, 0);
  assert.equal(snapshot.unresolved.some(item => item.id === initial.id), true);
  assert.equal(snapshot.unresolved.some(item => item.id === next.id), true);
  assert.deepEqual(snapshot.materials.map(item => item.stockQuantity), stockBefore);
  assert.deepEqual(snapshot.history.map(item => item.id), historyBefore);
  assert.equal((await ui.api.saveMaterialExclusion(duplicate)).excludedProducts.length, 0);
});

test("local receipts and order saves share a lock and retain both mutations", async () => {
  const ui = harness();
  const purchase = await ui.api.saveMaterialOrder({ requestId: "purchase", materialId: "CK001", orderDate: "2026-10-20", quantity: 10, expectedDate: "2026-10-30", note: "分納" });
  const receipt = { requestId: "receipt", orderId: purchase.orders[0].id, date: "2026-10-21", quantity: 4, note: "" };
  await Promise.all([ui.api.saveJob(order({ requestId: "job" })), ui.api.receiveMaterialOrder(receipt)]);
  const snapshot = await ui.api.receiveMaterialOrder(receipt);
  assert.equal(stock(snapshot, "CK001").stockQuantity, 29);
  assert.equal(stock(snapshot, "CK001").onOrderQuantity, 6);
  assert.equal(snapshot.orders[0].receivedQuantity, 4);
  assert.equal(snapshot.history.filter(event => event.action === "receive").length, 1);
  const { revision, quantity, receivedQuantity, remainingQuantity, canceledQuantity } = snapshot.orders[0];
  await ui.api.cancelMaterialOrder({
    requestId: "cancel", orderId: receipt.orderId, date: "2026-10-21", note: "残数の発注取消",
    expectedOrder: { revision, quantity, receivedQuantity, remainingQuantity, canceledQuantity },
  });
  const adjusted = await ui.api.adjustMaterialStock({ requestId: "adjust", materialId: "CK001", date: "2026-10-21", quantity: -1, note: "棚卸差異" });
  assert.equal(stock(adjusted, "CK001").stockQuantity, 28);
  assert.equal(stock(adjusted, "CK001").onOrderQuantity, 0);
});

test("local material cancellation rejects conflicting snapshots and deduplicates an unchanged retry", async () => {
  const ui = harness();
  const original = (await ui.api.saveMaterialOrder({ requestId: "cancel-purchase", materialId: "CK001", orderDate: "2026-11-01", expectedDate: "2026-11-20", quantity: 10 })).orders[0];
  const cancel = { requestId: "cancel-updated-purchase", orderId: original.id, date: "2026-11-20", note: "残数の発注取消" };
  const expectedOrder = ({ revision, quantity, receivedQuantity, remainingQuantity, canceledQuantity }) =>
    ({ revision, quantity, receivedQuantity, remainingQuantity, canceledQuantity });
  const updated = (await ui.api.updateMaterialOrder({ requestId: "cancel-purchase-edit", orderId: original.id, quantity: 30, expectedDate: original.expectedDate, expectedRevision: original.revision })).orders[0];
  await assert.rejects(ui.api.cancelMaterialOrder({ ...cancel, expectedOrder: expectedOrder(original) }), /別の端末で.*発注残30/);
  const confirmed = { ...cancel, expectedOrder: expectedOrder(updated) };
  await ui.api.cancelMaterialOrder(confirmed);
  const readback = await ui.api.cancelMaterialOrder(confirmed);
  assert.equal(readback.orders[0].canceledQuantity, 30);
  assert.equal(readback.history.filter(event => event.action === "cancel").length, 1);
});

test("local purchase changes, over-receipts and per-material notes persist with distinct effects", async () => {
  const ui = harness();
  const purchase = await ui.api.saveMaterialOrder({ requestId: "purchase", materialId: "CK001", orderDate: "2026-11-01", quantity: 10, expectedDate: "2026-11-20" });
  const [initial] = purchase.orders;
  const note = "本体 13、カブセ 14\n差分は別保管";
  await Promise.all([
    ui.api.updateMaterialOrder({ requestId: "edit", orderId: initial.id, quantity: 12, expectedDate: "2026-11-23", expectedRevision: initial.revision }),
    ui.api.saveMaterialStockNote({ requestId: "note", materialId: "CK001", note, expectedRevision: "" }),
  ]);
  const changed = await ui.api.getMaterialInventory();
  assert.equal(stock(changed, "CK001").stockQuantity, 28);
  assert.equal(stock(changed, "CK001").onOrderQuantity, 12);
  assert.equal(stock(changed, "CK001").nextExpectedDate, "2026-11-23");
  assert.equal(stock(changed, "CK001").note, note);
  const receipt = { orderId: initial.id, date: "2026-11-24", quantity: 13, requestId: "receipt" };
  await ui.api.receiveMaterialOrder(receipt);
  await ui.api.receiveMaterialOrder(receipt);
  const snapshot = await ui.api.getMaterialInventory();
  assert.equal(stock(snapshot, "CK001").stockQuantity, 41);
  assert.equal(stock(snapshot, "CK001").onOrderQuantity, 0);
  assert.equal(stock(snapshot, "CK001").note, note);
  assert.equal(snapshot.orders[0].quantity, 12);
  assert.equal(snapshot.orders[0].receivedQuantity, 13);
  assert.equal(snapshot.history.filter(entry => entry.action === "receive").length, 1);
});

test("local intake candidates deduct on approval only and retry the same confirmed job", async () => {
  const ui = harness();
  const input = order();
  const data = ui.api.read();
  data.intake.push({ id: "intake-material", status: "pending", sourceType: "text", sourceRef: "qa", parsed: input });
  ui.api.write(data);
  assert.equal(stock(await ui.api.getMaterialInventory(), "CK001").stockQuantity, 28);
  const request = { intakeId: "intake-material", order: input };
  const saved = await ui.api.approveIntake(request);
  assert.equal((await ui.api.approveIntake(request)).id, saved.id);
  const snapshot = await ui.api.getMaterialInventory();
  assert.equal(stock(snapshot, "CK001").stockQuantity, 25);
  assert.equal(snapshot.history.filter(event => event.action === "use").length, 1);
});

test("materials view and local material RPCs are hidden from worker and viewer roles", async () => {
  const ui = harness();
  for (const role of ["worker", "viewer"]) {
    ui.state.access = { role, canEdit: false };
    assert.equal(ui.canAccessView("materials"), false);
    await assert.rejects(ui.api.getMaterialInventory(), /編集権限/);
    await assert.rejects(ui.api.adjustMaterialStock({}), /編集権限/);
    await assert.rejects(ui.api.updateMaterialOrder({}), /編集権限/);
    await assert.rejects(ui.api.saveMaterialStockNote({}), /編集権限/);
  }
});
