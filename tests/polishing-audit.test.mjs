import assert from "node:assert/strict";
import test from "node:test";
import { sheetsFixture } from "./helpers/sheets-fixture.mjs";

async function fixture() {
  const h = await sheetsFixture(["apps-script/Polishing.gs"]);
  const c = h.context;
  const items = [2, 3, 5].map((quantity, index) => {
    const id = "POLISH-" + (index + 1);
    const job = c.saveJob({ id, customer: "合成得意先", product: "鋭匙鉗子", quantity, serialNo: id });
    return { id, quantity, version: job.version };
  });
  return { ...h, c, items, payload: { requestId: "batch-audit", action: "send", date: "2026-09-20", items } };
}

function verify(h) {
  const { c, items, payload } = h;
  const stored = c.readJobs_();
  assert.deepEqual(Array.from(stored, (job) => [job.id, job.version, job.polishing.sentQuantity, job.polishing.history.length]),
    items.map(({ id, version, quantity }) => [id, version + 1, quantity, 1]));
  const audit = c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS)
    .filter((entry) => entry.action === "job.polishing.send")
    .map((row) => [row.entityId, JSON.parse(row.detailJson)]);
  assert.deepEqual(Array.from(audit), items.map(({ id, version, quantity }) =>
    [id, { requestId: payload.requestId, quantity, version: version + 1, date: payload.date }]));
}

for (const index of [0, 1, 2]) {
  test(`研磨一括発送の${index + 1}件目で案件書き込みが失敗した後、同じ要求で数量と操作ログを各1件記録する`, async () => {
    const h = await fixture();
    const { c, payload, state } = h;
    state.beforeWrite = ({ name, row }) => {
      if (name === c.APP.SHEETS.JOBS && row === index + 2) throw new Error("canonical write interrupted");
    };
    assert.throws(() => c.savePolishingMovement(payload), /canonical write interrupted/);
    assert.deepEqual(Array.from(c.readJobs_(), (job) => job.polishing.history.length), [0, 1, 2].map((i) => Number(i < index)));
    state.beforeWrite = null;
    c.savePolishingMovement(payload);
    verify(h);
    const writes = state.writes;
    c.savePolishingMovement(payload);
    assert.equal(state.writes, writes);
    verify(h);
  });
}

for (const failAfterWrite of [false, true]) {
  test(`研磨一括発送の操作ログ中断（${failAfterWrite ? "書込後" : "書込前"}）で欠落したログだけを同じ要求で回復する`, async () => {
    const h = await fixture();
    const { c, payload, state, items } = h;
    const failureHook = failAfterWrite ? "afterWrite" : "beforeWrite";
    state[failureHook] = ({ name, rows }) => {
      if (name === c.APP.SHEETS.LOG && rows[0][1] === "job.polishing.send" && rows[0][3] === items[1].id) throw new Error("audit write interrupted");
    };
    assert.throws(() => c.savePolishingMovement(payload), /audit write interrupted/);
    assert.deepEqual(Array.from(c.readJobs_(), (job) => job.polishing.sentQuantity), [2, 3, 5]);
    state[failureHook] = null;
    c.savePolishingMovement(payload);
    verify(h);
    const writes = state.writes;
    const reads = [], searches = [];
    state.beforeRead = (read) => { if (read.name === c.APP.SHEETS.LOG) reads.push(read); };
    state.beforeSearch = (search) => { if (search.name === c.APP.SHEETS.LOG) searches.push(search); };
    c.savePolishingMovement(payload);
    assert.equal(state.writes, writes);
    assert.equal(searches.length, 1);
    assert.equal(searches[0].width, 1);
    assert.equal(reads.reduce((count, read) => count + read.height, 0), items.length);
    verify(h);
  });
}

test("a recovered polishing audit records the original movement version after an intervening order edit", async () => {
  const h = await fixture();
  const { c, payload, state, items } = h;
  state.beforeWrite = ({ name, rows }) => {
    if (name === c.APP.SHEETS.LOG && rows[0][1] === "job.polishing.send") throw new Error("audit write interrupted");
  };
  assert.throws(() => c.savePolishingMovement(payload), /audit write interrupted/);
  state.beforeWrite = null;
  const first = c.readJobs_().find((job) => job.id === items[0].id);
  c.saveJob({ ...first, note: "別端末の追記" });
  const retry = { ...payload, items: [{ ...items[0], version: first.version + 1 }, ...items.slice(1)] };
  c.savePolishingMovement(retry);
  const saved = c.readJobs_().find((job) => job.id === first.id);
  const entry = c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS)
    .find((row) => row.action === "job.polishing.send" && row.entityId === first.id);
  assert.equal(JSON.parse(entry.detailJson).version, first.version);
  assert.equal(saved.version, first.version + 1);
  assert.equal(saved.note, "別端末の追記");
  assert.equal(saved.polishing.history.length, 1);
});

test("a committed date correction also restores a missing audit entry on replay", async () => {
  const h = await fixture();
  const { c, payload, state, items } = h;
  c.savePolishingMovement(payload);
  const first = c.readJobs_().find((job) => job.id === items[0].id);
  const correction = { id: first.id, version: first.version, requestId: "date-audit", eventRequestId: payload.requestId, date: "2026-09-21" };
  state.beforeWrite = ({ name, rows }) => {
    if (name === c.APP.SHEETS.LOG && rows[0][1] === "job.polishing.date") throw new Error("audit write interrupted");
  };
  assert.throws(() => c.savePolishingEventDate(correction), /audit write interrupted/);
  state.beforeWrite = null;
  const retry = c.savePolishingEventDate(correction).jobs[0];
  const writes = state.writes;
  c.savePolishingEventDate(correction);
  assert.equal(state.writes, writes);
  assert.equal(retry.version, first.version + 1);
  assert.equal(retry.polishing.history[0].dateEdits.length, 1);
  const entries = c.readRows_(c.APP.SHEETS.LOG, c.APP.LOG_HEADERS).filter((row) => row.action === "job.polishing.date");
  assert.equal(entries.length, 1);
  assert.equal(JSON.parse(entries[0].detailJson).version, retry.version);
});
