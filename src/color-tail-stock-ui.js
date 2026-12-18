(function (root) {
  "use strict";

  const labels = { use: "使用", order: "発注", receive: "入庫", adjust: "調整", opening: "開始在庫" };
  const lowStockGroups = new Set(["aluminum", "grip"]);
  const numbers = new Intl.NumberFormat("ja-JP");
  const dates = new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeZone: "Asia/Tokyo" });
  const quantityLabel = (quantity) => quantity == null ? "—" : numbers.format(quantity) + "個";
  const dateLabel = (value) => value ? dates.format(new Date(value)) : "—";
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
  const itemLabel = (item) => [item.name, item.detail].filter(Boolean).join("・");
  const isDomainError = (error) => /COLOR_TAIL_STOCK_(?:INVALID|CHANGED)\b/.test(String(error?.message || ""));
  const errorDetail = (error) => String(error?.message || "").replace(/^.*?COLOR_TAIL_STOCK_(?:INVALID|CHANGED):\s*/, "").trim();
  const input = (label, name, type, value, attributes = "") => `<label class="field"><span>${escape(label)}</span>` +
    `<input name="${escape(name)}" type="${type}" value="${escape(value)}" autocomplete="off" ${attributes}></label>`;
  const quantityInput = (label, name, min) => input(label, name, "number", "",
    `required min="${min}" max="${Number.MAX_SAFE_INTEGER}" step="1" inputmode="numeric"`);

  function create({ api, today, canUse, canRecord, canStart, openDialog, closeDialog }) {
    const doc = root.document;
    const find = (id) => doc.getElementById(id);
    const panel = doc.querySelector("[data-view-panel='colorTailStock']");
    const content = find("color-tail-stock-content");
    const panelStatus = find("color-tail-stock-status");
    const dialog = find("color-tail-stock-dialog");
    const form = find("color-tail-stock-form");
    const modalContent = find("color-tail-dialog-content");
    const modalStatus = find("color-tail-dialog-status");
    const submit = find("color-tail-submit");
    const startButton = panel.querySelector('[data-color-tail-action="start"]');
    const historyButton = panel.querySelector('[data-color-tail-action="history"]');
    let snapshot = null;
    let read = null;
    let readFailed = false;
    let generation = 0;
    let draft = null;

    const field = (name) => form.elements.namedItem(name);
    const itemFor = (id) => snapshot?.items.find((item) => item.id === id);
    const groupFor = (item) => root.ColorTailStock.GROUPS.find((group) => group.id === item.group);
    const fullItemLabel = (item) => `${groupFor(item).label}・${itemLabel(item)}`;
    const actionAvailable = (item, type) => item && (type !== "order" || !item.order) && (type !== "receive" || Boolean(item.order));
    const isCloseBlocked = () => Boolean(draft?.busy || draft?.retry);

    function setStatus(element, message = "", tone = "") {
      element.textContent = message;
      element.dataset.tone = tone;
    }

    function updateHeader() {
      startButton.hidden = !snapshot || snapshot.initialized || !canStart();
      historyButton.hidden = !snapshot?.initialized;
    }

    function rowAction(item, type) {
      const slot = type === "order" || type === "receive" ? "procurement" : type;
      return `<button type="button" class="button button-secondary" data-color-tail-action="${type}" data-color-tail-slot="${slot}" ` +
        `data-part-id="${escape(item.id)}" aria-label="${escape(labels[type] + ' ' + fullItemLabel(item))}"` +
        `${type === "use" && item.quantity === 0 ? " disabled" : ""}>${labels[type]}</button>`;
    }

    function rowMarkup(item, initialized) {
      const order = item.order;
      const lowStock = initialized && lowStockGroups.has(item.group) && item.quantity <= 5;
      const orderStatus = order ? `<span class="casting-ordered">発注残 ${quantityLabel(order.remaining)}</span>` +
        `<small>発注 ${dateLabel(order.date)}・${quantityLabel(order.quantity)}</small>` +
        `<small>入荷予定 ${order.dueDate ? dateLabel(order.dueDate) : "未定"}</small>` :
        lowStock ? '<span class="color-tail-restock">発注を検討</span>' : "";
      return `<tr role="row"><th scope="row" role="rowheader" class="casting-name">` +
        `${item.color ? `<span class="color-tail-swatch" data-color="${escape(item.color)}" aria-hidden="true"></span>` : ""}` +
        `${escape(item.name)}${item.detail ? `<small>${escape(item.detail)}</small>` : ""}</th>` +
        `<td role="cell" class="material-number casting-floor material-stock-value"><span class="casting-floor-label" aria-hidden="true">現在庫</span>` +
        `<strong>${quantityLabel(item.quantity)}</strong></td><td role="cell" class="casting-statuses">${orderStatus}</td>` +
        (initialized && canRecord() ? `<td role="cell" class="casting-row-action"><div class="casting-row-actions">` +
          `${rowAction(item, "use")}${rowAction(item, order ? "receive" : "order")}${rowAction(item, "adjust")}</div></td>` : "") + "</tr>";
    }

    function renderSnapshot() {
      updateHeader();
      content.hidden = !snapshot;
      if (!snapshot) { content.replaceChildren(); return; }
      const { initialized, items } = snapshot;
      const editable = initialized && canRecord();
      const active = doc.activeElement;
      const returnFocus = dialog._returnFocus;
      const restoreActive = content.contains(active) && active.dataset.colorTailSlot;
      const replacement = (target) => {
        const rowButtons = [...content.querySelectorAll("[data-color-tail-slot]:not(:disabled)")].filter((element) => element.dataset.partId === target.dataset.partId);
        return rowButtons.find((element) => element.dataset.colorTailSlot === target.dataset.colorTailSlot) || rowButtons[0] ||
          panel.querySelector('[data-color-tail-action="refresh"]');
      };
      const groups = root.ColorTailStock.GROUPS.map(({ id, label }) => {
        const groupItems = items.filter((item) => item.group === id);
        return `<tbody role="rowgroup"><tr class="color-tail-group-heading" role="row">` +
          `<th scope="rowgroup" role="rowheader" colspan="${editable ? 4 : 3}">${escape(label)}</th></tr>` +
          groupItems.map((item) => rowMarkup(item, initialized)).join("") + "</tbody>";
      });
      content.innerHTML = (initialized ? "" : '<p class="casting-source">所有者が開始在庫を登録すると、在庫の操作を記録できます。</p>') +
        '<div class="material-table-wrap casting-table-wrap"><table class="material-table casting-table color-tail-table" role="table" aria-label="色しっぽ・パイプの在庫一覧">' +
        '<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">品目</th><th scope="col" role="columnheader" class="material-number">現在庫</th>' +
        '<th scope="col" role="columnheader">発注状況</th>' + (editable ? '<th scope="col" role="columnheader">操作</th>' : "") +
        `</tr></thead>${groups.join("")}</table></div>`;
      if (restoreActive) replacement(active).focus({ preventScroll: true });
      if (returnFocus?.dataset.colorTailSlot && !returnFocus.isConnected) {
        dialog._returnFocus = replacement(returnFocus);
      } else if (returnFocus === startButton && startButton.hidden) {
        dialog._returnFocus = historyButton;
      }
    }

    function accept(next) {
      if (!next || !Array.isArray(next.items) || !Array.isArray(next.history) || !Number.isInteger(next.revision)) {
        throw new Error("在庫の読み込み結果を確認できません。更新してください。");
      }
      if (!snapshot || next.revision > snapshot.revision) {
        snapshot = next;
        renderSnapshot();
      }
    }

    async function refresh({ passive = false } = {}) {
      if (!canUse()) return null;
      const currentGeneration = generation;
      if (!read) {
        read = Promise.resolve().then(() => api.getColorTailInventory()).then((result) => {
          if (generation !== currentGeneration || !canUse()) return null;
          accept(result);
          return snapshot;
        }).finally(() => {
          if (generation === currentGeneration) read = null;
        });
      }
      if (!snapshot || !passive) setStatus(panelStatus, "在庫を読み込み中…", "pending");
      try {
        const result = await read;
        if (generation !== currentGeneration || !canUse()) return null;
        readFailed = false;
        if (panelStatus.dataset.tone !== "success" || !passive) setStatus(panelStatus);
        return result;
      } catch {
        if (generation !== currentGeneration || !canUse()) return null;
        readFailed = true;
        setStatus(panelStatus, "在庫を更新できませんでした。「更新」で再試行してください。", "error");
        return null;
      }
    }

    function render() {
      if (!canUse()) return;
      if (!snapshot && !read && !readFailed) void refresh();
      updateHeader();
    }

    function editSnapshot() {
      if (!draft) return null;
      return JSON.stringify([...form.elements].filter((element) => element.name).map((element) =>
        [element.name, element.type === "checkbox" ? element.checked : element.value]));
    }

    function show(title, markup, nextDraft = null) {
      draft = nextDraft;
      find("color-tail-dialog-title").textContent = title;
      modalContent.innerHTML = markup;
      submit.hidden = !draft;
      updateEditor();
      setStatus(modalStatus);
      dialog._editBaseline = editSnapshot();
      openDialog(dialog, draft?.type === "opening" ? ".dialog-header button" : "");
    }

    function showOpening() {
      const items = snapshot.items;
      const fields = root.ColorTailStock.GROUPS.map(({ id, label }) => `<fieldset class="color-tail-opening-group">` +
        `<legend>${escape(label)}</legend><div class="color-tail-form-grid">` +
        items.filter((item) => item.group === id).map((item) => quantityInput(itemLabel(item), item.id, 0)).join("") +
        "</div></fieldset>");
      show("在庫の管理を開始", '<p class="casting-entry-summary">各品目の実在庫（個）を入力してください。在庫がない品目には0を入力します。</p>' + fields.join(""),
        { type: "opening", items });
    }

    function showEntry(item, type) {
      const countLabel = { use: "使用数（個）", order: "発注数（個）", receive: "入庫数（個）", adjust: "調整後の実在庫（個）" }[type];
      const defaultQuantity = quantityInput(countLabel, "quantity", type === "adjust" ? 0 : 1);
      const dateLabel = { use: "使用日", order: "発注日", receive: "入庫日", adjust: "調整日" }[type];
      const date = input(dateLabel, "date", "date", today(), "required");
      const due = type === "order" ? input("入荷予定日（任意）", "dueDate", "date", "") : "";
      const presets = type === "adjust" ? "" : '<fieldset class="casting-presets"><legend>数量を選ぶ</legend>' +
        [1, 5, 10].map((amount) => `<button type="button" class="button button-secondary" data-color-tail-action="preset" data-quantity="${amount}" ` +
          `aria-pressed="false">${quantityLabel(amount)}</button>`).join("") + '</fieldset>';
      const warning = type === "receive" ? '<label class="casting-over-receipt color-tail-confirm" id="color-tail-receipt-confirm" hidden>' +
        '<input type="checkbox" name="confirmExcess"><span id="color-tail-excess-text"></span></label>' : "";
      show(labels[type] + "を記録", `<p class="color-tail-dialog-part">${escape(fullItemLabel(item))}</p>${presets}` +
        `<div class="color-tail-form-grid">${defaultQuantity}${date}${due}<label class="field casting-note-field"><span>備考（任意）</span>` +
        '<textarea autocomplete="off" name="note" maxlength="500" rows="2"></textarea></label></div>' +
        '<p class="casting-entry-summary" id="color-tail-preview"></p>' + warning, { type, item });
    }

    function showHistory() {
      const history = snapshot.history.map((entry) => {
        const item = itemFor(entry.partId);
        const label = item ? fullItemLabel(item) : entry.partId;
        const balance = entry.type === "order" ? "" : "在庫 " + quantityLabel(entry.before) + " → " + quantityLabel(entry.after);
        const remainder = entry.orderRemaining == null ? "" : "発注残 " + quantityLabel(entry.orderRemaining);
        const detail = [balance, remainder].filter(Boolean).join(" ／ ");
        return `<li><div><strong>${escape(labels[entry.type] || "在庫変更")} ${quantityLabel(entry.quantity)}</strong> ` +
          `${escape(label)}<small>${dateLabel(entry.date)}${entry.actor ? " ／ " + escape(entry.actor) : ""}</small>` +
          `${detail ? `<small>${detail}</small>` : ""}${entry.note ? `<small class="casting-note">${escape(entry.note)}</small>` : ""}</div></li>`;
      });
      show("色しっぽ・パイプ在庫の履歴", history.length ? `<ol class="casting-event-list">${history.join("")}</ol>` : "<p>在庫操作の記録はまだありません。</p>");
    }

    function updatePreview(event) {
      if (!draft?.item) return;
      const { type, item } = draft;
      const quantity = field("quantity");
      const number = quantity.valueAsNumber;
      const valid = quantity.value !== "" && Number.isSafeInteger(number) && number >= (type === "adjust" ? 0 : 1);
      const remaining = item.order?.remaining;
      const after = type === "use" ? item.quantity - number : type === "receive" ? item.quantity + number : number;
      const excessiveUse = type === "use" && valid && after < 0;
      const excessiveTotal = type === "receive" && valid && !Number.isSafeInteger(after);
      quantity.setCustomValidity(excessiveUse ? "使用数が現在庫を超えています。" : excessiveTotal ? "入庫後の在庫が登録可能な数量を超えます。" : "");
      const date = field("date");
      date.setCustomValidity(type === "receive" && item.order && date.value && date.value < item.order.date ? "発注日以降の日付を入力してください。" : "");
      const dueDate = field("dueDate");
      if (dueDate) dueDate.setCustomValidity(dueDate.value && date.value && dueDate.value < date.value ? "発注日以降の日付を入力してください。" : "");
      const preview = [`現在庫 ${quantityLabel(item.quantity)}`];
      if (type !== "order" && valid && !excessiveUse && !excessiveTotal) preview[0] += ` → ${quantityLabel(after)}`;
      if (remaining != null) {
        const base = `発注残 ${quantityLabel(remaining)}`;
        preview.push(type === "receive" && valid ? base + ` → ${quantityLabel(Math.max(0, remaining - number))}` : base);
      }
      find("color-tail-preview").textContent = preview.join(" ／ ");
      modalContent.querySelectorAll('[data-color-tail-action="preset"]').forEach((button) => {
        button.setAttribute("aria-pressed", String(valid && Number(button.dataset.quantity) === number));
      });
      if (type === "receive") {
        const excess = valid && remaining != null && number > remaining;
        const confirmation = field("confirmExcess");
        if (!excess || event?.target === quantity) confirmation.checked = false;
        confirmation.required = excess;
        find("color-tail-receipt-confirm").hidden = !excess;
        if (excess) find("color-tail-excess-text").textContent = `発注残を${quantityLabel(number - remaining)}超えます。実入庫${quantityLabel(number)}の全数を記録します。`;
      }
    }

    function updateEditor() {
      const blocked = isCloseBlocked();
      for (const element of form.elements) {
        if (element.dataset.colorTailAction === "close") element.disabled = blocked;
        else if (element.name || element.dataset.colorTailAction === "preset") element.disabled = blocked || Boolean(draft?.unavailable);
      }
      submit.disabled = Boolean(draft?.busy || draft?.unavailable);
      submit.formNoValidate = Boolean(draft?.reload || draft?.retry);
      submit.dataset.state = draft?.busy ? "loading" : "";
      if (!draft) return;
      submit.textContent = draft.busy ? "処理中…" : draft.retry ? "同じ内容で再試行" : draft.reload ? "最新の在庫を確認" :
        draft.type === "opening" ? "開始在庫を登録" : labels[draft.type] + "を記録";
      updatePreview();
    }

    function requestFor(current) {
      if (current.type === "opening") {
        return { quantities: Object.fromEntries(current.items.map((item) => [item.id, field(item.id).valueAsNumber])) };
      }
      const request = {
        opId: root.crypto.randomUUID(), partId: current.item.id, type: current.type,
        quantity: field("quantity").valueAsNumber, date: field("date").value,
        note: field("note").value.trim(), expectedRevision: current.item.revision,
      };
      if (current.type === "order") request.dueDate = field("dueDate").value;
      if (current.type === "receive" && field("confirmExcess").checked) request.confirmExcess = true;
      return request;
    }

    async function reloadDraft(current, isCurrent) {
      // Finish an older coalesced read before requesting the state after a rejected write.
      if (read) { try { await read; } catch { /* Request the latest state below. */ } }
      if (!isCurrent()) return;
      const latest = await refresh({ passive: true });
      if (!isCurrent()) return;
      if (!latest) {
        setStatus(modalStatus, "最新の在庫を確認できませんでした。再度確認してください。", "error");
        return;
      }
      const detail = current.reload;
      current.reload = "";
      if (current.type === "opening") {
        current.unavailable = latest.initialized;
      } else {
        const item = itemFor(current.item.id);
        const differentOrder = current.type === "receive" && item?.order?.id !== current.item.order.id;
        current.unavailable = !actionAvailable(item, current.type) || differentOrder;
        if (item) current.item = item;
        if (current.type === "receive") field("confirmExcess").checked = false;
      }
      setStatus(modalStatus, current.unavailable ? `${detail} 一覧を確認してください。`
        : `${detail} 最新の在庫を反映しました。内容を確認してください。`, "error");
    }

    async function save(event) {
      event.preventDefault();
      const current = draft;
      if (!current || current.busy || current.unavailable || !canRecord() || (current.type === "opening" && !canStart())) return;
      const currentGeneration = generation;
      const isCurrent = () => generation === currentGeneration && draft === current && dialog.open && canRecord();
      const opening = current.type === "opening";
      // A rejected save may leave invalid edits in the form. Refresh remains available before validation.
      const request = current.reload ? null : current.retry || requestFor(current);
      current.busy = true;
      setStatus(modalStatus, current.reload ? "最新の在庫を確認中…" : "在庫を保存中…", "pending");
      updateEditor();
      const finish = (result) => {
        accept(result);
        closeDialog(dialog, { force: true });
        setStatus(panelStatus, opening ? "在庫の管理を開始しました。" : labels[current.type] + "を記録しました。", "success");
      };
      try {
        if (current.reload) { await reloadDraft(current, isCurrent); return; }
        const result = opening ? await api.startColorTailInventory(request) : await api.saveColorTailInventoryChange(request);
        if (isCurrent()) finish(result);
      } catch (error) {
        if (!isCurrent()) return;
        if (isDomainError(error)) {
          current.retry = null;
          current.reload = errorDetail(error) || "在庫を保存できませんでした。";
          await reloadDraft(current, isCurrent);
          return;
        }
        current.retry = request;
        if (!opening && request) {
          try {
            const result = await api.getColorTailInventory({ opId: request.opId });
            if (!isCurrent()) return;
            if (result?.operationRecorded === true) { finish(result); return; }
            accept(result);
          } catch { /* Keep the exact request for retry when the save result is unknown. */ }
        }
        if (isCurrent()) setStatus(modalStatus, "保存結果を確認できませんでした。「同じ内容で再試行」で確認してください。", "error");
      } finally {
        current.busy = false;
        if (isCurrent()) {
          updateEditor();
          if (current.retry || current.reload) submit.focus({ preventScroll: true });
        }
      }
    }

    function click(event) {
      const target = event.target.closest("[data-color-tail-action]");
      if (!target || !canUse()) return;
      const { colorTailAction: action, partId } = target.dataset;
      if (action === "close") { if (!isCloseBlocked()) closeDialog(dialog); return; }
      if (action === "preset" && draft?.item && !isCloseBlocked()) {
        const quantity = field("quantity");
        quantity.value = target.dataset.quantity;
        updatePreview({ target: quantity });
        return;
      }
      if (action === "refresh") { void refresh(); return; }
      if (!snapshot) return;
      if (action === "start" && !snapshot.initialized && canStart()) { showOpening(); return; }
      if (!snapshot.initialized) return;
      if (action === "history") { showHistory(); return; }
      if (!canRecord()) return;
      const item = itemFor(partId);
      if (Object.hasOwn(labels, action) && actionAvailable(item, action)) showEntry(item, action);
    }

    panel.addEventListener("click", click);
    dialog.addEventListener("click", click);
    dialog.addEventListener("close", () => { if (!dialog.open) draft = null; });
    form.addEventListener("submit", save);
    form.addEventListener("input", updatePreview);

    return {
      render, refresh, editSnapshot, isCloseBlocked,
      clear() {
        generation += 1;
        snapshot = null;
        read = null;
        readFailed = false;
        draft = null;
        dialog._editBaseline = null;
        modalContent.replaceChildren();
        setStatus(panelStatus);
        setStatus(modalStatus);
        if (dialog.open) closeDialog(dialog, { force: true });
        renderSnapshot();
      },
    };
  }

  root.ColorTailStockUI = { create };
})(globalThis);
