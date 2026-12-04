import assert from "node:assert/strict";
import { runBrowserQa, selectQaView, waitForQaReady } from "./browser-runtime.mjs";

const storageKey = "production-board-demo-v2";
const productA = "ケリソンパンチ 20cm 上向 3mm";
const productB = "鋭匙鉗子 21cm 直 4mm";

await runBrowserQa("intake-draft", async ({ page, context }) => {
  const initialJobs = await page.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key));
    const at = new Date().toISOString();
    const pending = (name, parsed) => ({
      id: `DRAFT-QA-${name}`, sourceType: "text", sourceRef: `draft-qa-${name}`, subject: `Draft QA ${name}`,
      receivedAt: at, createdAt: at, updatedAt: at, originalText: `QA ${name}`, confidence: 1,
      status: "pending", parserVersion: data.localIntakeParserVersion,
      parsed: { customer: "田中", serialNo: `DRAFT-${name}`, ...parsed },
    });
    data.intake = [
      pending("A", { product: "ケリソンパンチ 18cm 上向 3mm", quantity: 1, category: "ケリソンパンチ", specLength: "18cm" }),
      pending("B", { product: "鋭匙鉗子 21cm 直 4mm", quantity: 2, category: "鋭匙鉗子" }),
    ];
    localStorage.setItem(key, JSON.stringify(data));
    return data.jobs.length;
  }, storageKey);
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForQaReady(page);
  await selectQaView(page, "intake");

  const openCandidate = async id => page.locator(`button[data-intake-id="${id}"]`).click();
  const dialog = page.locator("#intake-dialog");
  const field = name => dialog.locator(`#intake-form [name="${name}"]`);
  const verifyA = async () => {
    assert.equal(await field("customer").inputValue(), "田中");
    assert.equal(await field("product").inputValue(), productA);
    assert.equal(await field("quantity").inputValue(), "7");
    assert.equal(await field("note").inputValue(), "備考 QA-A");
    assert.equal(await field("specLength").inputValue(), "20cm");
    assert.equal(await field("learnProduct").isChecked(), true);
    assert.equal(await field("learnNote").isChecked(), true);
  };
  const verifyB = async ({ customer, product, quantity, note }) => {
    assert.equal(await field("customer").inputValue(), customer);
    assert.equal(await field("product").inputValue(), product);
    assert.equal(await field("quantity").inputValue(), quantity);
    assert.equal(await field("note").inputValue(), note);
  };

  await openCandidate("DRAFT-QA-A");
  await field("quantity").fill("7");
  await field("note").fill("備考 QA-A");
  await field("learnNote").check();
  await field("product").fill(productA);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });

  await openCandidate("DRAFT-QA-B");
  await verifyB({ customer: "田中", product: productB, quantity: "2", note: "" });
  await field("customer").fill("田中 QA-B");
  await field("product").fill("鋭匙鉗子 QA-B 21cm");
  await field("quantity").fill("9");
  await field("note").fill("備考 QA-B");
  await dialog.getByRole("button", { name: "確認画面を閉じる" }).click();
  await dialog.waitFor({ state: "hidden" });
  await openCandidate("DRAFT-QA-B");
  await verifyB({ customer: "田中 QA-B", product: "鋭匙鉗子 QA-B 21cm", quantity: "9", note: "備考 QA-B" });
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await openCandidate("DRAFT-QA-A");
  await verifyA();
  await dialog.getByRole("button", { name: "確認画面を閉じる" }).click();

  let stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  assert.equal(stored.jobs.length, initialJobs, "Closing review must not create a job");
  assert.equal(stored.settings.intakeLearningRules || "[]", "[]", "Closing review must not learn product data");

  const remote = await context.newPage();
  await remote.goto(page.url(), { waitUntil: "domcontentloaded" });
  await waitForQaReady(remote);
  await remote.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key));
    const item = data.intake.find(candidate => candidate.id === "DRAFT-QA-B");
    item.updatedAt = new Date(Date.now() + 1000).toISOString();
    item.parsed = { ...item.parsed, product: "鋭匙鉗子 REMOTE-B 21cm", quantity: "4", serialNo: "DRAFT-B-REMOTE" };
    api.write(data);
  }, storageKey);
  await page.waitForFunction(() => document.querySelector("#intake-list")?.textContent.includes("鋭匙鉗子 REMOTE-B 21cm"));

  await openCandidate("DRAFT-QA-B");
  assert.equal(await field("product").inputValue(), "鋭匙鉗子 REMOTE-B 21cm", "Remote B revision must replace stale draft");
  assert.equal(await field("quantity").inputValue(), "4");
  await dialog.getByRole("button", { name: "確認画面を閉じる" }).click();
  await dialog.waitFor({ state: "hidden" });

  await openCandidate("DRAFT-QA-A");
  await verifyA();
  await dialog.locator("button[type='submit']").click();
  await dialog.waitFor({ state: "hidden" });
  stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  assert.equal(stored.jobs.length, initialJobs + 1, "Explicit confirm creates exactly one job");
  const saved = stored.jobs.find(job => job.serialNo === "DRAFT-A");
  assert.equal(saved.customer, "田中");
  assert.equal(saved.product, productA);
  assert.equal(saved.quantity, 7);
  assert.equal(saved.note, "備考 QA-A");
  assert.equal(saved.specLength, "20cm");
  assert.equal(stored.intake.find(item => item.id === "DRAFT-QA-A").status, "approved");
  assert.ok(JSON.parse(stored.settings.intakeLearningRules || "[]").some(rule => rule.intakeId === "DRAFT-QA-A"));
  await remote.close();
}, { channel: "chrome" });
