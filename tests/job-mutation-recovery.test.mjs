import assert from "node:assert/strict";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const files = ["src/intake-duplicates.js", "src/materials.js", "apps-script/Materials.gs"];
const order = {
  customer: "合成得意先", product: "慈大式 彫骨器", productCode: "CK001", specShape: "直・上向",
  category: "鋭匙鉗子", serialNo: "SYN-303", quantity: 2, dueDate: "2026-12-20",
};
const jobs = c => c.readJobs_();
const logs = c => c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS);
function stock(c) {
  return c.getMaterialInventory().materials.find(({ id }) => id === "CK001").stockQuantity;
}
function intake(c) {
  return c.withDocumentLock_(() => c.appendIntake_({ id: "synthetic-order", sourceType: "text", sourceRef: "paste:test",
    originalText: "合成注文", parsed: order, status: "pending" }));
}
function failOnce(h, timing, match) {
  h.state[timing] = event => {
    if (!match(event)) return;
    h.state[timing] = null;
    throw new Error("synthetic interruption");
  };
}

test("manual creation rechecks intake-created orders under lock and accepts a current explicit decision", async () => {
  const { context: c } = await sheetsFixture(files);
  const candidate = intake(c);
  const request = { ...order, requestId: "manual-create" };
  const originalLock = c.LockService.getScriptLock;
  let imported;
  c.LockService.getScriptLock = () => {
    const lock = originalLock();
    return { ...lock, waitLock(...args) {
      c.LockService.getScriptLock = originalLock;
      imported = c.approveIntake({ intakeId: candidate.id, order });
      lock.waitLock(...args);
    } };
  };

  const duplicate = c.saveJob(request);
  assert.equal(duplicate.code, "JOB_DUPLICATE");
  assert.equal(duplicate.matches[0].id, imported.id);
  assert.equal(jobs(c).length, 1);
  assert.equal(stock(c), 26);

  const changed = c.saveJob({ ...imported, note: "通常編集", requestId: "regular-edit" });
  assert.equal(changed.note, "通常編集");
  const decision = { action: "add_separate", signature: duplicate.duplicateSignature };
  const stale = c.saveJob({ ...request, duplicateDecision: decision });
  assert.equal(stale.code, "JOB_DUPLICATE");
  assert.notEqual(stale.duplicateSignature, duplicate.duplicateSignature);
  assert.equal(stock(c), 26);

  const confirmed = { ...request, duplicateDecision: { ...decision, signature: stale.duplicateSignature } };
  const extra = c.saveJob(confirmed);
  assert.equal(c.saveJob(confirmed).id, extra.id);
  assert.equal(jobs(c).length, 2);
  assert.equal(stock(c), 24);
  const extraLogs = logs(c).filter(row => row.action === "job.create" && row.entityId === extra.id);
  assert.equal(extraLogs.length, 1);
  assert.equal(JSON.parse(extraLogs[0].detailJson).duplicateDecision.matches[0].id, imported.id);
});

test("identity corrections exclude self, require current consent and do not consume materials again", async () => {
  const { context: c } = await sheetsFixture(files);
  const candidate = intake(c);
  const a = c.approveIntake({ intakeId: candidate.id, order: { ...order, serialNo: "SYN-A", quantity: 3 } });
  const b = c.saveJob({ ...order, serialNo: "SYN-B", quantity: 3, requestId: "create-b" });
  const change = { ...b, serialNo: "ＳＹＮ－Ａ", requestId: "edit-b" };
  const pending = c.saveJob(change);
  assert.equal(pending.code, "JOB_DUPLICATE");
  assert.deepEqual(Array.from(pending.matches, match => match.id), [a.id]);
  assert.equal(jobs(c).find(job => job.id === b.id).serialNo, "SYN-B");
  const approve = result => ({ action: "add_separate", signature: result.duplicateSignature });
  const archived = c.setJobArchived({ id: a.id, version: a.version, archived: true });
  const refreshed = c.saveJob({ ...change, duplicateDecision: approve(pending) });
  assert.equal(refreshed.matches[0].status, "archived");
  const confirm = { ...change, duplicateDecision: approve(refreshed) };
  const saved = c.saveJob(confirm);
  assert.equal(c.saveJob(confirm).version, saved.version);
  const edits = logs(c).filter(row => row.action === "job.update" && row.entityId === b.id);
  assert.equal(edits.length, 1);
  assert.equal(JSON.parse(edits[0].detailJson).duplicateDecision.matches[0].id, a.id);
  const restore = { id: a.id, version: archived.version, archived: false, requestId: "restore-a" };
  const warning = c.setJobArchived(restore);
  assert.equal(warning.code, "JOB_DUPLICATE");
  assert.equal(c.setJobArchived({ ...restore, duplicateDecision: approve(warning) }).archived, false);
  assert.equal(c.saveJob({ ...saved, note: "備考だけ", requestId: "note-b" }).note, "備考だけ");
  assert.equal(jobs(c).reduce((n, job) => n + job.quantity, 0), 6);
  assert.equal(stock(c), 22);
});

test("concurrent corrections and changes to customer or external identity check the latest rows", async () => {
  const { context: c } = await sheetsFixture(files);
  const a = c.saveJob({ ...order, customer: "別得意先" });
  const b = c.saveJob(order);
  assert.equal(c.saveJob({ ...a, customer: b.customer }).code, "JOB_DUPLICATE");
  const first = c.saveJob({ ...a, customer: b.customer, serialNo: "OTHER", externalOrderNo: "PO-A" });
  assert.equal(c.saveJob({ ...b, serialNo: first.serialNo }).code, "JOB_DUPLICATE");
  assert.equal(c.saveJob({ ...b, externalOrderNo: "PO-A" }).code, "JOB_DUPLICATE");
  assert.throws(() => c.saveJob({ ...a, customer: b.customer }), /別の端末/);
});

test("manual duplicate review identifies deleted jobs and allows a separate order", async () => {
  const { context: c } = await sheetsFixture(files);
  const original = c.saveJob(order);
  c.setJobArchived({ id: original.id, version: original.version, archived: true });
  const duplicate = c.saveJob(order);
  assert.equal(duplicate.matches[0].status, "archived");
  assert.equal(c.saveJob({ ...order, duplicateDecision: { action: "add_separate", signature: duplicate.duplicateSignature } }).quantity, 2);
  assert.equal(jobs(c).filter(job => !job.archived).length, 1);
});

for (const kind of ["create", "edit", "process", "reject"]) {
  for (const timing of ["beforeWrite", "afterWrite"]) {
    test(`the original ${kind} audit survives ${timing} loss and repeated retries`, async () => {
      const h = await sheetsFixture(files), c = h.context;
      const initial = kind === "edit" || kind === "process" ? c.saveJob(order) : null;
      const candidate = kind === "reject" ? intake(c) : null;
      const action = { create: "job.create", edit: "job.update", process: "job.update", reject: "intake.reject" }[kind];
      const input = { requestId: `audit-${kind}` };
      const save = {
        create: () => c.saveJob({ ...order, ...input }),
        edit: () => c.saveJob({ ...initial, quantity: 3, ...input }),
        process: () => c.saveJobProcess({ id: initial.id, version: initial.version, stages: { heat: { status: "working", assignee: "豊" } }, ...input }),
        reject: () => c.rejectIntake({ intakeId: candidate.id, ...input }),
      }[kind];
      failOnce(h, timing, ({ name, rows }) => name === c.APP.SHEETS.LOG && rows[0][1] === action);
      assert.throws(save, /synthetic interruption/);
      const original = kind === "reject" ? c.readIntake_()[0] : jobs(c)[0];
      const originalVersion = original.version;
      const newAccess = () => ({ role: "editor", canEdit: true, canWork: true, email: "later-editor@example.com" });
      c.requireAppAccess_ = c.requireWorkerAccess_ = c.requireEditorAccess_ = newAccess;
      save(); save();

      const repaired = logs(c).filter(row => row.action === action);
      assert.equal(repaired.length, 1);
      const detail = JSON.parse(repaired[0].detailJson);
      assert.equal(detail.requestId, input.requestId);
      assert.equal(repaired[0].entityId, original.id);
      assert.equal(repaired[0].actor, "synthetic@example.com");
      if (kind === "reject") {
        assert.equal(c.readIntake_()[0].status, "rejected");
        assert.equal(c.readIntake_()[0].updatedAt, original.updatedAt);
      } else {
        assert.equal(detail.version, originalVersion);
        assert.equal(jobs(c)[0].version, originalVersion);
        assert.equal(jobs(c).length, 1);
      }
      assert.equal(stock(c), kind === "reject" ? 28 : kind === "edit" ? 25 : 26);
    });
  }
}

test("a newer update repairs the older audit before replacing its stored details", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const request = { ...order, requestId: "first-save" };
  failOnce(h, "beforeWrite", ({ name }) => name === c.APP.SHEETS.LOG);
  assert.throws(() => c.saveJob(request), /synthetic interruption/);
  c.saveJob({ ...jobs(c)[0], quantity: 3, requestId: "later-edit" });
  assert.equal(c.saveJob(request).version, 2);
  assert.equal(jobs(c).length, 1);
  assert.equal(stock(c), 25);
  assert.deepEqual(Array.from(logs(c), row => JSON.parse(row.detailJson).requestId), ["first-save", "later-edit"]);
});

test("archive and restore distinguish pre-write failure, a lost successful reply, and stale versions", async () => {
  const h = await sheetsFixture(files), c = h.context;
  const original = c.saveJob(order);
  const remove = { id: original.id, version: original.version, archived: true, requestId: "delete" };
  failOnce(h, "beforeWrite", ({ name }) => name === c.APP.SHEETS.JOBS);
  assert.throws(() => c.setJobArchived(remove), /synthetic interruption/);
  assert.equal(c.setJobArchived({ ...remove, reconcileOnly: true }), null);
  assert.equal(jobs(c)[0].archived, false);
  assert.throws(() => c.setJobArchived({ ...remove, version: 0 }), /別の端末/);

  failOnce(h, "beforeWrite", ({ name }) => name === c.APP.SHEETS.LOG);
  assert.throws(() => c.setJobArchived(remove), /synthetic interruption/);
  const deleted = c.setJobArchived({ ...remove, reconcileOnly: true });
  assert.equal(deleted.archived, true);
  assert.equal(deleted.version, original.version + 1);
  assert.equal(c.setJobArchived(remove).version, deleted.version);

  const restore = { id: original.id, version: deleted.version, archived: false, requestId: "restore" };
  failOnce(h, "afterWrite", ({ name }) => name === c.APP.SHEETS.LOG);
  assert.throws(() => c.setJobArchived(restore), /synthetic interruption/);
  assert.equal(c.setJobArchived({ ...restore, reconcileOnly: true }).archived, false);
  assert.equal(c.setJobArchived(restore).version, deleted.version + 1);
  assert.equal(c.setJobArchived({ ...remove, reconcileOnly: true }), null);
  assert.throws(() => c.setJobArchived(remove), /別の端末/);
  assert.deepEqual(Array.from(logs(c), row => row.action), ["job.create", "job.delete", "job.restore"]);
  assert.equal(stock(c), 26);
});
