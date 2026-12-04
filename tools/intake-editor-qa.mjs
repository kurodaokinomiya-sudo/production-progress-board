import assert from "node:assert/strict";
import { runBrowserQa } from "./browser-runtime.mjs";

const orderText = "得意先: 田中\n品名: ケリソン18cm\n数量: 10\n連番: EDITOR-QA";

async function checkEditor(page, dialog, input, value) {
  await input.fill(value);
  await input.scrollIntoViewIfNeeded();
  const box = await input.boundingBox();
  const selectionY = box.y + Math.min(16, box.height / 2);
  await page.mouse.move(box.x + Math.min(70, box.width / 2), selectionY);
  await page.mouse.down();
  await page.mouse.move(1, selectionY, { steps: 12 });
  await page.mouse.up();
  assert.ok(await dialog.isVisible(), "Releasing a drag at the screen edge closed the editor");
  assert.equal(await input.inputValue(), value);
  await dialog.dispatchEvent("click");
  assert.ok(await dialog.isVisible(), "A click on the dialog itself closed the editor");

  for (const viewport of [{ width: 1280, height: 900 }, { width: 768, height: 850 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(viewport);
    const { x, y, width, height } = await dialog.boundingBox();
    assert.deepEqual({ x, y, width, height }, { x: 0, y: 0, ...viewport });
    const body = await dialog.locator(".dialog-body").evaluate((element) => ({
      width: element.clientWidth,
      height: element.clientHeight,
      scrollWidth: element.scrollWidth,
    }));
    assert.ok(body.height > 0 && body.scrollWidth <= body.width + 1, `${await dialog.getAttribute("id")} at ${width}px: ${JSON.stringify(body)}`);
    await page.mouse.click(1, 1);
    assert.ok(await dialog.isVisible(), "Clicking the edge closed the editor");
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

await runBrowserQa("intake-editor", async ({ page }) => {
  await page.locator("[data-action='open-import']").first().click();
  await page.locator("#import-text-tab").click();
  await page.locator("#text-import-engine").selectOption("legacy");
  const importDialog = page.locator("#import-dialog");
  await checkEditor(page, importDialog, page.locator("#text-import-body"), orderText);
  await importDialog.getByRole("button", { name: "本文を読み取る", exact: true }).click();
  await importDialog.waitFor({ state: "hidden" });

  const singleEntry = page.getByRole("button", { name: "内容を確認する" }).first();
  await singleEntry.click();
  const singleDialog = page.locator("#intake-dialog");
  await checkEditor(page, singleDialog, singleDialog.locator("[name='product']"), "修正したケリソン18cm");
  await singleDialog.getByRole("button", { name: "確認画面を閉じる" }).click();
  await singleDialog.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.matches("[data-intake-id]"));

  const bulkEntry = page.getByRole("button", { name: "まとめて確認・編集" });
  await bulkEntry.click();
  const bulkDialog = page.locator("#bulk-intake-dialog");
  const bulkNote = bulkDialog.locator("[data-bulk-field='note']").first();
  await checkEditor(page, bulkDialog, bulkNote, "編集中の備考");
  await page.keyboard.press("Escape");
  await bulkDialog.waitFor({ state: "hidden" });
  await bulkEntry.click();
  assert.equal(await bulkNote.inputValue(), "編集中の備考");
});
