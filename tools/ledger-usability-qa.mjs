import assert from "node:assert/strict";
import { runBrowserQa, selectQaView } from "./browser-runtime.mjs";

async function centerJob(surface) {
  return surface.evaluate(viewport => {
    const y = viewport.getBoundingClientRect().top + viewport.clientHeight / 2;
    return Array.from(viewport.querySelectorAll("tbody tr[data-order-id]")).find(row => {
      const rect = row.getBoundingClientRect();
      return rect.top <= y && rect.bottom > y;
    })?.dataset.orderId;
  });
}

await runBrowserQa("ledger-usability", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => state.jobHistoryReady && !snapshotPromise);
  const orders = page.locator('[data-view-panel="orders"]');
  const search = orders.locator("#orders-search");
  const details = orders.locator(".ledger-filters");
  const surface = orders.locator(".ledger-viewport");
  const preset = value => orders.locator(value === 160 ? '[data-ledger-zoom="progress"]' : `[data-ledger-rows="${value}"]`);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.getByRole("button", { name: "次のタブを表示" }).click();
  await page.waitForFunction(() => {
    const nav = document.getElementById("main-navigation");
    return nav.querySelector('[data-view="settings"]').getBoundingClientRect().right <= nav.getBoundingClientRect().right + 1;
  });

  for (const view of ["materials", "finishedStock"]) {
    await selectQaView(page, view);
    const table = page.locator(`[data-view-panel="${view}"] :is(.material-stock-table,.finished-stock-overview-table)`);
    await table.locator("tbody th").first().waitFor();
    await table.evaluate(el => { el.parentElement.scrollLeft = el.scrollWidth; });
    await table.scrollIntoViewIfNeeded();
    const fixed = await table.evaluate(el => {
      const head = el.querySelector("thead th");
      const row = el.querySelector("tbody th");
      const edge = el.parentElement.getBoundingClientRect().left;
      return [head, row].every(cell => Math.abs(cell.getBoundingClientRect().left - edge) < 2)
        && Number(getComputedStyle(head).zIndex) > Number(getComputedStyle(head.nextElementSibling).zIndex);
    });
    assert.ok(fixed, view + " keeps its identification column and header");
  }
  await selectQaView(page, "orders");
  await page.setViewportSize({ width: 1024, height: 768 });
  await orders.locator('[data-action="open-process"][data-stage-key="welding"]').first().click();
  const editor = page.locator("#process-stage-editor");
  assert.equal(await editor.locator(".stage-edit-row").count(), 5);
  assert.ok(await editor.evaluate(el => {
    const region = el.closest(".dialog-body").getBoundingClientRect();
    return [...el.querySelectorAll("button")].every(button => {
      const rect = button.getBoundingClientRect();
      return rect.width >= 44 && rect.height >= 44 && rect.top >= region.top && rect.bottom <= region.bottom;
    });
  }));
  await page.keyboard.press("Escape");
  await page.locator("#process-dialog").waitFor({ state: "hidden" });

  await page.evaluate(async () => {
    const data = api.read();
    data.jobs = Array.from({ length: 100 }, (_, i) => ({
      ...data.jobs[0], id: "sample-" + i, serialNo: "QA-" + (101 + i), dueDate: todayIso(),
    }));
    api.write(data);
    await refreshData();
  });
  await surface.evaluate(el => { el.scrollTop = el.scrollHeight * 0.45; });
  const anchor = await centerJob(surface);
  assert.ok(anchor);
  for (const value of [23, 160, 33]) {
    await preset(value).click();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    assert.equal(await centerJob(surface), anchor, "center job at " + value);
    assert.ok(await search.isVisible());
  }

  await details.locator("summary").click();
  await search.fill("QA-165");
  await search.dispatchEvent("keydown", { key: "Enter", isComposing: true, bubbles: true });
  assert.ok(await details.evaluate(el => el.open));
  await search.press("Enter");
  await page.waitForFunction(() => document.querySelectorAll("#orders-workspace tbody tr[data-order-id]").length === 1);
  assert.ok(!await details.evaluate(el => el.open));
  assert.equal(await surface.locator("td.cell-serial").textContent(), "QA-165");
  await preset(23).click();
  const due = surface.locator("td.cell-due");
  assert.match(await due.textContent(), /本日/);
  assert.ok(await due.evaluate(cell => cell.scrollWidth <= cell.clientWidth + 1));
  await orders.locator('#orders-filter-summary [data-action="clear-orders-filter"]').click();
  assert.equal(await search.inputValue(), "");
  assert.equal(await surface.locator("tbody tr[data-order-id]").count(), 100);
});
