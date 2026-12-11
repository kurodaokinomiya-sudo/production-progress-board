/* Shared by the Apps Script ledger and the local demo. */
globalThis.InHouseColorTailStock = (function () {
  "use strict";

  const historyLimit = 50;

  function invalid(message) {
    throw new Error("COLOR_TAIL_INVALID: " + message);
  }

  function identifier(value) {
    return typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
  }

  function quantity(value, minimum) {
    if (!Number.isSafeInteger(value) || value < minimum) {
      invalid("数量は" + minimum + "以上の整数で入力してください。");
    }
    return value;
  }

  function normalizeRequest(input) {
    if (!input || !["ship", "receive", "adjust"].includes(input.type)) invalid("操作の種類を確認してください。");
    if (!identifier(input.opId) || !identifier(input.itemId) ||
        (input.expectedRevision !== "" && !identifier(input.expectedRevision))) {
      invalid("品目または記録IDを確認できません。画面を更新してください。");
    }
    if (input.note != null && typeof input.note !== "string") invalid("備考を確認してください。");
    const note = (input.note ?? "").trim();
    if (note.length > 500) invalid("備考は500文字以内で入力してください。");
    return {
      opId: input.opId,
      itemId: input.itemId,
      type: input.type,
      quantity: quantity(input.quantity, input.type === "adjust" ? 0 : 1),
      expectedRevision: input.expectedRevision,
      note,
    };
  }

  function openingItems(seed) {
    if (typeof seed.sourceAsOf !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(seed.sourceAsOf)) {
      throw new Error("開始在庫の確認日を確認してください。");
    }
    const day = new Date(seed.sourceAsOf + "T00:00:00.000Z");
    if (!Number.isFinite(+day) || day.toISOString().slice(0, 10) !== seed.sourceAsOf) {
      throw new Error("開始在庫の確認日を確認してください。");
    }
    if (!Array.isArray(seed.items) || !seed.items.length) throw new Error("開始在庫の品目がありません。");
    const items = new Map();
    for (const item of seed.items) {
      const { id, category, shape, color, tip, size } = item;
      if (!identifier(id) || items.has(id) || typeof category !== "string" || !category.trim() ||
          ![shape, color, tip, size].every(field => typeof field === "string")) {
        throw new Error("開始在庫の品目が不正です。");
      }
      items.set(id, { id, category, shape, color, tip, size, quantity: quantity(item.quantity, 0), revision: "" });
    }
    return items;
  }

  function record(state, request, { actor, createdAt }) {
    if (typeof actor !== "string" || !actor.trim() || typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt))) {
      throw new Error("色しっぽ在庫の記録者・記録日時を確認できません。");
    }
    const { opId, itemId, type, quantity: amount, expectedRevision, note } = request;
    const item = state.items.get(itemId);
    if (!item) invalid("品目が見つかりません。最新の一覧を確認してください。");
    if (state.requests.has(opId)) invalid("同じ記録IDがすでに使われています。");
    if (item.revision !== expectedRevision) {
      throw new Error("COLOR_TAIL_STALE: この品目の在庫が更新されました。最新の数量を確認してから記録してください。");
    }
    const before = item.quantity;
    let after = amount;
    if (type === "ship") {
      if (amount > before) invalid("在庫が不足しています。出荷数を確認してください。");
      after = before - amount;
    } else if (type === "receive") {
      after = quantity(before + amount, 1);
    }
    item.quantity = after;
    item.revision = opId;
    state.requests.set(opId, request);
    state.history.push({ opId, itemId, type, quantity: amount, before, after, note, createdAt, actor });
  }

  function replay(seed, events) {
    if (!Array.isArray(events) || (!seed && events.length)) {
      throw new Error("色しっぽ在庫の台帳を読み取れません。管理者に確認してください。");
    }
    let items;
    try {
      items = seed ? openingItems(seed) : new Map();
    } catch (error) {
      throw new Error("色しっぽ在庫の開始記録を読み取れません。管理者に確認してください。");
    }
    const state = { items, requests: new Map(), history: [] };
    events.forEach((event, index) => {
      try {
        record(state, normalizeRequest(event.request), event);
      } catch (error) {
        throw new Error("色しっぽ在庫の" + (index + 3) + "行目の記録を読み取れません。管理者に確認してください。");
      }
    });
    return state;
  }

  function snapshot(seed, state) {
    return {
      initialized: Boolean(seed),
      sourceAsOf: seed ? seed.sourceAsOf : "",
      revision: state.requests.size,
      items: Array.from(state.items.values()),
      history: state.history.slice(-historyLimit).reverse(),
    };
  }

  function project(seed, events) {
    return snapshot(seed, replay(seed, events));
  }

  function apply(seed, events, input, metadata) {
    const state = replay(seed, events);
    if (!seed) throw new Error("COLOR_TAIL_NOT_STARTED: 色しっぽ在庫の開始在庫が未登録です。管理者に確認してください。");
    const request = normalizeRequest(input);
    const existing = state.requests.get(request.opId);
    if (existing) {
      if (JSON.stringify(existing) !== JSON.stringify(request)) invalid("同じ記録IDに異なる内容を保存できません。");
      return { event: null, snapshot: snapshot(seed, state) };
    }
    const { actor, createdAt } = metadata;
    const event = { request, actor, createdAt };
    record(state, request, event);
    return { event, snapshot: snapshot(seed, state) };
  }

  return Object.freeze({ project, apply });
})();
