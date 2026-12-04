import assert from "node:assert/strict";
import { runBrowserQa, selectQaView, waitForQaReady } from "./browser-runtime.mjs";

await runBrowserQa("intake-shared-draft", async ({ page, context }) => {
  const remote = await context.newPage();
  await remote.goto(page.url(), { waitUntil: "domcontentloaded" });
  await waitForQaReady(remote);

  try {
    for (const [suffix, width, height] of [["PC", 1280, 900], ["TABLET", 768, 850]]) {
      await page.setViewportSize({ width, height });
      const ids = ["A", "B", "C"].map((part) => `QA-${suffix}-${part}`);
      const [a, b, c] = ids;
      const initialJobs = await page.evaluate((candidateIds) => {
        const data = api.read();
        data.intake = candidateIds.map((id) => ({
          id, sourceType: "text", sourceRef: `paste:${id}`, status: "pending",
          updatedAt: "2026-12-02T00:00:00.000Z", originalText: `QA synthetic order: ${id}`,
          subject: id,
          parsed: { customer: "回帰検証商事", product: `ケリソンパンチ 18cm 4mm ${id}`, quantity: 2, serialNo: id, productCode: id },
        }));
        data.settings.intakeLearningRules = "[]";
        api.write(data);
        return data.jobs.length;
      }, ids);
      await page.reload({ waitUntil: "domcontentloaded" });
      await waitForQaReady(page);
      await selectQaView(page, "intake");
      const single = page.locator("#intake-dialog");
      const bulk = page.locator("#bulk-intake-dialog");
      const openSingle = (id) => page.locator(`button[data-intake-id="${id}"]`).click();
      const openBulk = () => page.getByRole("button", { name: "まとめて確認・編集" }).click();
      const closeSingle = () => single.getByRole("button", { name: "確認画面を閉じる" }).click();
      const closeBulk = () => bulk.getByRole("button", { name: "一括確認を閉じる" }).click();
      const row = (id) => bulk.locator(`[data-bulk-id="${id}"]`);
      const field = (name) => single.locator(`[name="${name}"]`);
      const bulkField = (id, name) => row(id).locator(`[data-bulk-field="${name}"]`);
      const selection = (id) => row(id).locator("[data-bulk-select]");
      const submit = bulk.locator("#bulk-intake-submit");

      await openSingle(a);
      assert.equal(await field("quantity").inputValue(), "2");
      await field("quantity").fill("7");
      await closeSingle();
      await openBulk();
      assert.equal(await bulkField(a, "quantity").inputValue(), "7");
      assert.equal(await bulkField(b, "quantity").inputValue(), "2");
      await bulkField(b, "quantity").fill("6");
      await bulkField(b, "note").fill("QA 複数行\n備考");
      await row(b).locator("label.bulk-check").click();
      assert.equal(await selection(b).isChecked(), false);
      await closeBulk();

      await openSingle(b);
      assert.equal(await field("quantity").inputValue(), "6");
      assert.equal(await field("note").inputValue(), "QA 複数行\n備考");
      await field("dueDate").fill("2026-12-20");
      await page.keyboard.press("Escape");
      await single.waitFor({ state: "hidden" });
      await openBulk();
      assert.equal(await selection(b).isChecked(), false);
      assert.equal(await bulkField(b, "quantity").inputValue(), "6");
      assert.equal(await bulkField(b, "dueDate").inputValue(), "2026-12-20");
      assert.equal(await bulkField(a, "quantity").inputValue(), "7");

      // Change the source without changing updatedAt, as in a direct sheet correction.
      assert.equal(await bulkField(c, "quantity").inputValue(), "2");
      await bulkField(c, "productCode").fill("QA-STALE-PRODUCT-CORRECTION");
      await remote.evaluate((id) => {
        const data = api.read();
        data.intake.find((item) => item.id === id).parsed.quantity = 9;
        api.write(data);
      }, c);
      assert.equal(await bulkField(c, "quantity").inputValue(), "2");
      await submit.click();
      const reload = row(c).getByRole("button", { name: /最新の内容を確認/ });
      await reload.waitFor();
      await page.waitForFunction(() => document.activeElement?.dataset.action === "review-latest-intake");
      assert.match(await row(c).locator(".bulk-row-error").textContent(), /この品目が更新/);
      assert.equal(await row(a).locator(".bulk-row-error").textContent(), "");
      assert.equal(await submit.isDisabled(), true);
      assert.equal(await bulkField(c, "quantity").isDisabled(), true);
      const reloadBox = await reload.boundingBox();
      assert.ok(reloadBox.height >= 44 && reloadBox.y >= 0 && reloadBox.y + reloadBox.height <= height);
      assert.deepEqual(await page.evaluate(() => {
        const data = api.read();
        return { jobs: data.jobs.length, learning: JSON.parse(data.settings.intakeLearningRules).length };
      }), { jobs: initialJobs, learning: 0 });

      await page.keyboard.press("Enter");
      await page.waitForFunction((id) => [...document.querySelectorAll("[data-bulk-id]")]
        .find((item) => item.dataset.bulkId === id)?.querySelector("[data-bulk-field='quantity']").value === "9", c);
      assert.equal(await bulkField(c, "productCode").inputValue(), c);
      assert.equal(await bulkField(a, "quantity").inputValue(), "7");
      assert.equal(await bulkField(b, "note").inputValue(), "QA 複数行\n備考");
      assert.equal(await selection(b).isChecked(), false);
      assert.deepEqual(await bulk.evaluate((dialog) => {
        const body = dialog.querySelector(".dialog-body");
        return { dialog: dialog.clientWidth, body: body.clientWidth, scroll: body.scrollWidth };
      }), { dialog: width, body: width, scroll: width });

      await submit.click();
      await row(c).waitFor({ state: "detached" });
      const saved = await page.evaluate((candidateIds) => {
        const data = api.read();
        return {
          orders: candidateIds.map((id) => {
            const order = data.jobs.find((job) => job.sourceType === "intake" && job.sourceRef === id);
            return order ? [order.quantity, order.productCode] : null;
          }),
          statuses: candidateIds.map((id) => data.intake.find((item) => item.id === id).status),
        };
      }, ids);
      assert.deepEqual(saved, { orders: [[7, a], null, [9, c]], statuses: ["approved", "pending", "approved"] });
      assert.equal(await bulkField(b, "quantity").inputValue(), "6");
      assert.equal(await selection(b).isChecked(), false);
      await closeBulk();
    }
  } finally {
    await remote.close();
  }
}, { channel: process.env.PROGRESS_BOARD_QA_CHANNEL || undefined });
