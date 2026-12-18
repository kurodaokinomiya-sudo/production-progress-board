import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

const config = await readFile(new URL("../apps-script/Config.gs", import.meta.url), "utf8");
const ensureSystem = config.slice(config.indexOf("function ensureSystem_("), config.indexOf("function ensureSheet_("));

async function fixture() {
  const h = await sheetsFixture(["src/materials.js", "apps-script/Materials.gs", "apps-script/Polishing.gs", "apps-script/Code.gs"]);
  const c = h.context;
  vm.runInContext(ensureSystem, c);
  h.state.email = "first@example.invalid";
  c.requireAppAccess_ = c.requireEditorAccess_ = () => ({ email: h.state.email, canEdit: true, role: "editor" });
  const snapshot = () => c.getSnapshot({ scope: "jobs" }).jobs;
  const logs = () => c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS);
  const mirror = () => h.grids.get(c.APP.SHEETS.POLISHING).slice(1).filter(row => row[0]);
  const send = (quantity) => {
    const job = c.saveJob({ customer: "合成", product: "鋭匙鉗子", quantity, serialNo: "SYN-" + quantity, requestId: "create-" + quantity });
    return c.savePolishingMovement({ action: "send", date: "2026-09-01", requestId: "send-" + quantity,
      items: [{ id: job.id, quantity, version: job.version }] }).jobs[0];
  };
  return { ...h, c, snapshot, logs, mirror, send };
}

for (const operation of ["finish", "quantity", "archive", "restore"]) {
  for (const fault of ["none", "job-flush-retry", "job-flush-snapshot", "mirror"]) {
    test(`研磨シートの再同期 ${operation} / ${fault}`, async () => {
      const { c, state, properties, logs, snapshot, mirror, send } = await fixture();
      const sent = send(3);
      let job = c.savePolishingMovement({ action: "return", requestId: "return",
        items: [{ id: sent.id, version: sent.version, quantity: 3 }] }).jobs[0];
      if (operation === "restore") {
        job = c.setJobArchived({ id: job.id, version: job.version, archived: true, requestId: "delete" });
        assert.equal(mirror().length, 0);
      }
      const request = { id: job.id, version: job.version, requestId: "test-" + operation };
      const save = () => {
        if (operation === "finish") return c.saveJobProcess({ ...request, stages: { finish: { status: "done", assignee: "豊" } } });
        if (operation === "quantity") return c.saveJob({ ...job, ...request, quantity: 5 });
        return c.setJobArchived({ ...request, archived: operation === "archive" });
      };
      const verify = () => {
        const expected = operation === "archive" ? [] : [[job.id, operation === "quantity" ? 5 : 3, 3, 3, operation === "finish" ? "完了" : "中"]];
        assert.deepEqual(mirror().map(row => [row[0], row[5], row[6], row[7], row[9]]), expected);
        assert.equal(properties.has(c.POLISHING_MIRROR_REPAIR_PROPERTY), false);
      };
      state.beforeWrite = ({ name }) => {
        if (name === c.APP.SHEETS.JOBS) {
          assert.equal(properties.get(c.POLISHING_MIRROR_REPAIR_PROPERTY), "true");
          if (fault.startsWith("job-flush")) state.afterFlush = () => {
            state.afterFlush = null;
            throw Error("job flush interrupted");
          };
        }
        if (fault === "mirror" && name === c.APP.SHEETS.POLISHING) throw Error("mirror interrupted");
      };
      if (fault.startsWith("job-flush")) assert.throws(save, /job flush interrupted/);
      else save();
      state.beforeWrite = null;
      if (fault !== "none") assert.equal(properties.get(c.POLISHING_MIRROR_REPAIR_PROPERTY), "true");
      if (fault === "job-flush-retry") {
        // The concurrent writer failed after this retry's initial ensureSystem_ check.
        const original = c.ensureSystem_;
        c.ensureSystem_ = () => {};
        save();
        c.ensureSystem_ = original;
      } else snapshot();
      verify();
      save();
      const [saved] = snapshot();
      assert.equal(saved.version, job.version + 1);
      assert.equal(saved.archived, operation === "archive");
      assert.equal(saved.quantity, operation === "quantity" ? 5 : 3);
      assert.equal(saved.stages.finish.status, operation === "finish" ? "done" : "working");
      assert.equal(logs().filter(row => JSON.parse(row.detailJson).requestId === request.requestId).length, 1);
      verify();
    });
  }
}

for (const mode of ["full", "remaining", "conflict", "log-flush", "log-failure", "mirror-failure"]) {
  test(`一括戻りの部分保存後、元の記録者・要求IDで保存済みの行だけを補完する / ${mode}`, async () => {
    const { c, state, properties, snapshot, logs, mirror, send } = await fixture();
    const items = [send(2), send(3)].map(({ id, quantity, version }) => ({ id, quantity, version }));
    const input = { action: "return", requestId: "batch", date: "2026-09-02", items };
    const audit = () => Array.from(logs().filter(row => row.action === "job.polishing.return"),
      row => [row.entityId, row.actor, JSON.parse(row.detailJson)]);
    const original = state.email;
    state.afterWrite = ({ name }) => {
      if (name !== c.APP.SHEETS.JOBS) return;
      state.afterWrite = null;
      throw Error("interrupted");
    };
    assert.throws(() => c.savePolishingMovement(input), /interrupted/);
    assert.ok(properties.has(c.POLISHING_AUDIT_PENDING_PROPERTY));
    state.email = "next@example.invalid";
    if (mode === "log-flush") state.afterWrite = ({ name }) => {
      if (name === c.APP.SHEETS.LOG) state.afterFlush = () => { state.afterFlush = null; throw Error("log response lost"); };
    };
    if (mode === "mirror-failure") state.beforeWrite = ({ name }) => {
      if (name === c.APP.SHEETS.POLISHING) throw Error("mirror unavailable");
    };
    if (mode === "log-failure") {
      state.beforeWrite = ({ name }) => { if (name === c.APP.SHEETS.LOG) throw Error("log unavailable"); };
      assert.throws(() => c.savePolishingMovement({ ...input, requestId: "other", items: [items[1]] }), /log unavailable/);
      assert.equal(JSON.parse(properties.get(c.POLISHING_AUDIT_PENDING_PROPERTY)).requestId, input.requestId);
      assert.deepEqual(audit(), []);
      state.beforeWrite = null;
    }
    if (mode === "conflict") {
      // A different editor changed the outstanding row before the original retry took the lock.
      const originalEnsure = c.ensureSystem_;
      c.ensureSystem_ = () => {};
      c.saveJob({ ...c.readJobs_()[1], note: "別端末", requestId: "edit" });
      assert.throws(() => c.savePolishingMovement(input), /別の端末/);
      c.ensureSystem_ = originalEnsure;
    } else snapshot();
    const first = [items[0].id, original, { requestId: "batch", quantity: 2, version: 3, date: input.date }];
    assert.deepEqual(audit(), [first]);
    if (mode === "log-flush") assert.ok(properties.has(c.POLISHING_AUDIT_PENDING_PROPERTY));
    state.beforeWrite = state.afterWrite = null;
    const jobs = snapshot();
    assert.deepEqual(Array.from(jobs, job => job.polishing.returnedQuantity), [2, 0]);
    assert.equal(properties.has(c.POLISHING_AUDIT_PENDING_PROPERTY), false);
    const retry = mode === "full" ? input : { ...input, requestId: "remaining", items: [{ ...items[1], version: jobs[1].version }] };
    c.savePolishingMovement(retry);
    c.savePolishingMovement(retry);
    if (mode !== "full") assert.throws(() => c.savePolishingMovement(input), /別の端末/);
    const after = snapshot();
    assert.deepEqual(Array.from(after, job => [job.polishing.returnedQuantity, job.polishing.history.length]), [[2, 2], [3, 2]]);
    assert.deepEqual(mirror().map(row => row[7]), [2, 3]);
    assert.deepEqual(audit(), [first, [items[1].id, state.email, {
      requestId: retry.requestId, quantity: 3, version: jobs[1].version + 1, date: input.date,
    }]]);
  });
}
