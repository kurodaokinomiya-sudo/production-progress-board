import assert from "node:assert/strict";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const files = ["src/intake-duplicates.js", "src/intake-learning.js", "src/materials.js", "apps-script/Materials.gs", "apps-script/IntakeLearning.gs"];
const materialOrder = (serialNo, fields = {}) => ({
  customer: "合成得意先", product: "慈大式 彫骨器", productCode: "CK001", specShape: "直・上向",
  category: "鋭匙鉗子", specLength: "", bladeWidth: "", quantity: 2, dueDate: "2026-12-09", note: "", serialNo, ...fields,
});
const learningOrder = (serialNo, fields = {}) => ({
  customer: "合成得意先", product: "左向ケリソンパンチ", productCode: "K-03-L", specShape: "左向",
  category: "ケリソンパンチ", specLength: "", bladeWidth: "", quantity: 2, dueDate: "2026-12-09", note: "", serialNo, ...fields,
});

function addCandidate(c, id, parsed, options = {}) {
  if (options.applyRules) parsed = c.IntakeLearning.apply({ parsed, rules: c.readIntakeLearningRules_() }).parsed;
  return c.withDocumentLock_(() => c.appendIntake_({ id, sourceType: "text", sourceRef: "paste:" + id,
    originalText: "合成注文 " + id, parsed, status: "pending" }));
}

function approveRequest(c, candidate, fields = {}, choices = {}) {
  return { intakeId: candidate.id, candidateRevision: c.IntakeDuplicates.reviewRevision(candidate), order: { ...candidate.parsed, ...fields }, ...choices };
}

function audit(c, action, entityId) {
  return c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS).filter(row => row.action === action && (!entityId || row.entityId === entityId));
}

function failOnce(h, timing, match) {
  h.state[timing] = (entry) => {
    if (!match(entry)) return;
    h.state[timing] = null;
    throw new Error("synthetic interruption");
  };
}

function assertMaterial(c, quantity) {
  const snapshot = c.getMaterialInventory();
  assert.equal(snapshot.materials.find(material => material.id === "CK001").stockQuantity, 28 - quantity);
  const use = snapshot.history.filter(entry => entry.action === "use");
  assert.equal(use.length, quantity ? 1 : 0);
  assert.equal(use[0]?.quantity ?? 0, quantity);
}

test("single and bulk approval of the same intake serialize on the current record and report a conflicting quantity", async () => {
  const { context: c, state } = await sheetsFixture(files);
  const candidate = addCandidate(c, "cross-device", materialOrder("QA-CONCURRENT"));
  const first = approveRequest(c, candidate, { quantity: 2 });
  const second = approveRequest(c, candidate, { quantity: 9 });
  const originalLock = c.LockService.getScriptLock;
  let saved;
  c.LockService.getScriptLock = () => {
    const lock = originalLock();
    return { ...lock, waitLock(...args) {
      c.LockService.getScriptLock = originalLock;
      saved = c.approveIntake(first);
      lock.waitLock(...args);
    } };
  };

  const rejected = c.approveIntakes({ items: [second] });
  assert.equal(rejected.items.length, 0);
  assert.equal(rejected.errors[0].code, "INTAKE_APPROVAL_CONFLICT");
  assert.equal(saved.quantity, 2);
  assert.equal(c.readJobs_().length, 1);
  assert.equal(c.approveIntakes({ items: [first] }).items[0].job.id, saved.id);
  assert.equal(c.approveIntake(first).id, saved.id);
  assert.equal(audit(c, "intake.approve", candidate.id).length, 1);
  assertMaterial(c, 2);
  assert.equal(state.locked, false);
});

test("an intake can be reviewed with corrected input after a failure before the job write", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const candidate = addCandidate(c, "before-job", materialOrder("QA-PRE-WRITE"));
  const first = approveRequest(c, candidate, { quantity: 2, note: "旧入力" }, { learnProduct: true, learnNote: true });
  failOnce(h, "beforeWrite", entry => entry.name === c.APP.SHEETS.JOBS);
  assert.throws(() => c.approveIntake(first), /synthetic interruption/);
  assert.equal(c.readJobs_().length, 0);
  assert.equal(c.readIntake_()[0].status, "pending");
  assert.equal(c.getIntakeLearningRules().rules.length, 0);
  assertMaterial(c, 0);

  const corrected = approveRequest(c, candidate, { quantity: 3, note: "訂正後の入力" });
  const saved = c.approveIntake(corrected);
  assert.equal(saved.quantity, 3);
  assert.equal(saved.note, "訂正後の入力");
  assert.equal(c.approveIntake(first).code, "INTAKE_APPROVAL_CONFLICT");
  assert.equal(c.readJobs_().length, 1);
  assert.equal(c.getIntakeLearningRules().rules.length, 0);
  assertMaterial(c, 3);
});

test("a legacy linked job reuses its original order and does not learn from later choices", async () => {
  const { context: c } = await sheetsFixture(files);
  const candidate = addCandidate(c, "legacy-linked", materialOrder("QA-LEGACY"));
  const original = c.withDocumentLock_(() => c.saveJobUnlocked_({
    ...candidate.parsed, note: "旧案件だけの備考", sourceType: candidate.sourceType, sourceRef: candidate.sourceRef,
  }));
  const current = approveRequest(c, candidate, { note: original.note }, { learnProduct: true, learnNote: true });
  const rejected = c.approveIntake({ ...current, order: { ...current.order, quantity: 9 } });
  assert.equal(rejected.code, "INTAKE_APPROVAL_CONFLICT");
  assert.equal(c.approveIntake(current).id, original.id);
  assert.equal(c.approveIntake(current).id, original.id);
  assert.equal(c.readJobs_().length, 1);
  assert.equal(c.getIntakeLearningRules().rules.length, 0);
  assert.equal(audit(c, "job.create", original.id).length, 1);
  assert.equal(audit(c, "intake.approve", candidate.id).length, 1);
  assertMaterial(c, 2);
});

test("approval checks editor access again under lock before reading or mutating intake data", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const candidate = addCandidate(c, "permission-change", materialOrder("QA-AUTH"));
  const access = c.requireEditorAccess_;
  c.requireEditorAccess_ = () => {
    if (h.state.locked) throw Error("EDITOR_REQUIRED: 編集権限が必要です。");
    return access();
  };
  const writes = h.state.writes;
  const reads = [];
  h.state.beforeRead = (entry) => reads.push(entry);
  assert.throws(() => c.approveIntake(approveRequest(c, candidate, {}, { learnProduct: true })), /EDITOR_REQUIRED/);
  assert.equal(h.state.locked, false);
  assert.equal(h.state.writes, writes);
  assert.deepEqual(reads, []);
});

test("loss immediately after the job commit cannot authorize another device's learning choices or share private notes", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const candidate = addCandidate(c, "after-job", materialOrder("QA-POST-WRITE"));
  const first = approveRequest(c, candidate, { quantity: 2, note: "この案件専用の備考" }, { learnProduct: true, learnNote: false });
  failOnce(h, "afterWrite", entry => entry.name === c.APP.SHEETS.JOBS);
  assert.throws(() => c.approveIntake(first), /synthetic interruption/);
  assert.equal(c.readJobs_().length, 1);
  assert.equal(c.readIntake_()[0].status, "pending");
  assert.equal(audit(c, "job.create").length, 0);
  const writes = h.state.writes;
  for (const other of [
    { ...first, order: { ...first.order, quantity: 9, note: "別端末の備考" }, learnNote: true },
    { ...first, order: { ...first.order, specLength: "20cm" } },
    { ...first, learnProduct: false },
    { ...first, learnNote: true },
  ]) assert.equal(c.approveIntake(other).code, "INTAKE_APPROVAL_CONFLICT");
  assert.equal(h.state.writes, writes);

  const saved = c.approveIntake(first);
  assert.equal(saved.quantity, 2);
  assert.equal(saved.note, first.order.note);
  assert.equal(c.getIntakeLearningRules().rules[0].note, undefined);
  assert.equal(c.readIntake_()[0].status, "approved");
  assert.equal(audit(c, "job.create").length, 1);
  assert.equal(audit(c, "intake.approve", candidate.id).length, 1);
  assertMaterial(c, 2);
});

test("a refreshed queue can recover the original six-piece approval inside a batch", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const candidate = addCandidate(c, "recover-six", materialOrder("QA-RECOVER-SIX", { quantity: 4 }));
  const other = addCandidate(c, "other-pending", learningOrder("QA-OTHER-APPROVAL"));
  const first = approveRequest(c, candidate, { quantity: 6, specLength: "18cm", note: "製品共通の検品指定" },
    { learnProduct: true, learnNote: true, editedFields: ["specLength"] });
  failOnce(h, "afterWrite", entry => entry.name === c.APP.SHEETS.JOBS);
  assert.throws(() => c.approveIntake(first), /synthetic interruption/);
  assertMaterial(c, 6);
  const refreshed = c.readIntake_({ pendingOnly: true, includeApprovalRecovery: true }).find(item => item.id === candidate.id);
  assert.equal(refreshed.parsed.quantity, 4);
  assert.equal(refreshed.parsed._approval, undefined);
  assert.equal(refreshed.approvalRecovery.order.quantity, 6);
  assert.equal(refreshed.approvalRecovery.order.specLength, "18cm");
  assert.equal(refreshed.approvalRecovery.learnNote, true);

  const resume = { intakeId: candidate.id, resumeApproval: true };
  assert.equal(c.approveIntake({ ...resume, order: { quantity: 11 } }).code, "INTAKE_APPROVAL_CONFLICT");
  assert.equal(c.approveIntake({ intakeId: other.id, resumeApproval: true }).code, "INTAKE_APPROVAL_CONFLICT");
  assert.equal(c.rejectIntakes({ intakeIds: [candidate.id] }).errors.length, 1);
  const editor = c.requireEditorAccess_;
  c.requireEditorAccess_ = () => { throw Error("EDITOR_REQUIRED: 編集権限が必要です。"); };
  assert.throws(() => c.approveIntake(resume), /EDITOR_REQUIRED/);
  c.requireEditorAccess_ = () => ({ ...editor(), email: "later-editor@example.com" });
  const result = c.approveIntakes({ items: [resume, approveRequest(c, other)] });
  assert.deepEqual([...result.errors], []);
  assert.equal(result.items[0].job.quantity, 6);
  assert.equal(result.items[1].job.quantity, 2);
  const [rule] = c.getIntakeLearningRules().rules;
  assert.equal(rule.target.specLength, "18cm");
  assert.equal(rule.note, first.order.note);
  assert.equal(c.approveIntake(resume).id, result.items[0].job.id);
  for (const [action, target] of [["job.create", result.items[0].job.id], ["intake.approve", candidate.id], ["intake.learning.update", rule.key]]) {
    const records = audit(c, action, target);
    assert.equal(records.length, 1);
    assert.equal(records[0].actor, "synthetic@example.com");
  }
  assertMaterial(c, 6);
  assert.equal(c.readIntake_({ pendingOnly: true, includeApprovalRecovery: true }).length, 0);
});

for (const timing of ["beforeWrite", "afterWrite"]) {
  test(`approval repairs an interrupted learning row (${timing}) exactly once`, async () => {
    const h = await sheetsFixture(files), c = h.context;
    const candidate = addCandidate(c, "learning-row", learningOrder("QA-LEARNING"));
    const request = approveRequest(c, candidate, { specLength: "18cm", note: "共有する検品指定" }, { learnProduct: true, learnNote: true });
    failOnce(h, timing, entry => entry.name === c.APP.SHEETS.LEARNING && entry.row > 1);
    assert.throws(() => c.approveIntake(request), /synthetic interruption/);
    assert.equal(c.readIntake_()[0].status, "pending");
    assert.equal(c.readJobs_().length, 1);
    assert.equal(c.getIntakeLearningRules().rules.length, Number(timing === "afterWrite"));
    assert.equal(c.approveIntake({ ...request, learnNote: false }).code, "INTAKE_APPROVAL_CONFLICT");
    const saved = c.approveIntake(request);
    const [rule] = c.getIntakeLearningRules().rules;
    assert.equal(rule.target.specLength, "18cm");
    assert.equal(rule.note, request.order.note);
    assert.equal(audit(c, "intake.learning.update", rule.key).length, 1);
    assert.equal(audit(c, "intake.approve", candidate.id).length, 1);
    const writes = h.state.writes;
    assert.equal(c.approveIntake(request).id, saved.id);
    assert.equal(h.state.writes, writes);
  });

  test(`approval keeps recovery visible until its audit is complete (${timing})`, async () => {
    const h = await sheetsFixture(files), c = h.context;
    const candidate = addCandidate(c, "approved-no-response", materialOrder("QA-AUDIT"));
    const request = approveRequest(c, candidate);
    failOnce(h, timing, entry => entry.name === c.APP.SHEETS.LOG && entry.rows[0][1] === "intake.approve");
    assert.throws(() => c.approveIntake(request), /synthetic interruption/);
    assert.equal(c.readIntake_()[0].status, "pending");
    assert.equal(c.readIntake_({ pendingOnly: true, includeApprovalRecovery: true })[0].approvalRecovery.order.quantity, 2);
    assert.equal(audit(c, "intake.approve", candidate.id).length, Number(timing === "afterWrite"));
    assert.equal(c.approveIntake({ ...request, order: { ...request.order, quantity: 9 } }).code, "INTAKE_APPROVAL_CONFLICT");
    const saved = c.approveIntake(request);
    assert.equal(audit(c, "intake.approve", candidate.id).length, 1);
    assert.equal(JSON.parse(audit(c, "intake.approve", candidate.id)[0].detailJson).jobId, saved.id);
    assert.equal(c.readJobs_().length, 1);
    assertMaterial(c, 2);
    const writes = h.state.writes;
    const searches = [];
    h.state.beforeSearch = (entry) => searches.push(entry);
    assert.equal(c.approveIntake(request).id, saved.id);
    assert.equal(h.state.writes, writes);
    assert.deepEqual(searches, []);
  });
}

test("an old supplemented candidate only learns its explicit new edit after its previous rule was forgotten", async () => {
  const { context: c } = await sheetsFixture(files);
  const original = addCandidate(c, "learn-length", learningOrder("QA-OLD-SPEC"));
  c.approveIntake(approveRequest(c, original, { specLength: "18cm" }, { learnProduct: true }));
  const [oldRule] = c.getIntakeLearningRules().rules;
  const edited = addCandidate(c, "old-edited-width", learningOrder("QA-OLD-EDIT"), { applyRules: true });
  const untouched = addCandidate(c, "old-without-edit", learningOrder("QA-OLD-NO-EDIT"), { applyRules: true });
  assert.equal(edited.parsed.specLength, "18cm");
  c.forgetIntakeLearningRule({ key: oldRule.key, intakeId: oldRule.intakeId });
  assert.equal(c.getIntakeLearningRules().rules.length, 0);
  assert.equal(c.approveIntake(approveRequest(c, untouched, {}, { learnProduct: true, editedFields: [] })).specLength, "18cm");
  assert.equal(c.getIntakeLearningRules().rules.length, 0);
  const saved = c.approveIntake(approveRequest(c, edited, { bladeWidth: "3mm" }, { learnProduct: true, editedFields: ["bladeWidth"] }));
  assert.equal(saved.specLength, "18cm");
  assert.equal(saved.bladeWidth, "3mm");
  const [newRule] = c.getIntakeLearningRules().rules;
  assert.deepEqual([...newRule.fields], ["bladeWidth"]);
  const next = addCandidate(c, "after-rollback", learningOrder("QA-NEXT"), { applyRules: true });
  assert.equal(next.parsed.specLength, "");
  assert.equal(next.parsed.bladeWidth, "3mm");
  c.approveIntake(approveRequest(c, next, { specLength: "18cm" }, { learnProduct: true, editedFields: ["specLength"] }));
  const repeated = addCandidate(c, "relearned-length", learningOrder("QA-RELEARNED"), { applyRules: true });
  assert.equal(repeated.parsed.specLength, "18cm");
  assert.equal(repeated.parsed.bladeWidth, "3mm");
});

test("a delayed approval cannot restore a learning update another terminal has since forgotten", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const candidate = addCandidate(c, "learning-cas", learningOrder("QA-CAS"));
  const request = approveRequest(c, candidate, { specLength: "18cm" }, { learnProduct: true });
  failOnce(h, "afterWrite", entry => entry.name === c.APP.SHEETS.LEARNING && entry.row > 1);
  assert.throws(() => c.approveIntake(request), /synthetic interruption/);
  const [rule] = c.getIntakeLearningRules().rules;
  c.forgetIntakeLearningRule({ key: rule.key, intakeId: rule.intakeId });
  assert.equal(c.getIntakeLearningRules().rules.length, 0);
  const saved = c.approveIntake(request);
  assert.match(saved.importLearningNotice, /別の確認で更新/);
  assert.equal(c.getIntakeLearningRules().rules.length, 0);
  assert.equal(c.readJobs_().length, 1);
  assert.equal(audit(c, "intake.approve", candidate.id).length, 1);
});

test("a batch reads the jobs, intakes and active product learning ledgers only once each", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const prior = addCandidate(c, "batch-existing", learningOrder("QA-BATCH-EXISTING"));
  c.approveIntake(approveRequest(c, prior, {}, { learnProduct: true }));
  const items = Array.from({ length: 20 }, (_, i) => {
    const candidate = addCandidate(c, "batch-" + i, learningOrder("QA-BATCH-" + i));
    return approveRequest(c, candidate, {}, { learnProduct: true });
  });
  const reads = [];
  h.state.beforeRead = (entry) => reads.push(entry);
  const result = c.approveIntakes({ items });
  assert.equal(result.errors.length, 0);
  assert.equal(result.items.length, items.length);
  for (const sheet of ["JOBS", "INTAKE", "LEARNING"]) {
    assert.equal(reads.filter(entry => entry.name === c.APP.SHEETS[sheet]).length, 1, sheet);
  }
  assert.equal(reads.filter(entry => entry.name === c.APP.SHEETS.LOG).length, 0);
});
