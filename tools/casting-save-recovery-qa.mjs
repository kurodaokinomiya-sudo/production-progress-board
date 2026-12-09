import assert from "node:assert/strict";
import { runBrowserQa, selectQaView, waitForQaReady } from "./browser-runtime.mjs";

const partId = "demo-lever";
const castingRow = page => page.locator(`#casting-stock-rows tr[data-casting-part="${partId}"]`);
const castingDialog = page => page.locator("#casting-stock-dialog");
const castingStatus = page => page.locator("#casting-stock-status");
const refreshCasting = page => page.locator('[data-casting-action="refresh"]').press("Enter");
const restoreInput = page => page.getByRole("button", { name: "入力内容を開く" }).last().click();

async function waitForStatus(page, text) {
  await castingStatus(page).filter({ hasText: text }).waitFor();
}

async function openCasting(page, action) {
  await castingRow(page).locator(`[data-entry-type="${action}"]`).first().click();
}

async function saveCasting(page, quantity) {
  if (quantity !== undefined) await castingDialog(page).locator('[name="quantity"]').fill(String(quantity));
  await castingDialog(page).locator("#casting-submit").click();
  await castingDialog(page).waitFor({ state: "hidden" });
}

function readUsage(page) {
  return page.evaluate(async partId => {
    const snapshot = await api.getCastingInventory();
    return {
      remaining: snapshot.stock.find(row => row.partId === partId).quantity,
      uses: snapshot.history.filter(row => row.partId === partId && row.type === "use")
        .map(row => ({ quantity: row.quantity, id: row.id })),
      requests: globalThis.qaCastingSaves,
    };
  }, partId);
}

await runBrowserQa("casting-save-recovery", async ({ page, label }) => {
  if (label === "bundle" || process.argv.includes("--tablet")) {
    await page.setViewportSize({ width: 810, height: 1080 });
  }
  await selectQaView(page, "castingStock");
  await page.locator('[data-casting-action="start"]').click();
  await saveCasting(page);
  await waitForStatus(page, "鋳物在庫の管理を開始しました。");
  await page.evaluate(() => {
    const save = api.saveCastingInventoryChange;
    const read = api.getCastingInventory;
    globalThis.qaCastingSaves = [];
    globalThis.qaCastingReads = [];
    api.saveCastingInventoryChange = async function (request) {
      globalThis.qaCastingSaves.push(request);
      const failure = globalThis.qaCastingFailure;
      globalThis.qaCastingFailure = "";
      if (failure === "before") throw new Error("synthetic interruption before save");
      const result = await save.call(this, request);
      if (failure === "after") throw new Error("synthetic reply lost after save");
      return result;
    };
    api.getCastingInventory = function (options) {
      if (options?.opId) {
        globalThis.qaCastingReads.push(options.opId);
        if (globalThis.qaCastingReadUnavailable) throw new Error("synthetic failed result lookup");
      }
      return read.call(this, options);
    };
  });

  await page.evaluate(() => {
    globalThis.qaCastingFailure = "after";
    globalThis.qaCastingReadUnavailable = true;
  });
  await openCasting(page, "use");
  await saveCasting(page, 1);
  await castingRow(page).locator('[data-entry-type="use"]:not([aria-disabled="true"])').waitFor();
  await refreshCasting(page);
  await castingRow(page).getByText("4", { exact: true }).waitFor();

  for (const quantity of [2, 1]) {
    await openCasting(page, "use");
    await saveCasting(page, quantity);
    await waitForStatus(page, "使用を記録しました。");
  }
  const usage = await readUsage(page);

  const { orderId, stockBeforeReceipt } = await page.evaluate(async partId => {
    const result = await api.saveCastingInventoryChange({
      opId: "qa-short-closed-order", date: "2026-11-23", type: "order", partId, variant: "single", quantity: 10,
    });
    return { orderId: result.orders[0].id, stockBeforeReceipt: result.stock.find(row => row.partId === partId).quantity };
  }, partId);
  await refreshCasting(page);
  await openCasting(page, "receive");
  const dialog = castingDialog(page);
  await dialog.locator('[name="quantity"]').fill("6");
  await dialog.getByLabel("今回で入庫を完了").check();
  await saveCasting(page);
  await waitForStatus(page, "実入庫を記録し、発注を完了しました。");
  await castingRow(page).locator('[data-casting-action="details"]').click();
  await dialog.locator(`[data-casting-action="editOrder"][data-entry-id="${orderId}"]`).click();
  await dialog.locator('[name="quantity"]').fill("12");
  const summary = dialog.locator("#casting-entry-summary");
  const preview = await summary.innerText();
  assert.equal(await summary.evaluate(element => element.scrollWidth <= element.clientWidth), true);
  await saveCasting(page);
  await waitForStatus(page, "発注の変更を保存しました。");
  const readback = await page.evaluate(async ({ orderId, partId }) => {
    const result = await api.getCastingInventory();
    const order = result.completedOrders.find(item => item.id === orderId);
    return { order, stock: result.stock.find(row => row.partId === partId).quantity };
  }, { orderId, partId });
  console.log(JSON.stringify({ usage, preview, readback }));

  assert.equal(usage.remaining, 1);
  assert.deepEqual(usage.uses.map(row => row.quantity), [1, 2, 1]);
  assert.equal(new Set(usage.requests.map(request => request.opId)).size, 3);
  await castingRow(page).getByText(String(stockBeforeReceipt + 6), { exact: true }).waitFor();
  assert.match(preview, /発注数 10 → 12個.*入庫済 6個.*発注残 0個.*入荷なし 4 → 6個.*完了/);
  assert.equal(readback.order.quantity, 12);
  assert.equal(readback.order.received, 6);
  assert.equal(readback.order.remaining, 0);
  assert.equal(readback.stock, stockBeforeReceipt + 6);

  // A committed save with a missing reply is recognized by its ID.
  await page.evaluate(() => {
    globalThis.qaCastingFailure = "after";
    globalThis.qaCastingReadUnavailable = false;
  });
  await openCasting(page, "use");
  await saveCasting(page, 1);
  await waitForStatus(page, "使用を記録しました。");
  const confirmed = await readUsage(page);
  assert.equal(confirmed.remaining, readback.stock - 1);
  assert.equal(confirmed.uses.length, 4);
  assert.equal(await page.evaluate(() => globalThis.qaCastingReads.at(-1)), confirmed.requests.at(-1).opId);

  // A pre-commit interruption restores and retries the exact request.
  await page.evaluate(() => { globalThis.qaCastingFailure = "before"; });
  await openCasting(page, "use");
  await saveCasting(page, 2);
  await restoreInput(page);
  assert.equal(await dialog.locator('[name="quantity"]').inputValue(), "2");
  await dialog.locator('[name="quantity"]').fill("1");
  await dialog.locator("#casting-submit").click();
  assert.match(await dialog.locator("#casting-dialog-status").innerText(), /元の入力で再試行/);
  assert.equal((await readUsage(page)).requests.length, confirmed.requests.length + 1);
  await saveCasting(page, 2);
  await waitForStatus(page, "使用を記録しました。");
  const retried = await readUsage(page);
  assert.deepEqual(retried.requests.at(-1), retried.requests.at(-2));
  assert.equal(retried.remaining, confirmed.remaining - 2);
  assert.equal(retried.uses.length, 5);

  // If the lookup is offline after commit, explicitly retrying still applies once.
  await page.evaluate(() => {
    globalThis.qaCastingFailure = "after";
    globalThis.qaCastingReadUnavailable = true;
  });
  await openCasting(page, "use");
  await saveCasting(page, 1);
  await restoreInput(page);
  await saveCasting(page);
  await waitForStatus(page, "使用を記録しました。");
  const alreadySaved = await readUsage(page);
  assert.deepEqual(alreadySaved.requests.at(-1), alreadySaved.requests.at(-2));
  assert.equal(alreadySaved.remaining, retried.remaining - 1);
  assert.equal(alreadySaved.uses.length, 6);

  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForQaReady(page);
  await selectQaView(page, "castingStock");
  await castingRow(page).getByText(String(alreadySaved.remaining), { exact: true }).waitFor();
  await castingRow(page).locator('[data-casting-action="details"]').click();
  assert.match(await dialog.innerText(), /入荷なし 6個で完了/);
}, { paths: process.argv.includes("--source-only") ? ["/src/index.html"] : undefined, channel: "chrome" });
