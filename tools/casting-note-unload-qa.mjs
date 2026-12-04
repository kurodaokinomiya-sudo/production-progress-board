import assert from "node:assert/strict";
import { runBrowserQa, selectQaView, waitForQaReady } from "./browser-runtime.mjs";

async function requestReload(page) {
  await page.evaluate(() => { setTimeout(() => location.reload(), 0); });
}

async function expectUnloadWarning(page) {
  const pending = page.waitForEvent("dialog");
  await requestReload(page);
  const prompt = await pending;
  assert.equal(prompt.type(), "beforeunload");
  await prompt.dismiss();
}

async function reloadWithoutWarning(page) {
  const prompts = [];
  const acceptUnexpected = async (prompt) => {
    prompts.push(prompt.type());
    await prompt.accept();
  };
  page.on("dialog", acceptUnexpected);
  try {
    const loaded = page.waitForEvent("load");
    await requestReload(page);
    await loaded;
    assert.deepEqual(prompts, []);
    await waitForQaReady(page);
    await selectQaView(page, "castingStock");
  } finally {
    page.off("dialog", acceptUnexpected);
  }
}

const input = (row) => row.locator("[data-casting-note-input]");
const action = (row, name) => row.locator(`[data-casting-action="${name}"]`);
async function saveNote(row, value) {
  await action(row, "saveNote").click();
  await row.locator('[data-casting-action="editNote"]:not([aria-disabled="true"])').getByText(value, { exact: true }).waitFor();
}

await runBrowserQa("casting-note-unload", async ({ page }) => {
  await selectQaView(page, "castingStock");
  await page.locator("[data-casting-action='start']").click();
  await page.locator("#casting-submit").click();

  const rows = page.locator("#casting-stock-rows tr[data-casting-part]").filter({
    has: page.locator("[data-casting-action='editNote']"),
  });
  const firstId = await rows.first().getAttribute("data-casting-part");
  const secondId = await rows.nth(1).getAttribute("data-casting-part");
  const first = page.locator(`#casting-stock-rows [data-casting-part="${firstId}"]`);
  const second = page.locator(`#casting-stock-rows [data-casting-part="${secondId}"]`);

  await action(first, "editNote").click();
  await reloadWithoutWarning(page);

  await action(first, "editNote").click();
  await input(first).fill("保存した備考");
  await saveNote(first, "保存した備考");
  await reloadWithoutWarning(page);
  await action(first, "editNote").click();
  assert.equal(await input(first).inputValue(), "保存した備考");

  await input(first).fill("未保存の備考");
  await expectUnloadWarning(page);
  assert.equal(await input(first).inputValue(), "未保存の備考");
  await input(first).fill("保存した備考");
  await reloadWithoutWarning(page);

  await action(first, "editNote").click();
  await input(first).fill("取り消す備考");
  await action(first, "cancelNote").click();
  await reloadWithoutWarning(page);

  await action(first, "editNote").click();
  await input(first).fill("1行目だけ保存");
  await action(second, "editNote").click();
  await input(second).fill("2行目は未保存");
  await saveNote(first, "1行目だけ保存");
  await expectUnloadWarning(page);
  assert.equal(await input(second).inputValue(), "2行目は未保存");
  await action(second, "cancelNote").click();
  await reloadWithoutWarning(page);
  assert.equal(await action(first, "editNote").innerText(), "1行目だけ保存");
}, { channel: "chrome" });
