(function (root) {
  "use strict";

  const labels = { ship: "出荷", receive: "入庫", adjust: "調整" };
  const presets = [1, 2, 3, 5, 10];
  const numbers = new Intl.NumberFormat("ja-JP");
  const timestamps = new Intl.DateTimeFormat("ja-JP", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tokyo" });
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
  const quantity = (count) => numbers.format(count);
  const errorMessage = (error) => String(error?.message || "再試行してください。").replace(/^(?:(?:Exception|Error|COLOR_TAIL_[A-Z_]+):\s*)+/g, "");

  function create({ api, canEdit, openDialog, closeDialog, notify }) {
    const find = (id) => root.document.getElementById(id);
    const table = find("in-house-color-tail-table");
    const dialog = find("in-house-color-tail-dialog");
    const form = find("in-house-color-tail-form");
    const quantityField = form.elements.namedItem("quantity");
    const noteField = form.elements.namedItem("note");
    const presetsField = find("in-house-color-tail-presets");
    const refreshButton = find("in-house-color-tail-refresh");
    const status = find("in-house-color-tail-status");
    const history = find("in-house-color-tail-events");
    const pending = new Set();
    const failed = new Map();
    let snapshot = null;
    let generation = 0;
    let reading = null;
    let readError = "";
    let notice = "";
    let draft = null;

    const itemFor = (id) => snapshot?.items.find((item) => item.id === id);
    const editSnapshot = () => draft ? JSON.stringify([quantityField.value, noteField.value]) : null;
    const setStatus = (element, message, tone = "") => {
      element.textContent = message;
      element.dataset.tone = tone;
    };

    function rowActions(item) {
      const locked = pending.has(item.id) || failed.has(item.id);
      const buttons = Object.entries(labels).map(([type, label]) =>
        '<button class="button button-secondary material-row-button" type="button" data-in-house-stock-action="' + type +
        '" aria-label="' + escape(item.id) + 'の' + label + '"' + (locked ? ' aria-disabled="true"' : "") +
        (type === "ship" && item.quantity === 0 && !locked ? " disabled" : "") + ">" + label + "</button>"
      ).join("");
      const recovery = failed.get(item.id);
      const recoveryLabel = recovery?.review ? "入力を確認" : "再試行";
      return '<div class="casting-row-actions">' + buttons + "</div>" +
        (pending.has(item.id) ? '<small>記録中…</small>' : "") +
        (recovery && !pending.has(item.id)
          ? '<button class="button button-secondary material-row-button in-house-color-tail-recovery" type="button" data-in-house-stock-action="recover" aria-label="' +
            escape(item.id) + 'の' + recoveryLabel + '">' + recoveryLabel + "</button>"
          : "");
    }

    function paintRows() {
      const active = root.document.activeElement;
      const focusTarget = table.contains(active) ? active : dialog._returnFocus;
      const oldButton = table.contains(focusTarget) ? focusTarget : null;
      const itemId = oldButton?.closest("tr[data-in-house-item]")?.dataset.inHouseItem;
      const action = oldButton?.dataset.inHouseStockAction;
      const groups = new Map();
      for (const item of snapshot?.items || []) {
        if (!groups.has(item.category)) groups.set(item.category, []);
        groups.get(item.category).push(item);
      }
      for (const body of [...table.tBodies]) body.remove();
      for (const [category, items] of groups) {
        table.insertAdjacentHTML("beforeend", '<tbody><tr class="in-house-color-tail-group"><th scope="rowgroup" colspan="3">' +
          escape(category) + "</th></tr>" + items.map((item) =>
          '<tr data-in-house-item="' + escape(item.id) + '"><th scope="row"><strong translate="no">' + escape(item.id) +
          "</strong><small>" + escape([item.shape, item.color, item.tip, item.size].filter(Boolean).join("／")) +
          '</small></th><td class="material-number in-house-color-tail-count"><strong>' + quantity(item.quantity) +
          "</strong></td><td>" + rowActions(item) + "</td></tr>"
        ).join("") + "</tbody>");
      }
      if (itemId && action) {
        const row = table.querySelector('[data-in-house-item="' + CSS.escape(itemId) + '"]');
        const next = row?.querySelector('[data-in-house-stock-action="' + action + '"]:not(:disabled)') ||
          row?.querySelector("[data-in-house-stock-action]:not(:disabled)") || refreshButton;
        if (oldButton === dialog._returnFocus) dialog._returnFocus = next;
        if (oldButton === active) next.focus({ preventScroll: true });
      }
    }

    function paintHistory() {
      const entries = snapshot?.history || [];
      find("in-house-color-tail-history-empty").hidden = Boolean(entries.length);
      history.closest(".material-table-wrap").hidden = !entries.length;
      history.innerHTML = entries.map((entry) =>
        "<tr><td>" + escape(timestamps.format(new Date(entry.createdAt))) + '</td><th scope="row" translate="no">' + escape(entry.itemId) +
        "</th><td>" + labels[entry.type] + '</td><td class="material-number">' + quantity(entry.before) + " → " + quantity(entry.after) +
        "</td><td>" + escape(entry.note || "—") + "<small>" + escape(entry.actor) + "</small></td></tr>"
      ).join("");
    }

    function paintStatus() {
      const blocking = readError || failed.values().next().value?.message;
      const progress = pending.size ? pending.size + "件を記録中…" : notice;
      const empty = snapshot ? "開始在庫が登録されていません。管理者に確認してください。" : "色しっぽ在庫を読み込み中…";
      setStatus(status, blocking || progress || (snapshot?.initialized ? "" : empty), blocking ? "error" : "");
    }

    function accept(incoming) {
      if (snapshot && incoming.revision < snapshot.revision) return;
      const changed = !snapshot || incoming.revision !== snapshot.revision || incoming.initialized !== snapshot.initialized;
      snapshot = incoming;
      find("in-house-color-tail-content").hidden = !snapshot.initialized;
      if (changed) {
        paintRows();
        paintHistory();
      }
    }

    function refresh({ passive = false } = {}) {
      if (reading) return reading;
      if (!canEdit()) return Promise.resolve(false);
      const version = generation;
      if (!passive) {
        readError = "";
        notice = "";
        refreshButton.disabled = true;
        paintStatus();
      }
      reading = api.getInHouseColorTailInventory().then((incoming) => {
        if (version !== generation || !canEdit()) return false;
        readError = "";
        accept(incoming);
        return true;
      }).catch((error) => {
        if (version === generation && canEdit()) readError = "色しっぽ在庫を更新できませんでした。「更新」から再試行してください。 " + errorMessage(error);
        return false;
      }).finally(() => {
        if (version !== generation) return;
        reading = null;
        refreshButton.disabled = false;
        paintStatus();
      });
      return reading;
    }

    function preview() {
      if (!draft) return;
      const before = draft.item.quantity;
      const amount = quantityField.valueAsNumber;
      const after = draft.type === "ship" ? before - amount : draft.type === "receive" ? before + amount : amount;
      const valid = quantityField.validity.valid && Number.isSafeInteger(after) && after >= 0;
      find("in-house-color-tail-preview").textContent =
        "現在庫 " + quantity(before) + "丁" + (valid ? " → 記録後 " + quantity(after) + "丁" : "");
      presetsField.querySelectorAll("button").forEach((button) => {
        button.setAttribute("aria-pressed", String(Number(button.value) === amount));
      });
    }

    function open(item, type, previous) {
      if (root.document.querySelector("dialog[open]") || table.closest("[hidden]") || !item || !canEdit()) return false;
      draft = { item, type };
      form.reset();
      quantityField.min = type === "adjust" ? "0" : "1";
      if (type === "ship") quantityField.max = String(item.quantity);
      else quantityField.removeAttribute("max");
      if (previous) {
        quantityField.value = previous.quantity;
        noteField.value = previous.note;
      }
      presetsField.hidden = type === "adjust";
      presetsField.querySelectorAll("button").forEach((button) => {
        button.disabled = type === "ship" && Number(button.value) > item.quantity;
      });
      find("in-house-color-tail-quantity-label").textContent = type === "adjust" ? "調整後の在庫数（丁）" : "数量（丁）";
      find("in-house-color-tail-dialog-title").textContent = item.id + "の" + labels[type];
      find("in-house-color-tail-submit").textContent = labels[type] + "を記録";
      setStatus(find("in-house-color-tail-form-status"), previous ? "最新の在庫を確認してから記録してください。" : "");
      preview();
      const usePresets = type !== "adjust" && root.matchMedia("(pointer: coarse)").matches;
      const focus = usePresets ? "button[value]:not(:disabled)" : '[name="quantity"]';
      openDialog(dialog, focus);
      dialog._editBaseline = editSnapshot();
      return true;
    }

    async function save(request) {
      const { itemId, type } = request;
      if (!canEdit() || pending.has(itemId)) return;
      const version = generation;
      pending.add(itemId);
      notice = "";
      paintRows();
      paintStatus();
      try {
        const incoming = await api.saveInHouseColorTailInventoryChange(request);
        if (version !== generation || !canEdit()) return;
        failed.delete(itemId);
        accept(incoming);
        notice = itemId + "の" + labels[type] + "を記録しました。";
      } catch (error) {
        if (version !== generation || !canEdit()) return;
        const review = /COLOR_TAIL_(?:STALE|INVALID|NOT_STARTED):/.test(error?.message || "");
        const message = itemId + "の" + labels[type] + "を確認してください。 " + errorMessage(error);
        failed.set(itemId, { request, review, message });
        notify?.(message, { tone: "error" });
      } finally {
        if (version === generation) {
          pending.delete(itemId);
          paintRows();
          paintStatus();
        }
      }
    }

    presetsField.insertAdjacentHTML("beforeend", presets.map((count) =>
      '<button class="button button-secondary" type="button" value="' + count + '" aria-pressed="false">' + count + "丁</button>"
    ).join(""));
    presetsField.addEventListener("click", (event) => {
      const button = event.target.closest("button[value]");
      if (!button || button.disabled) return;
      quantityField.value = button.value;
      preview();
    });
    quantityField.addEventListener("input", preview);
    table.addEventListener("click", async (event) => {
      const button = event.target.closest("button[data-in-house-stock-action]");
      const id = button?.closest("tr")?.dataset.inHouseItem;
      if (!button || !id || !canEdit() || pending.has(id)) return;
      const type = button.dataset.inHouseStockAction;
      const recovery = failed.get(id);
      if (type === "recover") {
        if (!recovery) return;
        if (!recovery.review) await save(recovery.request);
        else if (await refresh() && failed.get(id) === recovery && open(itemFor(id), recovery.request.type, recovery.request)) {
          failed.delete(id);
          paintRows();
          paintStatus();
        }
      } else if (!recovery && !button.disabled) open(itemFor(id), type);
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!draft || !canEdit() || pending.has(draft.item.id)) return;
      const amount = quantityField.valueAsNumber;
      if (!Number.isSafeInteger(amount)) {
        setStatus(find("in-house-color-tail-form-status"), "数量は整数で入力してください。", "error");
        quantityField.focus();
        return;
      }
      const request = {
        opId: root.crypto.randomUUID(),
        itemId: draft.item.id,
        type: draft.type,
        quantity: amount,
        expectedRevision: draft.item.revision,
        note: noteField.value.trim(),
      };
      void save(request);
      closeDialog(dialog, { force: true });
    });
    dialog.addEventListener("click", (event) => {
      if (event.target.closest("[data-in-house-color-tail-close]")) closeDialog(dialog);
    });
    dialog.addEventListener("close", () => {
      if (!dialog.open) { draft = null; dialog._editBaseline = null; }
    });
    refreshButton.addEventListener("click", () => void refresh());

    return {
      render() { if (!snapshot && !readError) return refresh(); },
      refresh,
      editSnapshot,
      hasUnconfirmedSave() { return [...failed.values()].some((entry) => !entry.review); },
      clear() {
        generation += 1;
        snapshot = reading = null;
        readError = notice = "";
        pending.clear();
        failed.clear();
        refreshButton.disabled = false;
        find("in-house-color-tail-content").hidden = true;
        find("in-house-color-tail-history").open = false;
        setStatus(status, "");
        paintRows();
        paintHistory();
        closeDialog(dialog, { force: true });
        form.reset();
        draft = null;
      },
    };
  }

  root.InHouseColorTailStockUI = Object.freeze({ create });
})(typeof globalThis === "object" ? globalThis : this);
