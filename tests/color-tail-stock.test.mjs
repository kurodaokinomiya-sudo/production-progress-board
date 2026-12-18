import assert from "node:assert/strict";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const date = "2026-12-10";
const partId = "aluminum-red";
const quantityFor = (snapshot, id = partId) => snapshot.items.find(item => item.id === id).quantity;
const orderFor = snapshot => snapshot.items.find(item => item.id === partId).order;

async function fixture() {
  const { context, grids, state } = await sheetsFixture([
    "apps-script/AccessControl.gs", "apps-script/CastingStock.gs", "src/color-tail-stock.js", "apps-script/ColorTailStock.gs",
  ]);
  const ownerEmail = "owner@example.com";
  let access;
  const signIn = role => { access = role ? context.accessContext_(`${role}@example.com`, role, true) : null; };
  context.Session.getEffectiveUser = () => ({ getEmail: () => ownerEmail });
  context.readAccessContext_ = () => access;
  signIn("owner");
  const quantities = Object.fromEntries(context.getColorTailInventory().items.map(item => [item.id, 20]));
  return { api: context, grids, state, signIn, quantities, name: context.COLOR_TAIL_STOCK_SHEET_ };
}

test("catalog follows the source subdivisions and owner setup requires a count for every item", async () => {
  const { api, grids, name, quantities } = await fixture();
  const empty = api.getColorTailInventory();
  assert.equal(empty.initialized, false);
  assert.equal(empty.items.length, 15);
  assert.deepEqual(Array.from(api.ColorTailStock.GROUPS, group => empty.items.filter(item => item.group === group.id).length), [5, 2, 4, 3, 1]);
  const aluminum = empty.items.filter(item => item.group === "aluminum");
  assert.deepEqual(Array.from(aluminum, item => `${item.name} ${item.detail}`), ["赤 2 mm", "青 3 mm", "オレンジ 4 mm", "緑 5 mm", "紫 1 mm・6 mm"]);
  assert.ok(empty.items.every(item => item.quantity === null));
  const incomplete = { ...quantities };
  delete incomplete[partId];
  assert.throws(() => api.startColorTailInventory({ quantities: incomplete }), /すべての品目/);
  assert.equal(grids.has(name), false);
  const firstCounts = { ...quantities, [partId]: 0 };
  const opening = api.startColorTailInventory({ quantities: firstCounts });
  assert.equal(quantityFor(opening), 0);
  assert.equal(opening.opening.actor, "owner@example.com");
  assert.equal(quantityFor(api.startColorTailInventory({ quantities: firstCounts })), 0);
  assert.throws(() => api.startColorTailInventory({ quantities }), /COLOR_TAIL_STOCK_CHANGED/);
  assert.equal(grids.get(name).length, 2);
});

test("viewers can read inventory but only workers and above may record changes", async () => {
  const { api, grids, name, signIn, state, quantities } = await fixture();
  const change = { type: "use", partId, quantity: 2, date, opId: "operation-viewer", expectedRevision: "" };
  signIn("viewer");
  assert.throws(() => api.startColorTailInventory({ quantities }), /OWNER_REQUIRED/);
  assert.throws(() => api.getCastingInventory(), /WORKER_REQUIRED/);
  assert.throws(() => api.saveColorTailInventoryChange(change), /WORKER_REQUIRED/);
  signIn("owner");
  api.startColorTailInventory({ quantities });

  // Re-check authorization after acquiring the same lock used for other workbook mutations.
  let checks = 0;
  const readAccess = api.readAccessContext_;
  api.readAccessContext_ = () => (++checks === 2 ? null : readAccess());
  assert.throws(() => api.saveColorTailInventoryChange(change), /ACCESS_DENIED/);
  assert.equal(state.locked, false);
  api.readAccessContext_ = readAccess;

  checks = 0;
  api.readAccessContext_ = () => { if (++checks === 2) signIn("viewer"); return readAccess(); };
  assert.throws(() => api.saveColorTailInventoryChange(change), /WORKER_REQUIRED/);
  assert.equal(state.locked, false);
  api.readAccessContext_ = readAccess;
  for (const type of ["use", "order", "receive", "adjust"]) {
    assert.throws(() => api.saveColorTailInventoryChange({ ...change, type, quantity: type === "adjust" ? 0 : 2 }), /WORKER_REQUIRED/);
  }
  assert.equal(quantityFor(api.getColorTailInventory()), 20);
  assert.equal(api.getColorTailInventory().history.length, 0);
  let revision = "";
  for (const [index, role] of ["worker", "editor", "admin", "owner"].entries()) {
    signIn(role);
    if (role !== "owner") assert.throws(() => api.startColorTailInventory({ quantities }), /OWNER_REQUIRED/);
    assert.equal(quantityFor(api.getColorTailInventory()), 20 - index * 2);
    const opId = `operation-${role}`;
    const result = api.saveColorTailInventoryChange({ ...change, opId, expectedRevision: revision });
    assert.equal(quantityFor(result), 18 - index * 2);
    assert.equal(result.history[0].actor, `${role}@example.com`);
    revision = opId;
  }
  signIn(null);
  assert.throws(() => api.getColorTailInventory(), /ACCESS_DENIED/);
  assert.throws(() => api.saveColorTailInventoryChange(change), /ACCESS_DENIED/);
  assert.equal(grids.get(name).length, 6);
});

test("a worker can order, receive, use and adjust, and a subsequent viewer sees the same four entries", async () => {
  const { api, signIn, quantities } = await fixture();
  api.startColorTailInventory({ quantities });
  signIn("worker");
  let expectedRevision = "";
  for (const [type, quantity, stock] of [["order", 4, 20], ["receive", 4, 24], ["use", 2, 22], ["adjust", 0, 0]]) {
    const opId = "operation-" + type;
    const result = api.saveColorTailInventoryChange({ type, quantity, partId, date, opId, expectedRevision });
    assert.equal(quantityFor(result), stock);
    expectedRevision = opId;
  }
  signIn("viewer");
  assert.equal(api.getColorTailInventory().history.length, 4);
  assert.equal(quantityFor(api.getColorTailInventory()), 0);
});

test("orders do not increase stock, partial receipts retain the remainder, and full or confirmed excess receipts close the order", async () => {
  const { api, quantities, grids, name } = await fixture();
  api.startColorTailInventory({ quantities });
  const order = { type: "order", partId, quantity: 7, date, dueDate: "2026-12-20", opId: "operation-order", expectedRevision: "" };
  const ordered = api.saveColorTailInventoryChange(order);
  assert.equal(quantityFor(ordered), 20);
  assert.equal(orderFor(ordered).remaining, 7);
  assert.equal(orderFor(ordered).dueDate, "2026-12-20");
  assert.throws(() => api.saveColorTailInventoryChange({ ...order, opId: "operation-new-order", expectedRevision: order.opId }), /入荷待ち/);
  const first = { type: "receive", partId, quantity: 4, date, opId: "operation-receipt-one", expectedRevision: order.opId };
  assert.throws(() => api.saveColorTailInventoryChange({ ...first, date: "2026-12-09" }), /発注日以降/);
  const received = api.saveColorTailInventoryChange(first);
  assert.equal(quantityFor(received), 24);
  assert.equal(orderFor(received).remaining, 3);
  assert.throws(() => api.saveColorTailInventoryChange({ ...first, opId: "operation-stale" }), /COLOR_TAIL_STOCK_CHANGED/);
  const last = { ...first, quantity: 5, expectedRevision: first.opId, opId: "operation-receipt-two" };
  assert.throws(() => api.saveColorTailInventoryChange(last), /発注残を超えています/);
  const closed = api.saveColorTailInventoryChange({ ...last, confirmExcess: true });
  assert.equal(quantityFor(closed), 29);
  assert.equal(orderFor(closed), null);
  assert.equal(closed.history[0].orderRemaining, 0);
  assert.deepEqual(Array.from(api.getColorTailInventory().history, row => row.type), ["receive", "receive", "order"]);
  assert.equal(grids.get(name).length, 5);
});

test("stale adjustments fail per item and success after a lost reply can be checked and retried once", async () => {
  const { api, grids, name, quantities, state } = await fixture();
  api.startColorTailInventory({ quantities });
  const use = { type: "use", partId, quantity: 3, date, opId: "operation-use", expectedRevision: "" };
  state.afterFlush = () => { throw new Error("synthetic response lost"); };
  assert.throws(() => api.saveColorTailInventoryChange(use), /synthetic response lost/);
  state.afterFlush = null;
  assert.equal(api.getColorTailInventory({ opId: use.opId }).operationRecorded, true);
  assert.equal(quantityFor(api.saveColorTailInventoryChange(use)), 17);
  assert.throws(() => api.saveColorTailInventoryChange({ ...use, quantity: 2 }), /同じ記録ID/);
  assert.throws(() => api.saveColorTailInventoryChange({ ...use, opId: "operation-excess", quantity: 18, expectedRevision: use.opId }), /在庫が不足/);

  const adjust = { type: "adjust", partId, quantity: 0, date, opId: "operation-adjust", expectedRevision: "", note: "棚卸" };
  assert.throws(() => api.saveColorTailInventoryChange(adjust), /COLOR_TAIL_STOCK_CHANGED/);
  api.saveColorTailInventoryChange({ ...adjust, partId: "grip-blue" });
  const snapshot = api.saveColorTailInventoryChange({ ...adjust, opId: "operation-adjust-red", expectedRevision: use.opId });
  assert.equal(quantityFor(snapshot), 0);
  assert.equal(quantityFor(snapshot, "grip-blue"), 0);
  assert.equal(quantityFor(snapshot, "aluminum-blue"), 20);
  assert.equal(snapshot.history[0].before, 17);
  assert.equal(snapshot.history[0].after, 0);
  assert.equal(grids.get(name).length, 5);
});
