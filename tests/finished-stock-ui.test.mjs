import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const [source, stockSource, ordersSource] = await Promise.all(["finished-stock-ui.js", "finished-stock.js", "finished-stock-orders.js"].map(name => readFile(new URL(`../src/${name}`, import.meta.url), "utf8")));
const core = `${ordersSource}\n${stockSource}`;
const tick = () => new Promise(setImmediate);
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const copy = value => JSON.parse(JSON.stringify(value));

function element() {
  return {
    innerHTML: "", textContent: "", value: "", open: false, disabled: false, checked: false, dataset: {}, listeners: new Map(),
    classList: { toggle() {} }, querySelector: () => null, querySelectorAll: () => [],
    setAttribute(name, value) { this[name] = value; }, replaceChildren() { this.innerHTML = ""; this.textContent = ""; },
    addEventListener(type, callback) { const list = this.listeners.get(type) || []; list.push(callback); this.listeners.set(type, list); },
    async fire(type, extra = {}) { for (const callback of this.listeners.get(type) || []) await callback({ target: this, preventDefault() {}, ...extra }); },
    showModal() { this.open = true; }, close() { this.open = false; },
  };
}

function harness() {
  let editable = true, readHandler = null, mutationHandler = null, jobs = [];
  const elements = new Map(), fields = {};
  const get = selector => { if (!elements.has(selector)) elements.set(selector, element()); return elements.get(selector); };
  const panel = get('[data-view-panel="finishedStock"]'), dialog = get("#finished-stock-dialog"), form = get("#finished-stock-form");
  const buttons = ["refresh", "opening"].map(action => ({ ...element(), dataset: { stockAction: action } }));
  panel.querySelectorAll = () => buttons;
  form.elements = { namedItem: name => fields[name], [Symbol.iterator]: function* () { yield* Object.values(fields); } };
  form.querySelectorAll = () => [...Object.values(fields), get("#finished-stock-submit")];
  form.reportValidity = () => true;
  const closeButton = element(); dialog.querySelectorAll = () => [closeButton];
  let markup = "";
  Object.defineProperty(get("#finished-stock-form-fields"), "innerHTML", {
    get: () => markup,
    set(value) {
      markup = value;
      for (const name of Object.keys(fields)) delete fields[name];
      for (const match of value.matchAll(/<(input|select|textarea)\b([^>]*\bname="([^"]+)"[^>]*)>(?:([^]*?)<\/\1>)?/g)) {
        const [, tag, attrs, name, body = ""] = match;
        const input = { ...element(), name };
        if (tag === "input") input.value = attrs.match(/\bvalue="([^"]*)"/)?.[1] || "";
        if (tag === "textarea") input.value = body;
        if (tag === "select") {
          const options = [...body.matchAll(/<option\b([^>]*)>([^]*?)<\/option>/g)];
          const selected = options.find(option => /\bselected\b/.test(option[1])) || options[0];
          const choices = options.map(option => option[1].match(/\bvalue="([^"]*)"/)?.[1] ?? "");
          let selectedValue = selected?.[1].match(/\bvalue="([^"]*)"/)?.[1] ?? "";
          Object.defineProperty(input, "value", {
            get: () => selectedValue,
            set: value => { selectedValue = choices.includes(String(value)) ? String(value) : ""; },
          });
        }
        fields[name] = input;
      }
    },
  });
  class FormData {
    constructor() { this.entries = Object.entries(fields).filter(([, input]) => !input.disabled).map(([name, input]) => [name, input.value]); }
    [Symbol.iterator]() { return this.entries[Symbol.iterator](); }
  }
  const context = vm.createContext({ document: { querySelector: get, activeElement: null }, FormData,
    crypto: { randomUUID: (() => { let id = 0; return () => `ui-${++id}`; })() } });
  vm.runInContext(`${core}\n${source}`, context);
  let events = [];
  const snapshot = () => context.FinishedStock.snapshot({ jobs, events });
  const calls = { reads: 0, mutations: [] };
  const commit = (action, payload) => {
    const prepared = context.FinishedStock.prepareMutation(action, payload, { jobs, events, at: "2026-10-20T09:00:00Z", actor: "editor", id: `event-${events.length}` });
    if (prepared.event) events.push(prepared.event);
    return prepared.snapshot;
  };
  const api = { async getFinishedStock() { calls.reads += 1; return readHandler ? readHandler() : snapshot(); } };
  for (const [method, action] of Object.entries({ openFinishedStock: "opening", receiveFinishedStock: "receive", shipFinishedStock: "ship", reverseFinishedStock: "reverse", saveFinishedStockSchedule: "schedule", saveFinishedStockNote: "note" })) {
    api[method] = async payload => { calls.mutations.push(copy(payload)); return mutationHandler ? mutationHandler(action, payload) : commit(action, payload); };
  }
  const ui = context.FinishedStockUI.create({ api, canEdit: () => editable, today: () => "2026-10-20" });
  get("#finished-stock-product-filter").value = "all";
  return {
    ui, get, panel, dialog, form, fields, buttons, calls, snapshot, commit,
    setEditable(value) { editable = value; }, setRead(handler) { readHandler = handler; }, setMutation(handler) { mutationHandler = handler; },
    setJobs(value) { jobs = value; },
    async ready() { ui.render(); await tick(); },
    async open(action = "opening", data = {}) { await panel.fire("click", { target: { closest: () => ({ disabled: false, dataset: { stockAction: action, productId: "26001", ...data } }) } }); },
    fill() { fields.quantity.value = "5"; fields.date.value = "2026-10-20"; fields.note.value = "現物確認"; fields.lotNo.value = "LOT-5"; },
    submit: () => form.fire("submit"), close: (method = "button") => method === "backdrop" ? dialog.fire("click") : method === "escape" ? dialog.fire("cancel") : closeButton.fire("click"),
  };
}

test("registered custom Tezoe is selectable without a warning and enters the stock table when quantity is recorded", async () => {
  const h = harness();
  h.setJobs([{
    id: "custom-tezoe", version: 1, customer: "特注先", product: "Tezoe 特注側弯スタンツェ",
    productCode: "26031", specShape: "側弯・上向", specLength: "21cm", bladeWidth: "黄",
    quantity: 4, stockPlannedQuantity: 0,
  }]);
  await h.ready();
  const product = h.snapshot().products.find(entry => entry.custom);
  assert.ok(product);
  assert.doesNotMatch(h.get("#finished-stock-rows").innerHTML, /26031/);
  assert.equal(h.get("#finished-stock-issue-list").innerHTML, "");
  assert.match(h.get("#finished-stock-product-filter").innerHTML, /26031/);
  await h.open("opening", { productId: product.id });
  assert.equal(h.fields.productId.value, product.id);
  h.fill();
  await h.submit();
  assert.match(h.get("#finished-stock-rows").innerHTML, /26031/);
  assert.equal(h.snapshot().products.find(entry => entry.custom).stockQuantity, 5);
  h.get("#finished-stock-product-filter").value = product.id;
  await h.get("#finished-stock-product-filter").fire("change");
  assert.equal(h.get("#finished-stock-history-count").textContent, "1件");
  await h.ui.refresh();
  assert.equal(h.get("#finished-stock-product-filter").value, product.id);
});

test("custom Tezoe with stock planned appears in the stock table before physical receipt", async () => {
  const h = harness();
  h.setJobs([{
    id: "new-tezoe", version: 1, customer: "特注先", product: "Tezoe 新形状", productCode: "T-CUSTOM",
    quantity: 4, stockPlannedQuantity: 1, specShape: "側弯・下向",
  }]);
  await h.ready();
  assert.match(h.get("#finished-stock-rows").innerHTML, /T-CUSTOM/);
  assert.equal(h.get("#finished-stock-issue-list").innerHTML, "");
});

test("a product note appears in its overview row and accepts clearing after reopening", async () => {
  const h = harness();
  await h.ready();
  assert.match(h.get("#finished-stock-rows").innerHTML, /data-stock-action="note" data-product-id="26001"/);
  await h.open("note");
  assert.deepEqual(Object.keys(h.fields), ["note"]);
  assert.equal(h.get("#finished-stock-submit").textContent, "備考を保存");
  const note = "棚Bに保管\n<検品>の後に引渡し";
  h.fields.note.value = note;
  await h.submit();
  assert.deepEqual(h.calls.mutations[0], { productId: "26001", note, expectedRevision: "", requestId: "ui-1" });
  assert.match(h.get("#finished-stock-rows").innerHTML, /棚Bに保管\n&lt;検品&gt;の後に引渡し/);
  assert.equal(h.get("#finished-stock-history-count").textContent, "0件");
  await h.open("note");
  assert.equal(h.fields.note.value, note);
  h.fields.note.value = "";
  await h.submit();
  assert.equal(h.snapshot().products.find(p => p.id === "26001").note, "");
});

test("note retries keep the original request after a lost reply and stale edits can reopen the latest note", async () => {
  const h = harness();
  await h.ready(); await h.open("note");
  h.fields.note.value = "発送前に検品";
  h.setMutation((action, payload) => { h.commit(action, payload); throw new Error("通信が切断されました"); });
  await h.submit(); await h.close(); await h.open("note");
  assert.equal(h.fields.note.value, "発送前に検品");
  h.setMutation(null);
  await h.submit();
  assert.deepEqual(h.calls.mutations[0], h.calls.mutations[1]);
  assert.equal(h.snapshot().version, 1);

  await h.open("note");
  h.fields.note.value = "こちらの入力";
  const updated = h.snapshot().products.find(p => p.id === "26001");
  h.commit("note", { requestId: "other-note", productId: updated.id, expectedRevision: updated.noteRevision, note: "別の端末で保存" });
  await h.submit();
  assert.equal(h.fields.note.value, "こちらの入力");
  assert.match(h.get("#finished-stock-form-status").textContent, /別の端末で備考が更新されました/);
  await h.close(); await h.open("note");
  assert.equal(h.fields.note.value, "別の端末で保存");
});

for (const method of ["button", "backdrop", "escape"]) {
  test(`${method}: empty and edited stock forms close through the same draft-preserving path`, async () => {
    const h = harness(); await h.ready(); await h.open();
    await h.close(method); assert.equal(h.dialog.open, false);
    await h.open(); assert.equal(h.fields.quantity.value, "");
    h.fill(); await h.close(method); assert.equal(h.dialog.open, false);
    await h.open();
    assert.equal(h.fields.quantity.value, "5"); assert.equal(h.fields.note.value, "現物確認");
    assert.equal(h.calls.mutations.length, 0);
  });

  test(`${method}: pending saves refuse normal closure and successful saves do not restore the submitted draft`, async () => {
    const h = harness(); await h.ready(); await h.open(); h.fill();
    const write = deferred(); h.setMutation(() => write.promise);
    const pending = h.submit(); await h.close(method);
    assert.equal(h.dialog.open, true); assert.equal(h.calls.mutations.length, 1);
    const result = h.commit("opening", h.calls.mutations[0]);
    write.resolve(result); await pending;
    assert.equal(h.dialog.open, false);
    await h.open(); assert.equal(h.fields.quantity.value, "");
    assert.equal(h.snapshot().version, 1);
  });

  test(`${method}: a failed/lost reply remains recoverable with the same request id and no duplicate stock`, async () => {
    const h = harness(); await h.ready(); await h.open(); h.fill();
    let lost = true;
    h.setMutation((action, payload) => { const result = h.commit(action, payload); if (lost) { lost = false; throw new Error("synthetic lost reply"); } return result; });
    await h.submit(); await h.close(method); await h.open();
    assert.equal(h.fields.quantity.value, "5"); assert.equal(h.fields.note.value, "現物確認");
    await h.submit();
    assert.equal(h.calls.mutations[0].requestId, h.calls.mutations[1].requestId);
    assert.equal(h.snapshot().version, 1); assert.equal(h.snapshot().products[0].stockQuantity, 5);
  });
}

test("forced access clear discards confidential drafts and ignores a late save even if editing is later restored", async () => {
  for (const success of [true, false]) {
    const h = harness(); await h.ready(); await h.open(); h.fill();
    const write = deferred(); h.setMutation(() => write.promise);
    const pending = h.submit();
    h.setEditable(false); h.ui.clear(); assert.equal(h.dialog.open, false);
    h.setEditable(true);
    if (success) write.resolve(h.snapshot()); else write.reject(new Error("late failure"));
    await pending;
    await h.ui.refresh(); await h.open();
    assert.equal(h.fields.quantity.value, ""); assert.equal(h.fields.note.value, "");
    assert.equal(h.dialog.open, true);
  }
});

test("loading disables mutations; pending submission blocks duplicate submit and close", async () => {
  const h = harness(), read = deferred(); h.setRead(() => read.promise);
  h.ui.render();
  assert.match(h.get("#finished-stock-status").textContent, /読み込んで/);
  assert.equal(h.buttons[1].disabled, true);
  read.resolve(h.snapshot()); await tick();
  assert.equal(h.buttons[1].disabled, false);
  await h.open(); h.fill();
  const write = deferred(); h.setMutation(() => write.promise);
  const submitted = h.submit();
  assert.equal(h.fields.note.disabled, true);
  assert.equal(h.form["aria-busy"], "true");
  await h.submit(); await h.close();
  assert.equal(h.calls.mutations.length, 1); assert.equal(h.dialog.open, true);
  write.resolve(h.snapshot()); await submitted;
  assert.equal(h.dialog.open, false); assert.equal(h.form["aria-busy"], "false");
});

test("lost response retains failed draft and retries committed event once with the same request id", async () => {
  const h = harness(); await h.ready(); await h.open(); h.fill();
  let loseReply = true;
  h.setMutation((action, payload) => { const result = h.commit(action, payload); if (loseReply) { loseReply = false; throw new Error("reply lost"); } return result; });
  await h.submit();
  assert.equal(h.dialog.open, true); assert.equal(h.fields.quantity.value, "5");
  assert.match(h.get("#finished-stock-form-status").textContent, /入力を保持/);
  await h.close(); await h.open();
  assert.equal(h.fields.quantity.value, "5"); assert.equal(h.fields.note.value, "現物確認");
  await h.submit();
  assert.equal(h.calls.mutations[0].requestId, h.calls.mutations[1].requestId);
  assert.deepEqual(h.calls.mutations[1], h.calls.mutations[0]);
  assert.equal(h.snapshot().version, 1); assert.equal(h.snapshot().products[0].stockQuantity, 5);
  assert.equal(h.dialog.open, false);
});

test("stale stock version refreshes latest version and unchanged input can then be resubmitted", async () => {
  const h = harness(); await h.ready(); await h.open(); h.fill();
  h.commit("opening", { requestId: "other-device", expectedVersion: 0, productId: "26002", quantity: 1, date: "2026-10-20", note: "他端末" });
  await h.submit();
  assert.match(h.get("#finished-stock-form-status").textContent, /別の端末/);
  assert.equal(h.fields.lotNo.value, "LOT-5");
  await h.submit();
  assert.equal(h.calls.mutations[0].requestId, h.calls.mutations[1].requestId);
  assert.equal(h.calls.mutations[0].expectedVersion, 0); assert.equal(h.calls.mutations[1].expectedVersion, 1);
  assert.equal(h.snapshot().version, 2); assert.equal(h.snapshot().products[0].stockQuantity, 5);
});

test("background inventory refresh preserves in-progress form input", async () => {
  const h = harness(); await h.ready(); await h.open(); h.fill();
  h.fields.producers.value = "豊・幹";
  const read = deferred(); h.setRead(() => read.promise);
  h.ui.invalidate({ refresh: true }); await tick();
  assert.equal(h.dialog.open, true); assert.equal(h.fields.note.value, "現物確認");
  read.resolve(h.snapshot()); await tick();
  assert.equal(h.fields.quantity.value, "5"); assert.equal(h.fields.producers.value, "豊・幹");
  assert.equal(h.fields.note.disabled, false);
});

test("periodic stock reads leave actions and the status usable and skip repainting unchanged rows", async () => {
  const h = harness(); await h.ready();
  const status = h.get("#finished-stock-status");
  const originalStatus = status.textContent;
  const rows = h.get("#finished-stock-history-rows");
  let rowWrites = 0;
  let html = rows.innerHTML;
  Object.defineProperty(rows, "innerHTML", { get: () => html, set(value) { html = value; rowWrites++; } });
  const read = deferred(); h.setRead(() => read.promise);
  for (let sync = 0; sync < 3; sync++) {
    h.ui.invalidate({ refresh: true, passive: true }); h.ui.render(); await tick();
    assert.ok(h.buttons.every(button => !button.disabled));
    assert.equal(status.textContent, originalStatus);
  }
  assert.equal(h.calls.reads, 2);
  await h.open("note");
  assert.equal(h.dialog.open, true);
  h.fields.note.value = "入力中の備考";
  read.resolve(h.snapshot()); await tick();
  assert.equal(rowWrites, 0);
  assert.equal(status.textContent, originalStatus);
  assert.equal(h.fields.note.value, "入力中の備考");

  h.commit("opening", { requestId: "periodic-change", expectedVersion: 0, productId: "26001", quantity: 5, date: "2026-10-20", note: "合成データ", lotNo: "PERIODIC-NEW" });
  h.setRead(null); h.ui.invalidate({ refresh: true, passive: true }); await tick();
  assert.match(h.get("#finished-stock-lot-rows").innerHTML, /PERIODIC-NEW/);
  assert.equal(rowWrites, 1);
  assert.equal(h.fields.note.value, "入力中の備考");
});

test("background read failure leaves controls enabled and an explicit update joins a current read", async () => {
  const h = harness(); await h.ready();
  const status = h.get("#finished-stock-status");
  const originalStatus = status.textContent;
  h.setRead(() => { throw new Error("通信エラー"); });
  h.ui.invalidate({ refresh: true, passive: true }); await tick();
  assert.equal(status.textContent, originalStatus);
  assert.ok(h.buttons.every(button => !button.disabled));
  const read = deferred(); h.setRead(() => read.promise);
  h.ui.invalidate({ refresh: true, passive: true }); await tick();
  const manual = h.ui.refresh();
  assert.match(status.textContent, /読み込んで/);
  assert.equal(h.buttons[1].disabled, true);
  read.resolve(h.snapshot()); await manual;
  assert.equal(h.calls.reads, 3);
  assert.equal(h.buttons[1].disabled, false);
});

test("a late periodic response cannot overwrite a note saved while it was in flight", async () => {
  const h = harness(); await h.ready();
  const old = h.snapshot(), read = deferred(); h.setRead(() => read.promise);
  h.ui.invalidate({ refresh: true, passive: true }); await tick();
  await h.open("note"); h.fields.note.value = "確定した注意事項";
  await h.submit();
  read.resolve(old); await tick();
  assert.match(h.get("#finished-stock-rows").innerHTML, /確定した注意事項/);
  assert.equal(h.get("#finished-stock-status").textContent, "備考を保存しました。");
  assert.equal(h.calls.reads, 2);
  assert.equal(h.buttons[1].disabled, false);
});

test("a rejected stock write waits for a fresh version even if a periodic read was already in flight", async () => {
  const h = harness(); await h.ready();
  const old = h.snapshot(), read = deferred(); h.setRead(() => read.promise);
  h.ui.invalidate({ refresh: true, passive: true }); await tick();
  h.commit("opening", { requestId: "other-writer", expectedVersion: 0, productId: "26002", quantity: 1, date: "2026-10-20", note: "別端末" });
  await h.open(); h.fill();
  const rejectedSave = h.submit();
  await tick();
  h.setRead(null); read.resolve(old);
  await rejectedSave;
  assert.equal(h.calls.reads, 3);
  assert.equal(h.dialog.open, true);
  assert.equal(h.fields.note.value, "現物確認");
  await h.submit();
  assert.equal(h.calls.mutations[1].expectedVersion, 1);
  assert.equal(h.calls.mutations[1].requestId, h.calls.mutations[0].requestId);
  assert.equal(h.snapshot().products[0].stockQuantity, 5);
});

test("passive sync cannot starve a slow stock read, while forced invalidation still discards stale results", async () => {
  const h = harness(), initialRead = deferred();
  h.setRead(() => initialRead.promise);
  h.ui.render(); await tick();
  for (let sync = 0; sync < 4; sync += 1) {
    h.ui.invalidate({ refresh: true, passive: true }); h.ui.render(); await tick();
  }
  assert.equal(h.calls.reads, 1);
  initialRead.resolve(h.snapshot()); await tick();
  assert.equal(h.calls.reads, 1, "periodic sync must accept the in-flight read instead of replacing it");
  assert.match(h.get("#finished-stock-rows").innerHTML, /26001/);
  assert.equal(h.buttons[1].disabled, false);

  const staleRead = deferred(), freshRead = deferred(), staleSnapshot = h.snapshot();
  h.setRead(() => staleRead.promise);
  h.ui.invalidate({ refresh: true }); await tick();
  h.commit("opening", { requestId: "forced-change", expectedVersion: 0, productId: "26001", quantity: 5, date: "2026-10-20", note: "更新確認", lotNo: "FORCED-LATEST" });
  h.setRead(() => freshRead.promise);
  h.ui.invalidate({ refresh: true });
  staleRead.resolve(staleSnapshot); await tick();
  assert.equal(h.calls.reads, 3, "a forced invalidation queues one fresh read after discarding the stale result");
  assert.equal(h.buttons[1].disabled, true);
  freshRead.resolve(h.snapshot()); await tick();
  assert.match(h.get("#finished-stock-lot-rows").innerHTML, /FORCED-LATEST/);
  assert.equal(h.buttons[1].disabled, false);
});

test("lot and customer markup is escaped, and role revocation ignores a late inventory response", async () => {
  const h = harness(), attack = '<img src=x onerror="alert(1)">';
  h.commit("opening", { requestId: "unsafe-name", expectedVersion: 0, productId: "26001", quantity: 5, date: "2026-10-20", note: attack, lotNo: attack, producers: [attack] });
  h.commit("ship", { requestId: "unsafe-customer", expectedVersion: 1, productId: "26001", quantity: 1, date: "2026-10-20", customer: attack, orderRef: attack, purpose: "sale" });
  await h.ready();
  for (const selector of ["#finished-stock-lot-rows", "#finished-stock-history-rows"]) {
    assert.doesNotMatch(h.get(selector).innerHTML, /<img/); assert.match(h.get(selector).innerHTML, /&lt;img/);
  }
  const read = deferred(); h.setRead(() => read.promise);
  h.ui.invalidate({ refresh: true }); await tick();
  h.setEditable(false); h.ui.clear();
  read.resolve(h.snapshot()); await tick();
  assert.equal(h.get("#finished-stock-lot-rows").innerHTML, "");
  assert.equal(h.get("#finished-stock-history-rows").innerHTML, "");
  assert.equal(h.buttons[1].disabled, true);
});

test("schedule saves customer quantity and planned dates, and an order-linked shipment updates both physical stock and demand", async () => {
  const h = harness();
  h.setJobs([{ id: "order-ui", version: 7, product: "Tezoe スタンツェ 直上", productCode: "26001", customer: "テスト先", serialNo: "注文UI", quantity: 5, stockPlannedQuantity: 0, dueDate: "2026-10-30", stages: { finish: { status: "working" } } }]);
  h.commit("opening", { expectedVersion: 0, requestId: "order-ui-opening", productId: "26001", quantity: 5, date: "2026-10-20", note: "確認" });
  await h.ready();
  assert.match(h.get("#finished-stock-order-rows").innerHTML, /注文UI/);
  await h.open("schedule", { jobId: "order-ui" });
  h.fields.orderQuantity.value = "5"; h.fields.stockQuantity.value = "2";
  h.fields.shipDate.value = "2026-10-20"; h.fields.completionDate.value = "2026-10-30";
  await h.submit();
  assert.equal(h.calls.mutations[0].orderQuantity, 5);
  assert.equal(h.calls.mutations[0].stockQuantity, 2);
  assert.equal(h.calls.mutations[0].date, undefined);
  assert.equal(h.snapshot().orders[0].hasSchedule, true);
  assert.match(h.get("#finished-stock-order-rows").innerHTML, /2026-10-30/);
  await h.open("ship", { orderJobId: "order-ui" });
  assert.equal(h.fields.customer.value, "テスト先");
  h.fields.quantity.value = "2"; h.fields.date.value = "2026-10-20";
  await h.submit();
  assert.equal(h.calls.mutations[1].orderJobId, "order-ui");
  assert.equal(h.calls.mutations[1].jobVersion, 7);
  assert.equal(h.snapshot().products[0].stockQuantity, 3);
  assert.equal(h.snapshot().orders[0].remainingQuantity, 3);
  assert.equal(h.snapshot().orders[0].allocatedQuantity, 0);
});

test("stock-only production can set its completion date without creating customer demand", async () => {
  const h = harness();
  h.setJobs([{ id: "replenishment-ui", version: 3, customer: "在庫用", product: "Tezoe スタンツェ 直上", productCode: "26001", serialNo: "STOCK-10", quantity: 10, stockPlannedQuantity: 0, dueDate: "", stages: { finish: { status: "working" } } }]);
  await h.ready();
  assert.match(h.get("#finished-stock-plan-rows").innerHTML, /STOCK-10/);
  assert.match(h.get("#finished-stock-plan-rows").innerHTML, /完成予定/);
  assert.doesNotMatch(h.get("#finished-stock-order-rows").innerHTML, /STOCK-10/);
  await h.open("completion", { jobId: "replenishment-ui" });
  h.fields.completionDate.value = "2026-11-25";
  await h.submit();
  assert.equal(h.calls.mutations[0].completionOnly, true);
  assert.equal(h.calls.mutations[0].orderQuantity, undefined);
  assert.equal(h.calls.mutations[0].stockQuantity, undefined);
  assert.equal(h.calls.mutations[0].completionDate, "2026-11-25");
  assert.equal(h.snapshot().orders.length, 0);
  assert.equal(h.snapshot().productions[0].dueDate, "2026-11-25");
  assert.equal(h.snapshot().products[0].stockQuantity, 0);
});

test("editing a customer's completion date keeps automatic allocations and any explicit shipment plan", async () => {
  const h = harness();
  const job = { id: "manufacture-ten", version: 1, customer: "得意先", product: "Tezoe スタンツェ 直上", productCode: "26001",
    quantity: 10, stockPlannedQuantity: 0, dueDate: "2026-11-30", stages: { finish: { status: "working" } } };
  h.setJobs([job]);
  await h.ready();
  await h.open("completion", { jobId: job.id });
  h.fields.completionDate.value = "2026-11-25";
  await h.submit();
  const order = () => h.snapshot().orders[0];
  assert.equal(order().hasSchedule, false);
  assert.equal(order().quantity, 10);
  assert.equal(order().allocatedQuantity, 0);
  assert.equal(order().completionDate, "2026-11-25");
  assert.equal(h.snapshot().productions[0].dueDate, "2026-11-25");
  h.commit("opening", { expectedVersion: h.snapshot().version, requestId: "arrived-later", productId: "26001",
    quantity: 4, date: "2026-10-20", note: "現物確認" });
  assert.equal(order().allocatedQuantity, 4);
  h.commit("schedule", { expectedVersion: h.snapshot().version, requestId: "explicit-plan", jobId: job.id, jobVersion: job.version,
    orderQuantity: 9, stockQuantity: 2, shipmentMode: "split", shipDate: "2026-11-24", completionDate: "2026-11-25" });
  await h.ui.refresh();
  await h.open("completion", { jobId: job.id });
  h.fields.completionDate.value = "";
  await h.submit();
  assert.equal(order().hasSchedule, true);
  assert.equal(order().quantity, 9);
  assert.equal(order().stockTargetQuantity, 2);
  assert.equal(order().allocatedQuantity, 2);
  assert.equal(order().shipDate, "2026-11-24");
  assert.equal(order().completionDate, job.dueDate);
  assert.equal(h.snapshot().productions[0].dueDate, job.dueDate);
});

function receiptHarness() {
  const h = harness();
  const job = { id: "receipt", version: 4, product: "Tezoe スタンツェ 直上", productCode: "26001", serialNo: "A001",
    customer: "合成", quantity: 10, stockPlannedQuantity: 5, stages: { finish: { status: "done", assignee: "豊" } },
    polishing: { sentQuantity: 10, returnedQuantity: 10 } };
  h.setJobs([job]);
  return { h, job };
}

for (const [label, edit, summary] of [
  ["product", { product: "Tezoe スタンツェ 直下", productCode: "26002", serialNo: "B002" }, /B002.*26002.*直下/],
  ["serial", { serialNo: "B003" }, /B003/],
  ["assignment", { stages: { finish: { status: "done", assignee: "幹" } } }, /製造担当 幹/],
  ["remainder", { stockPlannedQuantity: 3 }, /入庫可能残数3丁/],
]) {
  test(`P1-01 changed ${label} must be reviewed after conflict and reopen before accepting a receipt`, async () => {
    const { h, job } = receiptHarness();
    await h.ready(); await h.open("receive", { jobId: job.id });
    h.fields.quantity.value = "2";
    const updated = { ...job, ...edit, version: 5 };
    h.setJobs([updated]);
    await h.submit();
    assert.match(h.get("#finished-stock-form-status").textContent, summary);
    assert.equal(h.fields.producers.value, updated.stages.finish.assignee);
    assert.equal(h.snapshot().history.length, 0);
    assert.throws(() => h.commit("receive", { ...h.calls.mutations[0], jobVersion: 5, productId: updated.productCode }), /入庫対象/);
    await h.close(); await h.open("receive", { jobId: job.id });
    assert.match(h.get("#finished-stock-form-status").textContent, summary);
    assert.equal(h.get("#finished-stock-submit").textContent, "最新情報を反映する");
    await h.submit();
    assert.equal(h.calls.mutations.length, 1);
    assert.equal(h.fields.producers.value, updated.stages.finish.assignee);
    assert.equal(h.fields.quantity.value, "2");
    await h.submit();
    assert.equal(h.calls.mutations[1].productId, updated.productCode);
    assert.equal(h.snapshot().history.length, 1);
    assert.equal(h.snapshot().lots[0].serialNo, updated.serialNo);
    assert.equal(h.snapshot().lots[0].productId, updated.productCode);
    assert.equal(h.snapshot().lots[0].quantity, 2);
  });
}

test("P1-01 a second change on passive sync invalidates the previous review, and a missing product ID fails closed", async () => {
  const { h, job } = receiptHarness();
  await h.ready(); await h.open("receive", { jobId: job.id });
  h.fields.quantity.value = "2";
  h.setJobs([{ ...job, serialNo: "B002", version: 5 }]);
  await h.ui.refresh({ passive: true });
  await h.submit();
  h.setJobs([{ ...job, serialNo: "C003", version: 6 }]);
  await h.ui.refresh({ passive: true });
  await h.submit();
  assert.equal(h.calls.mutations.length, 0);
  assert.match(h.get("#finished-stock-dialog-kicker").textContent, /C003/);
  h.setMutation((action, payload) => {
    assert.throws(() => h.commit(action, { ...payload, productId: undefined }), /入庫対象/);
    return h.commit(action, payload);
  });
  await h.submit();
  assert.equal(h.snapshot().lots[0].serialNo, "C003");
});

for (const action of ["opening", "receive", "reverse"]) {
  for (const committed of [false, true]) {
    test(`P1-02 ${action} ${committed ? "lost response" : "pre-write failure"} reuses the entire immutable request`, async () => {
      const { h, job } = receiptHarness();
      const target = action === "receive" ? { jobId: job.id } : {};
      if (action === "reverse") {
        h.commit("opening", { requestId: "seed", expectedVersion: 0, productId: "26001", quantity: 5, date: "2026-10-20", note: "棚卸" });
        target.eventId = h.snapshot().history[0].id;
      }
      await h.ready(); await h.open(action, target);
      if (action !== "reverse") h.fill();
      h.fields.note.value = "同一操作";
      h.setMutation((kind, payload) => {
        if (committed) h.commit(kind, payload);
        throw Error("Service execution failed");
      });
      await h.submit();
      assert.equal(h.fields.note.disabled, true);
      assert.match(h.get("#finished-stock-retries").innerHTML, /未確認/);
      h.fields.note.value = "備考訂正";
      await h.close();
      await h.open(action, target);
      assert.equal(h.fields.note.value, "同一操作");
      if (h.fields.quantity) h.fields.quantity.value = "4";
      h.setMutation(null);
      await h.submit();
      assert.deepEqual(h.calls.mutations[1], h.calls.mutations[0]);
      assert.equal(h.get("#finished-stock-retries").hidden, true);
      assert.equal(h.snapshot().history.filter(event => event.action === action).length, 1);
      assert.equal(h.snapshot().products[0].stockQuantity, action === "reverse" ? 0 : 5);
    });
  }
}

function shipmentHarness(quantity = 5) {
  const h = harness();
  const job = { id: "retry-order", version: 7, product: "Tezoe スタンツェ 直上", productCode: "26001", customer: "合成得意先", serialNo: "RETRY", quantity, stockPlannedQuantity: 0, dueDate: "2026-10-30", stages: { finish: { status: "working" } } };
  h.setJobs([job]);
  for (const [id, amount] of [["lot-A", 2], ["lot-B", 5]]) h.commit("opening", { requestId: id, expectedVersion: h.snapshot().version, productId: "26001", quantity: amount, date: "2026-10-20", note: "合成在庫", lotNo: id });
  h.commit("schedule", { requestId: "retry-schedule", expectedVersion: h.snapshot().version, jobId: job.id, jobVersion: job.version, orderQuantity: quantity, stockQuantity: quantity, shipmentMode: "split", shipDate: "2026-10-20" });
  return { h, job, lotId: h.snapshot().lots.find(lot => lot.lotNo === "lot-A").id };
}

test("a destination change requires review of the current customer and serial before a new shipment", async () => {
  const { h, job } = shipmentHarness();
  await h.ready(); await h.open("ship", { orderJobId: job.id });
  h.fields.quantity.value = "2";
  h.fields.note.value = "今回の入力";
  const updated = { ...job, customer: "最新の得意先", serialNo: "B-202", version: job.version + 1 };
  h.setJobs([updated]);
  // The original request reaches the locked workflow before a passive sync.
  await h.submit();
  assert.equal(h.snapshot().products[0].stockQuantity, 7);
  assert.match(h.get("#finished-stock-form-status").textContent, /最新の得意先.*B-202/);
  assert.equal(h.fields.customer.value, job.customer);
  await h.submit();
  assert.equal(h.snapshot().products[0].stockQuantity, 7, "reviewing the new target makes no write");
  assert.equal(h.fields.customer.value, updated.customer);
  assert.equal(h.fields.orderRef.value, updated.serialNo);
  assert.equal(h.fields.customer.readOnly, true);
  assert.equal(h.fields.orderRef.readOnly, true);
  assert.equal(h.fields.quantity.value, "2");
  assert.equal(h.fields.note.value, "今回の入力");
  await h.submit();
  const [shipment] = h.snapshot().history.filter(event => event.action === "ship");
  assert.equal(shipment.customer, updated.customer);
  assert.equal(shipment.orderRef, updated.serialNo);
  assert.equal(shipment.quantity, 2);
  assert.equal(h.snapshot().products[0].stockQuantity, 5);
});

test("a passive sync cannot apply stale order quantities from an open shipment schedule", async () => {
  const { h, job } = shipmentHarness();
  await h.ready(); await h.open("schedule", { jobId: job.id });
  h.fields.shipDate.value = "2026-10-25";
  h.commit("schedule", { requestId: "other-device", expectedVersion: h.snapshot().version, jobId: job.id, jobVersion: job.version,
    orderQuantity: 8, stockQuantity: 6, shipmentMode: "split", shipDate: "2026-10-21" });
  await h.ui.refresh({ passive: true });
  await h.submit();
  assert.equal(h.calls.mutations.length, 0);
  assert.match(h.get("#finished-stock-form-status").textContent, /注文8丁.*在庫.*6丁/);
  assert.equal(h.fields.orderQuantity.value, "5");
  assert.equal(h.fields.shipDate.value, "2026-10-25");
  await h.submit();
  assert.equal(h.calls.mutations.length, 0);
  assert.equal(h.fields.orderQuantity.value, "8");
  assert.equal(h.fields.stockQuantity.value, "6");
  assert.equal(h.fields.shipDate.value, "2026-10-25");
  await h.submit();
  assert.equal(h.calls.mutations.length, 1);
  assert.deepEqual([h.snapshot().orders[0].quantity, h.snapshot().orders[0].stockTargetQuantity, h.snapshot().orders[0].shipDate], [8, 6, "2026-10-25"]);
});

test("a shipment draft preserves its original selected product until the latest one is reviewed", async () => {
  const h = harness();
  const job = { id: "correction", version: 1, product: "Tezoe スタンツェ 直上", productCode: "26001", customer: "合成先", serialNo: "SPEC", quantity: 2, stockPlannedQuantity: 0 };
  h.setJobs([job]);
  for (const [index, productId] of ["26001", "26002"].entries()) h.commit("opening", { requestId: productId, expectedVersion: index, productId, quantity: 2, date: "2026-10-20", note: "合成" });
  await h.ready(); await h.open("ship", { orderJobId: job.id });
  h.fields.lotId.value = h.snapshot().lots.find(lot => lot.productId === job.productCode).id;
  h.setJobs([{ ...job, version: 2, productCode: "26002", product: "Tezoe スタンツェ 直下" }]);
  await h.ui.refresh({ passive: true });
  await h.submit();
  assert.equal(h.calls.mutations.length, 0);
  assert.match(h.get("#finished-stock-form-status").textContent, /26002.*直下/);
  assert.equal(h.fields.productId.value, "26001");
  await h.submit();
  assert.equal(h.fields.productId.value, "26002");
  assert.equal(h.fields.lotId.value, "");
  assert.equal(h.calls.mutations.length, 0);
  await h.submit();
  assert.equal(h.snapshot().products.find(product => product.id === "26001").stockQuantity, 2);
  assert.equal(h.snapshot().products.find(product => product.id === "26002").stockQuantity, 0);
});

test("unrelated changes can sync while a schedule is open and a lost reply keeps exactly one event", async () => {
  const { h, job } = shipmentHarness();
  await h.ready(); await h.open("schedule", { jobId: job.id });
  h.fields.shipDate.value = "2026-10-25";
  h.commit("opening", { requestId: "unrelated-opening", expectedVersion: h.snapshot().version, productId: "26002", quantity: 2, date: "2026-10-20", note: "合成別品番" });
  await h.ui.refresh({ passive: true });
  let lost = true;
  h.setMutation((action, payload) => { const result = h.commit(action, payload); if (lost) { lost = false; throw new Error("lost schedule reply"); } return result; });
  await h.submit();
  assert.equal(h.calls.mutations.length, 1);
  assert.equal(h.snapshot().orders[0].shipDate, "2026-10-25");
  job.version += 1;
  h.setJobs([job]);
  await h.ui.refresh({ passive: true });
  await h.close(); await h.open("schedule", { jobId: job.id });
  await h.submit();
  assert.deepEqual(h.calls.mutations[0], h.calls.mutations[1]);
  assert.equal(h.snapshot().history.filter(event => event.action === "schedule").length, 2);
});

for (const fullOrder of [false, true]) {
  test(`lost shipment reply preserves exhausted lot and ${fullOrder ? "fully shipped" : "remaining"} order across reopen`, async () => {
    const { h, job, lotId } = shipmentHarness(fullOrder ? 2 : 5);
    await h.ready(); await h.open("ship", { orderJobId: job.id });
    h.fields.lotId.value = lotId; h.fields.quantity.value = "2";
    let lost = true;
    h.setMutation((action, payload) => { const result = h.commit(action, payload); if (lost) { lost = false; throw new Error("lost committed shipment reply"); } return result; });
    await h.submit();
    job.version += 1; h.setJobs([job]); await h.ui.refresh();
    await h.close();
    // The order's row/button may have disappeared; reopen from the product row.
    await h.open("ship");
    assert.equal(h.fields.lotId.value, lotId);
    assert.equal(h.fields.orderJobId.value, job.id);
    assert.equal(h.fields.quantity.value, "2");
    await h.submit();
    assert.equal(h.calls.mutations[1].requestId, h.calls.mutations[0].requestId);
    assert.equal(h.calls.mutations[1].jobVersion, 7, "a committed retry must retain the submitted job version");
    assert.equal(h.snapshot().history.filter(event => event.action === "ship").length, 1);
    assert.equal(h.snapshot().products[0].stockQuantity, 5);
    assert.equal(h.snapshot().history.filter(event => event.action === "ship").reduce((sum, event) => sum + event.quantity, 0), 2);
    if (!fullOrder) {
      await h.open("ship", { orderJobId: job.id }); h.fields.quantity.value = "1";
      await h.submit();
      assert.notEqual(h.calls.mutations[2].requestId, h.calls.mutations[0].requestId);
      assert.equal(h.snapshot().history.filter(event => event.action === "ship").length, 2);
      assert.equal(h.snapshot().products[0].stockQuantity, 4);
    }
  });
}

test("shipment failure before a write retries the original content once and refreshes a rejected job version", async () => {
  const { h, job, lotId } = shipmentHarness();
  await h.ready(); await h.open("ship", { orderJobId: job.id });
  h.fields.lotId.value = lotId; h.fields.quantity.value = "2";
  let failBeforeWrite = true;
  h.setMutation((action, payload) => { if (failBeforeWrite) { failBeforeWrite = false; throw new Error("network failed before write"); } return h.commit(action, payload); });
  await h.submit(); await h.close(); await h.open("ship"); await h.submit();
  assert.equal(h.calls.mutations[0].requestId, h.calls.mutations[1].requestId);
  assert.equal(h.snapshot().history.filter(event => event.action === "ship").length, 1);
  assert.equal(h.snapshot().products[0].stockQuantity, 5);

  await h.open("ship", { orderJobId: job.id }); h.fields.quantity.value = "1";
  job.version += 1; h.setJobs([job]);
  await h.submit();
  assert.match(h.get("#finished-stock-form-status").textContent, /別の端末/);
  await h.submit();
  assert.equal(h.calls.mutations.at(-1).jobVersion, job.version);
  assert.equal(h.snapshot().history.filter(event => event.action === "ship").length, 2);
});

test("confirming a lost shipment reply after its cancellation never ships again", async () => {
  const { h, job, lotId } = shipmentHarness();
  await h.ready(); await h.open("ship", { orderJobId: job.id });
  h.fields.lotId.value = lotId; h.fields.quantity.value = "2";
  h.setMutation((action, payload) => { const result = h.commit(action, payload); if (h.calls.mutations.length === 1) throw new Error("lost reply"); return result; });
  await h.submit();
  const shipped = h.snapshot().history.find(event => event.action === "ship");
  h.commit("reverse", { requestId: "cancel-retry", expectedVersion: h.snapshot().version, eventId: shipped.id, date: "2026-10-20", note: "出荷取消" });
  await h.ui.refresh(); await h.close(); await h.open("ship"); await h.submit();
  assert.equal(h.snapshot().history.filter(event => event.action === "ship").length, 1);
  assert.equal(h.snapshot().products[0].stockQuantity, 7);
});

test("formatted Apps Script validation rejections keep shipment fields editable for correction", async () => {
  const { h, job } = shipmentHarness();
  await h.ready(); await h.open("ship", { orderJobId: job.id });
  let reject = true;
  h.setMutation((action, payload) => {
    if (reject) { reject = false; throw Object.assign(new Error("出荷数量を確認してください。"), { code: "FINISHED_STOCK_INVALID" }); }
    return h.commit(action, payload);
  });
  await h.submit();
  assert.equal(h.fields.quantity.disabled, false);
  assert.equal(h.snapshot().history.filter(event => event.action === "ship").length, 0);
  h.fields.quantity.value = "1"; await h.submit();
  assert.equal(h.snapshot().history.filter(event => event.action === "ship").length, 1);
  assert.equal(h.snapshot().products[0].stockQuantity, 6);
});

test("an unallocated scheduled shipment stays visible as pending stock demand", async () => {
  const h = harness();
  h.setJobs([{ id: "unallocated", version: 1, customer: "合成得意先", product: "Tezoe スタンツェ 直上", productCode: "26001", quantity: 3, stockPlannedQuantity: 0 }]);
  h.commit("schedule", { requestId: "unallocated-schedule", expectedVersion: 0, jobId: "unallocated", jobVersion: 1, orderQuantity: 5, stockQuantity: 2, shipmentMode: "split" });
  await h.ready();
  assert.equal(h.snapshot().orders[0].allocatedQuantity, 0);
  assert.match(h.get("#finished-stock-order-rows").innerHTML, /0<small>出荷予定残 2丁<\/small>/);
});
