import assert from "node:assert/strict";
import { runBrowserQa, selectQaView, waitForQaReady } from "./browser-runtime.mjs";

async function materialCancellation(page, other, materialId) {
  const purchase = await page.evaluate(async materialId => {
    const snapshot = await api.saveMaterialOrder({
      requestId: "qa-material-" + materialId, materialId, orderDate: "2026-11-20", expectedDate: "2026-12-02", quantity: 10,
    });
    return snapshot.orders.find(order => order.materialId === materialId);
  }, materialId);
  await selectQaView(page, "materials");
  await selectQaView(other, "materials");
  const button = (tab, action) => tab.locator(`#material-order-rows [data-material-order="${purchase.id}"][data-material-action="${action}"]`);
  await page.locator('[data-material-action="refresh"]').click();
  await button(page, "cancel").click();
  const dialog = page.locator("#material-dialog");
  await page.evaluate(() => {
    const cancel = api.cancelMaterialOrder;
    globalThis.qaMaterialCancels = [];
    api.cancelMaterialOrder = function (payload) {
      globalThis.qaMaterialCancels.push(payload);
      return cancel.call(this, payload);
    };
  });
  await dialog.locator('[name="note"]').fill("残数を確認");
  assert.match(await dialog.locator("#material-dialog-summary").innerText(), /発注残 10 セット/);

  await other.locator('[data-material-action="refresh"]').click();
  await button(other, "editOrder").click();
  await other.locator('#material-dialog [name="quantity"]').fill("30");
  await other.locator("#material-submit").click();
  await other.locator("#material-dialog").waitFor({ state: "hidden" });

  await dialog.locator("#material-submit").click();
  await dialog.getByRole("status").filter({ hasText: "発注残30" }).waitFor();
  assert.match(await dialog.locator("#material-dialog-summary").innerText(), /発注残 10 セット/);
  assert.equal(await dialog.locator('[name="note"]').inputValue(), "残数を確認");
  const rejected = await page.evaluate(async id => (await api.getMaterialInventory()).orders.find(order => order.id === id), purchase.id);
  assert.equal(rejected.remainingQuantity, 30);
  assert.equal(rejected.canceledQuantity, 0);

  await dialog.getByRole("button", { name: "閉じる", exact: true }).click();
  await page.locator('[data-material-action="refresh"]').click();
  await button(page, "cancel").click();
  assert.match(await dialog.locator("#material-dialog-summary").innerText(), /発注残 30 セット/);
  assert.equal(await dialog.locator('[name="note"]').inputValue(), "残数を確認");
  await dialog.locator("#material-submit").click();
  await dialog.waitFor({ state: "hidden" });
  const attempts = await page.evaluate(() => globalThis.qaMaterialCancels);
  assert.deepEqual(attempts.map(attempt => attempt.expectedOrder.remainingQuantity), [10, 30]);
  assert.notEqual(attempts[0].requestId, attempts[1].requestId);
  const readback = await other.evaluate(async id => {
    const snapshot = await api.getMaterialInventory();
    return { order: snapshot.orders.find(order => order.id === id), cancellations: snapshot.history.filter(entry => entry.orderId === id && entry.action === "cancel") };
  }, purchase.id);
  assert.equal(readback.order.canceledQuantity, 30);
  assert.equal(readback.cancellations.length, 1);
}

async function castingReceipt(page, partId) {
  await selectQaView(page, "castingStock");
  if (!await page.evaluate(async () => (await api.getCastingInventory()).initialized)) {
    await page.locator('[data-casting-action="start"]').click();
    await page.locator("#casting-submit").click();
    await page.waitForFunction(async () => (await api.getCastingInventory()).initialized);
  }
  const seed = await page.evaluate(async partId => {
    const snapshot = await api.getCastingInventory();
    const stock = snapshot.stock.find(entry => entry.partId === partId && entry.location === "1F");
    const before = "qa-order-before-" + partId;
    const after = "qa-order-after-" + partId;
    const request = { type: "order", partId, variant: stock.variant, quantity: 10 };
    await api.saveCastingInventoryChange({ ...request, opId: before, date: "2026-11-20" });
    await api.saveCastingInventoryChange({ ...request, opId: after, date: "2026-12-01" });
    return { before, after, opening: stock.quantity, variant: stock.variant };
  }, partId);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForQaReady(page);
  await selectQaView(page, "castingStock");

  const partRow = page.locator(`#casting-stock-rows tr[data-casting-part="${partId}"]`);
  const dialog = page.locator("#casting-stock-dialog");
  await partRow.locator('[data-casting-action="details"]').click();
  await dialog.locator(`[data-entry-type="receive"][data-entry-id="${seed.after}"]`).click();
  const dateOptions = dialog.locator(".casting-entry-options");
  if (await dateOptions.getAttribute("open") === null) await dateOptions.getByText("日付・備考").click();
  await dateOptions.getByLabel("入庫日").fill("2026-11-24");
  assert.equal(await dialog.locator("#casting-submit").isDisabled(), true);
  assert.match(await dialog.locator("#casting-entry-summary").innerText(), /指定した発注の発注日.*以降の入庫日/);
  await dialog.getByRole("button", { name: "閉じる", exact: true }).click();
  await page.getByRole("button", { name: "変更を破棄して閉じる" }).click();

  await partRow.locator('[data-entry-type="receive"][data-casting-slot="procurement"]').click();
  await dateOptions.getByText("日付・備考").click();
  await dateOptions.getByLabel("入庫日").fill("2026-11-24");
  await dialog.getByLabel("数量（個）").fill("15");
  assert.match(await dialog.locator("#casting-entry-summary").innerText(), /発注残 10 → 0個.*入庫日より後の発注残 10個/);
  assert.match(await dialog.locator("#casting-over-receipt").innerText(), /5個多く入庫.*届いた 15個/);
  await page.evaluate(() => {
    const save = api.saveCastingInventoryChange;
    api.saveCastingInventoryChange = function (payload) {
      if (payload.type === "receive") globalThis.qaCastingReceipt = payload;
      return save.call(this, payload);
    };
  });
  await dialog.getByRole("button", { name: "超過を含めて入庫を記録" }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(async partId => (await api.getCastingInventory()).history.some(row => row.partId === partId && row.type === "receive"), partId);
  const submitted = await page.evaluate(() => globalThis.qaCastingReceipt);
  assert.equal(submitted.date, "2026-11-24");
  assert.equal(submitted.quantity, 15);
  assert.equal(submitted.expectedOrderRemainder, 10);
  assert.deepEqual(submitted.expectedOrders, [{ id: seed.before, revision: seed.before }]);
  assert.equal(submitted.confirmOverReceipt, true);

  const readback = async () => page.evaluate(async ({ partId, variant }) => {
    const snapshot = await api.getCastingInventory();
    return {
      quantity: snapshot.stock.find(entry => entry.partId === partId && entry.variant === variant && entry.location === "1F").quantity,
      orders: snapshot.orders.filter(order => order.partId === partId).map(order => [order.id, order.remaining]),
      receipts: snapshot.history.filter(row => row.partId === partId && row.type === "receive").map(row =>
        ({ date: row.date, quantity: row.quantity, allocations: row.orderAllocations, excess: row.excessQuantity })),
    };
  }, { partId, variant: seed.variant });
  const expected = {
    quantity: seed.opening + 15, orders: [[seed.after, 10]],
    receipts: [{ date: "2026-11-24", quantity: 15, allocations: [{ orderId: seed.before, quantity: 10 }], excess: 5 }],
  };
  assert.deepEqual(await readback(), expected);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForQaReady(page);
  assert.deepEqual(await readback(), expected);
}

await runBrowserQa("inventory-cancel-receipt", async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(page.url(), { waitUntil: "domcontentloaded" });
  await waitForQaReady(other);
  try {
    for (const { width, height, material, castingPart } of [
      { width: 1280, height: 900, material: "CK001", castingPart: "demo-frame" },
      { width: 810, height: 1080, material: "CK011", castingPart: "demo-lever" },
    ]) {
      await page.setViewportSize({ width, height });
      await materialCancellation(page, other, material);
      await castingReceipt(page, castingPart);
    }
  } finally {
    await other.close();
  }
}, { paths: ["/src/index.html"], channel: "chrome" });
