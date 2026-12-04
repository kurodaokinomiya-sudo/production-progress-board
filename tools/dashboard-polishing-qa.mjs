import assert from "node:assert/strict";
import path from "node:path";
import { runBrowserQa, selectQaView, waitForQaReady } from "./browser-runtime.mjs";

const storageKey = "production-board-demo-v2";
const jobId = "DEMO-001";

// Feed the legacy partial movements through the same local snapshot path as
// a movement recorded on another device. The current UI records full movements.
async function setPolishingFixture(page, returnedQuantity) {
  await page.evaluate(({ storageKey, jobId, returnedQuantity }) => {
    const store = JSON.parse(localStorage.getItem(storageKey));
    const job = store.jobs.find(({ id }) => id === jobId);
    const at = new Date().toISOString();
    job.polishing = {
      sentQuantity: 4,
      returnedQuantity,
      history: [{ action: "send", requestId: "qa-send", quantity: 4, at }],
    };
    if (returnedQuantity) job.polishing.history.push({ action: "return", requestId: "qa-return", quantity: returnedQuantity, at });
    job.version += 1;
    localStorage.setItem(storageKey, JSON.stringify(store));
  }, { storageKey, jobId, returnedQuantity });
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForQaReady(page);
}

await runBrowserQa("dashboard-polishing", async ({ page, output, label }) => {
  const polishingBar = page.locator("#dashboard-stages [data-stage-key='polishing']");
  const quantityToggle = page.locator("[data-action='set-stage-unit'][data-unit='quantity']");
  const countToggle = page.locator("[data-action='set-stage-unit'][data-unit='count']");

  await setPolishingFixture(page, 0);
  await selectQaView(page, "dashboard");
  await quantityToggle.click();
  assert.match(await polishingBar.innerText(), /研磨先\s*4\s*丁[\s\S]*案件全体\s*10丁/);

  await setPolishingFixture(page, 1);
  await selectQaView(page, "dashboard");
  await quantityToggle.click();
  assert.match(await polishingBar.innerText(), /研磨先\s*3\s*丁[\s\S]*案件全体\s*10丁/);
  for (const width of [1024, 768]) {
    await page.setViewportSize({ width, height: 820 });
    const fits = await polishingBar.evaluate((row) => {
      const value = row.querySelector(".stage-chart-value");
      const bounds = row.getBoundingClientRect();
      const valueBounds = value.getBoundingClientRect();
      const track = row.querySelector(".stage-track").getBoundingClientRect();
      return bounds.height >= 44 && track.width > 0 && valueBounds.right <= bounds.right &&
        value.scrollWidth <= value.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth;
    });
    assert.ok(fits, `The polishing chart fits at ${width}px`);
    await page.locator("#dashboard-stages").screenshot({ path: path.join(output, `${label}-${width}px.png`) });
  }

  await countToggle.click();
  assert.equal(await polishingBar.getAttribute("aria-label"), "研磨中 1件の案件を見る");
  await polishingBar.press("Enter");
  await page.locator("[data-view-panel='orders']").waitFor();
  assert.equal(await page.locator("#orders-stage-filter").inputValue(), "polishing");
  const displayedJobs = await page.locator("#orders-workspace tr[data-order-id]").evaluateAll((rows) => rows.map((row) => row.dataset.orderId));
  assert.deepEqual(displayedJobs, [jobId]);

  await selectQaView(page, "polishing");
  const vendorTotal = page.locator("#polishing-totals p").first();
  assert.match(await vendorTotal.innerText(), /研磨屋にある数量\s*3\s*丁\s*\/\s*1件/);
  await page.locator(`[data-polishing-select-id="${jobId}"]`).check();
  await page.locator("#polishing-return-button").click();
  await vendorTotal.getByText(/0\s*丁\s*\/\s*0件/).waitFor();
  await selectQaView(page, "dashboard");
  assert.equal(await polishingBar.getAttribute("aria-label"), "研磨中 0件の案件を見る");
  await quantityToggle.click();
  assert.match(await polishingBar.innerText(), /研磨先\s*0\s*丁[\s\S]*案件全体\s*0丁/);
}, { channel: "chrome" });
