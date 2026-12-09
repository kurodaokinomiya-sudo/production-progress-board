import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, qaBaseUrl } from "./browser-runtime.mjs";

const output = path.resolve("output/polishing");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PROGRESS_BOARD_QA_CHANNEL || undefined });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
const storedJobs = () => page.evaluate(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs);
const finishButton = (id) => page.locator(`#orders-workspace button[data-order-id="${id}"][data-stage-key="finish"]`);
async function view(name) {
  const button = page.locator(`[data-view="${name}"]`);
  if (!await button.isVisible()) await page.locator("[data-action='toggle-nav']").click();
  await button.click();
  await page.locator(`[data-view-panel="${name}"]`).waitFor({ state: "visible" });
}
async function send(id) {
  await page.locator(`[data-view-panel="orders"] [data-action="open-polishing-send"][data-order-id="${id}"]`).click();
  await page.waitForFunction((id) => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find((job) => job.id === id).polishing?.sentQuantity > 0, id);
  await page.waitForFunction(() => ![...document.querySelectorAll(".polishing-send-button")].some((button) => button.disabled));
}
try {
  await page.goto(await qaBaseUrl("/src/index.html"), { waitUntil: "domcontentloaded" });
  await page.locator("#orders-workspace .ledger-viewport").waitFor();
  assert.equal(await page.locator("#completed-nav-count").isVisible(), false);
  const before = await storedJobs();
  await send("DEMO-001");
  await send("DEMO-002");
  await finishButton("DEMO-001").click();
  assert.equal(await page.locator("#process-stage-finish").innerText(), "最終仕上げ");
  assert.equal(await page.locator('#process-form [data-stage-key="finish"] [data-status="not_started"]').count(), 1);
  assert.equal(await page.locator('#process-form [data-stage-key="finish"] [data-status="done"]:enabled').count(), 0, "全数戻り前は最終仕上げの完了操作を提供しない");
  await page.locator('[data-action="close-process-dialog"]').first().click();
  await view("polishing");
  await page.locator('[data-polishing-select-id="DEMO-001"]').check();
  await page.locator('[data-polishing-select-id="DEMO-002"]').check();
  assert.match(await page.locator("#polishing-selection-summary").innerText(), /2件.*21丁/);
  assert.equal(await page.locator("#polishing-workspace input[type='number']").count(), 0);
  await page.waitForFunction(() => document.querySelector("#toast-stack").childElementCount === 0);
  await page.screenshot({ path: path.join(output, "desktop-selected-returns.png"), fullPage: true });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.screenshot({ path: path.join(output, "tablet-selected-returns.png"), fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.locator("#polishing-return-button").click();
  await page.waitForFunction(() => ["DEMO-001", "DEMO-002"].every(id => {
    const job = JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find(job => job.id === id);
    return job.polishing.returnedQuantity === job.polishing.sentQuantity;
  }));
  const returnedJobs = await storedJobs();
  for (const [id, sent, returned] of [["DEMO-001", 10, 10], ["DEMO-002", 11, 11]]) {
    const job = returnedJobs.find((entry) => entry.id === id);
    assert.equal(job.polishing.sentQuantity, sent);
    assert.equal(job.polishing.returnedQuantity, returned);
    assert.equal(job.stages.finish.status, "working");
    for (const key of ["customer", "product", "quantity", "serialNo", "labelPrintStatus", "labelPrintedAt"]) assert.equal(job[key], before.find((entry) => entry.id === id)[key]);
  }
  assert.match(await page.locator("#polishing-totals").innerText(), /21/);
  await page.locator("#polishing-filter").selectOption("finishing");
  assert.equal(await page.locator("[data-polishing-row]").count(), 2);
  await page.locator('[data-polishing-row="DEMO-001"] [data-action="open-process"]').click();
  assert.equal(await page.locator('#process-form [data-stage-key="finish"] [data-status="working"]').getAttribute("aria-pressed"), "true");
  for (const key of ["welding", "base", "grinding", "heat", "finish"]) await page.locator(`[data-stage-key="${key}"] [data-status="done"]`).click();
  await page.locator("#process-form button[type='submit']").click();
  await page.locator("#process-dialog").waitFor({ state: "hidden" });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find((job) => job.id === "DEMO-001").stages.finish.status === "done");
  assert.equal(await page.locator("[data-polishing-row]").count(), 1);
  assert.equal(await page.locator("#completed-nav-count").textContent(), "1");
  assert.equal(await page.locator('[data-view="completed"]').getAttribute("aria-label"), "完成品リスト 出荷待ち1件");
  await view("orders");
  await send("DEMO-004");
  await page.evaluate(() => {
    const key = "production-board-demo-v2";
    const data = JSON.parse(localStorage.getItem(key));
    const existing = data.jobs.find((job) => job.id === "DEMO-003");
    existing.polishing = data.jobs.find((job) => job.id === "DEMO-001").polishing;
    existing.stages.finish = { status: "not_started", assignee: "取り付け担当" };
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.reload();
  await page.locator("#orders-workspace .ledger-viewport").waitFor();
  assert.equal(await finishButton("DEMO-004").locator("small").textContent(), "研磨中");
  assert.equal(await finishButton("DEMO-002").locator("small").textContent(), "取り付け");
  assert.equal(await finishButton("DEMO-003").locator("small").textContent(), "取り付け");
  assert.match(await finishButton("DEMO-002").getAttribute("aria-label"), /取り付け（進行中）/);
  assert.match(await finishButton("DEMO-003").getAttribute("aria-label"), /取り付け（進行中）/);
  const workingCell = page.locator('#orders-workspace button[data-order-id="DEMO-002"][data-stage-key="heat"]');
  assert.equal(await workingCell.locator("small").textContent(), "進行中");
  const backgroundColor = (cell) => cell.evaluate(async (button) => {
    await Promise.allSettled(button.getAnimations().map((animation) => animation.finished));
    return getComputedStyle(button).backgroundColor;
  });
  let lightAttachingColor;
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    const attachingCell = finishButton("DEMO-002");
    const [attachingColor, existingColor, polishingColor, workingColor] = await Promise.all([
      attachingCell, finishButton("DEMO-003"), finishButton("DEMO-004"), workingCell,
    ].map(backgroundColor));
    assert.notEqual(workingColor, attachingColor, `${colorScheme}: 進行中と取り付けは異なる色で表示する`);
    assert.notEqual(polishingColor, attachingColor, `${colorScheme}: 研磨中と取り付けは異なる色で表示する`);
    assert.equal(existingColor, attachingColor, `${colorScheme}: 既存の取り付けにも同じ専用色を使う`);
    if (colorScheme === "light") lightAttachingColor = attachingColor;
    else assert.notEqual(attachingColor, lightAttachingColor, "ダーク表示では取り付け色も切り替える");
    await attachingCell.hover();
    assert.notEqual(await backgroundColor(attachingCell), attachingColor, `${colorScheme}: ホバーを表示する`);
    await page.mouse.move(0, 0);
  }
  const orders = page.locator('[data-view-panel="orders"]');
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(viewport);
    for (const mode of ['[data-ledger-rows="33"]', '[data-ledger-rows="23"]', '[data-ledger-zoom="progress"]']) {
      await orders.locator(mode).click();
      assert.ok(await finishButton("DEMO-003").locator("small").evaluate((label) => label.scrollWidth <= label.clientWidth), `${viewport.width}: ${mode}でも取り付けの文字が収まる`);
    }
  }
  await orders.locator('[data-ledger-rows="33"]').click();
  await page.keyboard.press("Tab");
  await finishButton("DEMO-003").focus();
  assert.ok(await finishButton("DEMO-003").evaluate((button) => button.matches(":focus-visible") && getComputedStyle(button).outlineStyle === "solid"));
  await page.keyboard.press("Enter");
  const finishControls = page.locator('#process-form [data-stage-key="finish"] .stage-control');
  assert.deepEqual(await finishControls.evaluateAll((buttons) => buttons.map((button) => button.dataset.status)), ["working", "done", "hold"]);
  const working = page.locator('#process-form [data-stage-key="finish"] [data-status="working"]');
  const hold = page.locator('#process-form [data-stage-key="finish"] [data-status="hold"]');
  assert.equal(await working.getAttribute("aria-pressed"), "true");
  await hold.click();
  const weldingNotStarted = page.locator('#process-form [data-stage-key="welding"] [data-status="not_started"]');
  await weldingNotStarted.press("Alt+ArrowUp");
  assert.equal(await weldingNotStarted.getAttribute("aria-pressed"), "true");
  assert.equal(await hold.getAttribute("aria-pressed"), "true");
  await page.locator("#process-bulk-undo").click();
  assert.equal(await weldingNotStarted.getAttribute("aria-pressed"), "false");
  await working.click();
  await page.locator('[data-action="close-process-dialog"]').first().click();
  assert.equal(await page.locator("#process-dialog").isVisible(), false, "既定値の表示は未保存の変更として扱わない");
  await page.locator('[data-view-panel="orders"] [data-action="show-polishing-order"][data-order-id="DEMO-004"]').click();
  await page.locator('[data-polishing-row="DEMO-004"] [data-action="open-polishing-history"]').click();
  await page.locator('#polishing-history-dialog [data-action="cancel-polishing-send"]').click();
  assert.equal(await page.locator("#polishing-form input[type='number']").count(), 0);
  await page.locator("#polishing-submit-button").click();
  await page.locator("#polishing-dialog").waitFor({ state: "hidden" });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find(job => job.id === "DEMO-004").polishing.sentQuantity === 0);
  assert.equal((await storedJobs()).find((job) => job.id === "DEMO-004").polishing.sentQuantity, 0);

  await view("orders");
  await orders.locator('button.ledger-product[data-order-id="DEMO-006"]').click();
  await page.getByRole("button", { name: "研磨発送を記録", exact: true }).click();
  const dispatch = page.locator("#polishing-dialog");
  const dispatchDate = dispatch.getByLabel("発送日", { exact: true });
  const dispatchQuantity = dispatch.getByLabel("発送数量（丁）", { exact: true });
  assert.equal(await dispatchDate.inputValue(), "");
  assert.equal(await dispatchDate.evaluate((field) => field === document.activeElement), true);
  assert.equal(await dispatchQuantity.getAttribute("max"), "5");
  await dispatchDate.fill("2026-09-28");
  await dispatchQuantity.fill("6");
  await dispatch.getByRole("button", { name: "研磨発送を記録", exact: true }).click();
  assert.equal(await dispatch.isVisible(), true);
  assert.equal(await dispatchQuantity.evaluate((field) => field.validity.rangeOverflow), true);
  await dispatchQuantity.fill("2");
  await dispatch.getByRole("button", { name: "研磨発送を記録", exact: true }).click();
  await page.getByRole("button", { name: "研磨管理表を開く", exact: true }).click();
  const retro = (await storedJobs()).find((job) => job.id === "DEMO-006");
  assert.equal(retro.polishing.sentQuantity, 2);
  assert.equal(retro.polishing.history[0].requestedDate, "2026-09-28");
  await page.locator('[data-polishing-select-id="DEMO-006"]').check();
  await page.locator("#polishing-return-date").fill("2026-09-29");
  await page.locator("#polishing-return-button").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find((job) => job.id === "DEMO-006").polishing.returnedQuantity === 2);
  assert.equal((await storedJobs()).find((job) => job.id === "DEMO-006").stages.finish.status, "working");
  assert.equal(await page.locator("#completed-nav-count").textContent(), "1");

  await page.setViewportSize({ width: 768, height: 1024 });
  const editRecord = page.locator('[data-polishing-row="DEMO-006"] [data-action="open-polishing-history"]');
  assert.equal(await editRecord.textContent(), "修正");
  await editRecord.press("Enter");
  const history = page.locator("#polishing-history-dialog");
  assert.equal(await history.getByRole("heading").textContent(), "研磨記録を修正");
  await history.getByRole("button", { name: /戻り日を訂正.*2丁/ }).click();
  assert.equal(await history.isVisible(), false);
  const returnDate = dispatch.getByLabel("戻り日", { exact: true });
  assert.equal(await returnDate.inputValue(), "2026-09-29");
  await returnDate.fill("2026-09-30");
  await dispatch.getByRole("button", { name: "戻り日を変更", exact: true }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find((job) => job.id === "DEMO-006").polishing.history[1].dateEdits?.at(-1)?.date === "2026-09-30");

  await view("orders");
  await orders.locator('button.ledger-product[data-order-id="DEMO-006"]').click();
  await page.locator('#ledger-detail-dialog [data-action="open-polishing-history"]').click();
  assert.match(await history.innerText(), /日付訂正済み/);
  await history.getByRole("button", { name: /発送日を訂正.*2丁/ }).click();
  assert.equal(await dispatchDate.inputValue(), "2026-09-28");
  await dispatchDate.fill("2026-09-27");
  await dispatch.getByRole("button", { name: "発送日を変更", exact: true }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find((job) => job.id === "DEMO-006").polishing.history[0].dateEdits?.at(-1)?.date === "2026-09-27");

  await view("polishing");
  await editRecord.click();
  await history.getByRole("button", { name: /直前の戻り2丁を取り消し/ }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find((job) => job.id === "DEMO-006").polishing.history.at(-1).action === "undo-return");
  await page.locator('[data-polishing-select-id="DEMO-006"]').check();
  await page.locator("#polishing-return-date").fill("2026-09-28");
  await page.locator("#polishing-return-button").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("production-board-demo-v2")).jobs.find((job) => job.id === "DEMO-006").polishing.history.at(-1).requestedDate === "2026-09-28");
  await page.reload();
  await page.locator("#orders-workspace .ledger-viewport").waitFor();
  await view("polishing");
  await page.locator("#polishing-filter").selectOption("all");
  await editRecord.click();
  const restored = (await storedJobs()).find((job) => job.id === "DEMO-006");
  assert.equal(restored.polishing.returnedQuantity, 2);
  assert.deepEqual(restored.polishing.history.map((event) => event.action), ["send", "return", "undo-return", "return"]);
  assert.match(await history.innerText(), /取消済み/);
  await page.screenshot({ path: path.join(output, "tablet-backdated-return-after-undo.png"), fullPage: true });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ result: "passed", oneClickSend: true, backdatedDispatch: true, directDateCorrection: true, backdatedReturnAfterUndo: true, shippingBadge: true, wholeJobBulkReturn: true, finishGuard: true, finalFinish: true, cancel: true, tablet: true, labelMetadataPreserved: true, screenshots: output }));
} finally {
  await browser.close();
}
