import assert from "node:assert/strict";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const base = { customer: "TMマツイ", product: "慈大式 彫骨器", productCode: "CK001", specShape: "直・上向", quantity: 4, serialNo: "SYN-CK001" };

async function materialFixture() {
  const h = await sheetsFixture(["src/materials.js", "apps-script/Materials.gs", "apps-script/ProductMaster.gs",
    "src/intake-duplicates.js", "src/intake-learning.js", "apps-script/IntakeLearning.gs"]);
  h.context.loadProductMaster_ = () => [];
  return h.context;
}

function ledger(context) {
  const snapshot = context.getMaterialInventory();
  return {
    ck001: snapshot.materials.find((material) => material.id === "CK001").stockQuantity,
    ck011: snapshot.materials.find((material) => material.id === "CK011").stockQuantity,
    history: Array.from(snapshot.history.filter((event) => event.action !== "opening"), ({ action, materialId, quantity }) => [action, materialId, quantity]),
    unresolved: Array.from(snapshot.unresolved),
    excluded: Array.from(snapshot.excludedProducts),
  };
}

for (const material of ["白銅", "アリジ", "ｱﾘｼﾞ"]) {
  test(`手入力・取込の品名に${material}を指定すると、保存・再編集後も碓井材料を引き当てない`, async () => {
    const order = { ...base, product: `${base.product} ${material}` };
    const manual = await materialFixture();
    const typed = manual.saveJob({ ...order, requestId: "direct",
      productLabelRule: { mode: "manual", keywords: [material], expectedRules: {} } });
    const imported = await materialFixture();
    const candidate = imported.withDocumentLock_(() => imported.appendIntake_({
      id: "material-candidate", sourceType: "text", sourceRef: "paste:material", originalText: order.product, parsed: order, status: "pending",
    }));
    const intake = imported.approveIntake({ intakeId: candidate.id, candidateRevision: imported.IntakeDuplicates.reviewRevision(candidate), order });
    for (const [context, saved] of [[manual, typed], [imported, intake]]) {
      assert.equal(saved.productMaster.labelKeywords[0].normalize("NFKC"), material.normalize("NFKC"));
      assert.equal(context.readJobs_()[0].product, order.product);
      context.saveJob({ ...context.readJobs_()[0], note: "再読込後に別の項目を編集", requestId: "notes-only" });
      assert.equal(context.readJobs_()[0].product, order.product);
      assert.equal(context.readJobs_()[0].materials.allocation.length, 0);
      const after = ledger(context);
      assert.equal(after.ck001, 28);
      assert.equal(after.unresolved.length, 1);
      assert.deepEqual(after.history, []);
    }
  });
}

test("材料表示だけを共有更新しても引当と対象外設定は変わらず、品名の材料更新で引当が移動する", async () => {
  const c = await materialFixture();
  const ordinary = c.saveJob({ ...base, requestId: "stock-ck001" });
  const whiteName = base.product + " 白銅";
  const white = c.saveJob({ ...base, serialNo: "SYN-WHITE", requestId: "white", product: whiteName });
  let before = ledger(c);
  assert.equal(before.ck001, 24);
  assert.equal(before.unresolved.length, 1);
  c.saveMaterialExclusion({ action: "exclude", jobId: white.id, productKey: before.unresolved[0].productKey, requestId: "exclude-outside-material" });
  before = ledger(c);
  assert.equal(before.unresolved.length, 0);
  assert.equal(before.excluded.length, 1);
  const activeOrdinary = c.readJobs_().find((job) => job.id === ordinary.id);
  const labelOnly = c.saveJob({ ...activeOrdinary, requestId: "label-only",
    productLabelRule: { mode: "manual", keywords: ["ｱﾘｼﾞ"], expectedRules: c.readSettings_().productLabelRules } });
  assert.equal(labelOnly.product, base.product);
  assert.ok(labelOnly.productMaster.labelKeywords.some((keyword) => keyword.normalize("NFKC") === "アリジ"));
  assert.deepEqual(ledger(c), before);
  const materialChanged = c.saveJob({ ...labelOnly, product: whiteName, requestId: "material-transition" });
  assert.equal(materialChanged.materials.allocation.length, 0);
  assert.equal(ledger(c).ck001, 28);
  assert.equal(ledger(c).unresolved.length, 0);
  c.saveJob({ ...materialChanged, product: base.product, productCode: "CK011", specShape: "弱弯・上向", requestId: "stock-ck011" });
  const after = ledger(c);
  assert.equal(after.ck001, 28);
  assert.equal(after.ck011, 8);
  assert.equal(after.excluded[0].id, before.excluded[0].id);
  assert.equal(after.unresolved.length, 0);
  assert.deepEqual(after.history.sort(), [["release", "CK001", 4], ["use", "CK001", 4], ["use", "CK011", 4]]);
});
