import assert from "node:assert/strict";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const sheetName = "工程管理_色しっぽ在庫";
const sourceAsOf = "2026-12-10";
const owner = "owner@example.invalid";
const editor = "editor@example.invalid";
const product = (id, quantity, extra) => ({
  id, category: "検証用", shape: "直", color: "BL", tip: "", size: "3㎜", quantity, ...extra,
});
const seed = { sourceAsOf, items: [product("QA-MiXeD1", 5), product("QA-2", 3)] };
const request = (opId, extra) => ({
  opId, itemId: seed.items[0].id, type: "ship", quantity: 2, expectedRevision: "", ...extra,
});

async function setup(opening = seed) {
  const fixture = await sheetsFixture(["src/in-house-color-tail-stock.js", "apps-script/InHouseColorTailStock.gs", "apps-script/AccessControl.gs"]);
  const { context, grids } = fixture;
  if (opening) grids.set(sheetName, [["記録ID", "内容JSON"], ["開始", JSON.stringify(opening)]]);
  context.Session.getActiveUser = () => ({ getEmail: () => editor });
  context.Session.getEffectiveUser = () => ({ getEmail: () => owner });
  const role = value => fixture.properties.set(context.ACCESS_CONFIG_KEY, JSON.stringify({ version: 1, users: [{ email: editor, role: value }] }));
  role("editor");
  return { ...fixture, role, get: context.getInHouseColorTailInventory, save: context.saveInHouseColorTailInventoryChange };
}

test("source items preserve their product codes and balances through shipment, receipt and adjustment", async () => {
  const { get, save, state, grids } = await setup();
  const initial = get();
  assert.equal(initial.initialized, true);
  assert.equal(initial.sourceAsOf, sourceAsOf);
  assert.equal(initial.items[0].id, "QA-MiXeD1");
  assert.equal(initial.items[0].size, "3㎜");
  assert.equal(initial.items[0].quantity, 5);
  assert.equal(state.writes, 0);
  state.beforeWrite = ({ name }) => {
    assert.equal(state.locked, true);
    assert.equal(name, sheetName);
  };
  assert.equal(save(request("ship-1", { note: "  合成品のみ  " })).items[0].quantity, 3);
  assert.equal(save(request("receive-2", { type: "receive", quantity: 4, expectedRevision: "ship-1" })).items[0].quantity, 7);
  const adjusted = save(request("adjust-3", { type: "adjust", quantity: 0, expectedRevision: "receive-2" }));
  assert.equal(adjusted.items[0].quantity, 0);
  assert.equal(adjusted.items[0].revision, "adjust-3");
  const latest = get();
  assert.equal(latest.revision, 3);
  assert.deepEqual(Array.from(latest.history, ({ type, before, after }) => [type, before, after]), [
    ["adjust", 7, 0], ["receive", 3, 7], ["ship", 5, 3],
  ]);
  assert.equal(latest.history[2].note, "合成品のみ");
  assert.equal(latest.history[2].actor, editor);
  assert.ok(Number.isFinite(Date.parse(latest.history[2].createdAt)));
  assert.equal(grids.get(sheetName).at(-1)[0], "op:adjust-3");
  assert.equal(latest.items[1].quantity, 3);
});

test("an ambiguous write retries once under the original ID even after another update", async () => {
  const { save, get, state, grids } = await setup();
  const shipment = request("lost-reply", { note: "  テスト  " });
  state.afterFlush = () => { throw new Error("lost response"); };
  assert.throws(() => save(shipment), /lost response/);
  state.afterFlush = null;
  assert.equal(get().items[0].quantity, 3, "the accepted shipment survived the failed reply");
  save(request("other-update", { type: "receive", quantity: 1, expectedRevision: shipment.opId }));
  const retry = save({ ...shipment, note: "テスト" });
  assert.equal(retry.items[0].quantity, 4);
  assert.equal(retry.revision, 2);
  assert.equal(state.writes, 2);
  assert.equal(grids.get(sheetName).length, 4);
  assert.throws(() => save({ ...shipment, quantity: 3 }), /COLOR_TAIL_INVALID/);
  assert.equal(state.writes, 2);
});

test("adjacent products can save independently while stale revisions and invalid totals are blocked", async () => {
  const { get, save, state } = await setup();
  assert.throws(() => save(request("overdraw", { quantity: 6 })), /COLOR_TAIL_INVALID: 在庫が不足/);
  for (const amount of [0, -1, 0.5, "1", true, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => save(request("invalid", { quantity: amount })), /COLOR_TAIL_INVALID/);
  }
  assert.throws(() => save(request("bad-type", { type: "order" })), /COLOR_TAIL_INVALID/);
  assert.throws(() => save(request("overflow", { type: "receive", quantity: Number.MAX_SAFE_INTEGER })), /COLOR_TAIL_INVALID/);
  assert.throws(() => save(request("unknown", { itemId: "qa-mixed1" })), /COLOR_TAIL_INVALID/);
  assert.equal(state.writes, 0);
  save(request("first"));
  save(request("second", { itemId: "QA-2", type: "receive", quantity: 1 }));
  assert.throws(() => save(request("stale-adjustment", { type: "adjust", quantity: 1 })), /COLOR_TAIL_STALE/);
  assert.throws(() => save(request("stale-shipment")), /COLOR_TAIL_STALE/);
  assert.equal(state.writes, 2);
  assert.deepEqual(Array.from(get().items, item => item.quantity), [3, 4]);
});

test("worker and viewer cannot read or write and a queued editor is rechecked under lock", async () => {
  const { context, role, get, save, state } = await setup();
  for (const roleName of ["worker", "viewer"]) {
    role(roleName);
    assert.throws(get, /EDITOR_REQUIRED/);
    assert.throws(() => save(request("denied")), /EDITOR_REQUIRED/);
  }
  role("editor");
  context.LockService.getScriptLock = () => ({
    waitLock() { role("worker"); state.locked = true; },
    releaseLock() { state.locked = false; },
  });
  assert.throws(() => save(request("downgraded")), /EDITOR_REQUIRED/);
  assert.equal(state.writes, 0);
  assert.equal(state.locked, false);
});

test("missing opening inventory and corruption fail closed without creating or appending records", async () => {
  const { get, save, state, grids } = await setup(null);
  const empty = get();
  assert.equal(empty.initialized, false);
  assert.equal(empty.items.length, 0);
  assert.throws(() => save(request("unseeded")), /COLOR_TAIL_NOT_STARTED/);
  assert.equal(grids.has(sheetName), false);

  const header = ["記録ID", "内容JSON"];
  grids.set(sheetName, [["wrong", "header"], ["開始", JSON.stringify(seed)]]);
  assert.throws(get, /見出し/);
  for (const invalidSeed of [{ ...seed, sourceAsOf: "2026-02-31" }, { ...seed, items: [seed.items[0], seed.items[0]] }]) {
    grids.set(sheetName, [header, ["開始", JSON.stringify(invalidSeed)]]);
    assert.throws(get, /開始記録/);
    assert.throws(() => save(request("corrupt-seed")), /開始記録/);
  }
  grids.set(sheetName, [header, ["開始", JSON.stringify(seed)], ["op:corrupt", "{"]]);
  assert.throws(get, /3行目/);
  assert.throws(() => save(request("corrupt-row")), /3行目/);
  assert.equal(state.writes, 0);
});

test("recent history is bounded and old records still support idempotent retry", async () => {
  const { save } = await setup();
  const first = request("entry-0", { type: "receive", quantity: 1 });
  save(first);
  for (let index = 1; index <= 51; index += 1) {
    save(request(`entry-${index}`, { type: "receive", quantity: 1, expectedRevision: `entry-${index - 1}` }));
  }
  const retry = save(first);
  assert.equal(retry.revision, 52);
  assert.equal(retry.items[0].quantity, 57);
  assert.equal(retry.history.length, 50);
  assert.equal(retry.history[0].opId, "entry-51");
  assert.equal(retry.history.at(-1).opId, "entry-2");
});
