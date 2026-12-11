/* Shared by Apps Script and the local demo. Live counts are stored in the inventory ledger. */
globalThis.ColorTailStock = (function () {
  "use strict";

  const GROUPS = [
    { id: "aluminum", label: "色しっぽアルミ（鋭匙・ケリソン共通）" },
    { id: "grip", label: "パイプ グリ用" },
    { id: "sharp", label: "パイプ材料・鋭匙" },
    { id: "kerrison", label: "パイプ材料・ケリソン" },
    { id: "shared", label: "パイプ材料・共有" },
  ];
  // Match the aluminum and pipe sections of the inventory workbook.
  const PARTS = [
    { id: "aluminum-red", group: "aluminum", name: "赤", detail: "2 mm", color: "red" },
    { id: "aluminum-blue", group: "aluminum", name: "青", detail: "3 mm", color: "blue" },
    { id: "aluminum-orange", group: "aluminum", name: "オレンジ", detail: "4 mm", color: "orange" },
    { id: "aluminum-green", group: "aluminum", name: "緑", detail: "5 mm", color: "green" },
    { id: "aluminum-purple", group: "aluminum", name: "紫", detail: "1 mm・6 mm", color: "purple" },
    { id: "grip-blue", group: "grip", name: "青", detail: "3 mm", color: "blue" },
    { id: "grip-orange", group: "grip", name: "オレンジ", detail: "4 mm", color: "orange" },
    { id: "sharp-upper-tip", group: "sharp", name: "先端上部①" },
    { id: "sharp-lower-tip", group: "sharp", name: "先端下部②" },
    { id: "sharp-cover", group: "sharp", name: "カブセ③（グリワルト）", detail: "リングハンドル" },
    { id: "sharp-color-tail", group: "sharp", name: "色しっぽ部品" },
    { id: "kerrison-upper-tip", group: "kerrison", name: "先端上部①" },
    { id: "kerrison-lower-tip", group: "kerrison", name: "先端下部②" },
    { id: "kerrison-cover", group: "kerrison", name: "カブセ③（コッドマン）", detail: "グリップハンドル" },
    { id: "shared-fastener", group: "shared", name: "固定部品④" },
  ];
  const ACTIONS = ["use", "order", "receive", "adjust"];
  const HISTORY_LIMIT = 150;

  function fail(message) {
    throw new Error("COLOR_TAIL_STOCK_INVALID: " + message);
  }

  function count(value, minimum = 0) {
    if (!Number.isSafeInteger(value) || value < minimum) fail("数量は" + minimum + "以上の整数で入力してください。");
    return value;
  }

  function validDate(value, label) {
    const parsed = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith("0000")
      ? new Date(value + "T00:00:00.000Z") : null;
    if (!parsed || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) {
      fail(label + "を正しく入力してください。");
    }
    return value;
  }

  function operationId(value) {
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]{8,100}$/.test(value)) fail("記録IDを確認できません。画面を更新してください。");
    return value;
  }

  function openingRecord(quantities, metadata, existing = null) {
    if (!quantities || Object.keys(quantities).length !== PARTS.length || !PARTS.every(({ id }) => Object.prototype.hasOwnProperty.call(quantities, id))) {
      fail("すべての品目の開始在庫を入力してください。");
    }
    const normalized = Object.fromEntries(PARTS.map(({ id }) => [id, count(quantities[id])]));
    if (existing && PARTS.some(({ id }) => existing.quantities[id] !== normalized[id])) {
      throw new Error("COLOR_TAIL_STOCK_CHANGED: 別の画面で開始在庫が登録されました。登録済みの在庫を確認してください。");
    }
    return existing || { createdAt: metadata.createdAt, actor: metadata.actor, quantities: normalized };
  }

  function normalize(input) {
    if (!input || !ACTIONS.includes(input.type)) fail("操作の種類を確認してください。");
    const date = validDate(input.date, input.type === "order" ? "発注日" : input.type === "receive" ? "入庫日" : "作業日");
    const note = typeof input.note === "string" ? input.note.trim() : "";
    if (note.length > 500) fail("備考は500文字以内で入力してください。");
    const request = {
      opId: operationId(input.opId), partId: input.partId, type: input.type,
      quantity: count(input.quantity, input.type === "adjust" ? 0 : 1), date, note,
      expectedRevision: input.expectedRevision === "" ? "" : operationId(input.expectedRevision),
    };
    if (request.type === "order") {
      request.dueDate = input.dueDate ? validDate(input.dueDate, "入荷予定日") : "";
      if (request.dueDate && request.dueDate < date) fail("入荷予定日は発注日以降にしてください。");
    }
    if (request.type === "receive") request.confirmExcess = input.confirmExcess === true;
    return request;
  }

  function record(state, event) {
    const request = normalize(event.request);
    const { opId, partId, type, quantity, date, note, expectedRevision } = request;
    const item = state.items.get(partId);
    if (!item) fail("品目を確認してください。");
    if (state.requests.has(opId)) fail("記録IDが重複しています。管理者に確認してください。");
    if (item.revision !== expectedRevision) {
      throw new Error("COLOR_TAIL_STOCK_CHANGED: この品目が更新されました。最新の在庫・発注残を確認してください。");
    }

    const before = item.quantity;
    let after = before;
    let order = item.order;
    switch (type) {
      case "use":
        if (quantity > before) fail("在庫が不足しています。使用数を確認してください。");
        after -= quantity;
        break;
      case "order":
        if (order) fail("入荷待ちの発注があります。発注残を確認してください。");
        order = { id: opId, quantity, remaining: quantity, date, dueDate: request.dueDate };
        break;
      case "receive": {
        if (!order) fail("入荷待ちの発注がありません。画面を更新してください。");
        if (date < order.date) fail("入庫日は発注日以降にしてください。");
        if (quantity > order.remaining && !request.confirmExcess) fail("入庫数が発注残を超えています。実際の入庫数を確認してください。");
        after = count(before + quantity);
        const remaining = order.remaining - quantity;
        order = remaining > 0 ? { ...order, remaining } : null;
        break;
      }
      case "adjust":
        after = quantity;
        break;
    }
    Object.assign(item, { quantity: after, order, revision: opId });
    state.requests.set(opId, request);
    state.history.push({ id: opId, partId, type, date, quantity, before, after, note, orderRemaining: order?.remaining ?? 0, actor: event.actor, createdAt: event.createdAt });
  }

  function replay(opening, events) {
    const seed = opening ? openingRecord(opening.quantities, opening) : null;
    const items = new Map(PARTS.map(part => [part.id, {
      detail: "", color: "", ...part, quantity: seed ? seed.quantities[part.id] : null, revision: "", order: null,
    }]));
    const state = { seed, items, requests: new Map(), history: [] };
    for (const event of events) record(state, event);
    return state;
  }

  function view(state) {
    return {
      initialized: Boolean(state.seed),
      opening: state.seed ? { createdAt: state.seed.createdAt, actor: state.seed.actor } : null,
      items: [...state.items.values()],
      history: state.history.slice(-HISTORY_LIMIT).reverse(),
      revision: state.seed ? state.history.length + 1 : 0,
    };
  }

  function project(opening, events, opId) {
    const state = replay(opening, events);
    const snapshot = view(state);
    if (opId !== undefined) snapshot.operationRecorded = state.requests.has(operationId(opId));
    return snapshot;
  }

  function apply(opening, events, input, metadata) {
    if (!opening) fail("所有者が開始在庫を登録すると記録できます。");
    const state = replay(opening, events);
    const request = normalize(input);
    const existing = state.requests.get(request.opId);
    if (existing) {
      if (JSON.stringify(existing) !== JSON.stringify(request)) fail("同じ記録IDに異なる内容を保存できません。入力を確認してください。");
      return { event: null, snapshot: view(state) };
    }
    const event = { request, createdAt: metadata.createdAt, actor: metadata.actor };
    record(state, event);
    return { event, snapshot: view(state) };
  }

  return Object.freeze({ GROUPS, openingRecord, project, apply });
})();
