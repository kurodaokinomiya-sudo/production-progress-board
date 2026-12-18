var COLOR_TAIL_STOCK_SHEET_ = "工程管理_色しっぽ・パイプ在庫";
var COLOR_TAIL_STOCK_HEADERS_ = ["記録ID", "内容JSON"];
var COLOR_TAIL_STOCK_OPENING_ = "開始";

function getColorTailInventory(input) {
  requireAppAccess_();
  var ledger = readColorTailStockLedger_();
  return ColorTailStock.project(ledger.opening, ledger.events, input ? input.opId : undefined);
}

function startColorTailInventory(input) {
  requireOwnerAccess_();
  return withDocumentLock_(function () {
    var access = requireOwnerAccess_();
    var ledger = readColorTailStockLedger_();
    var opening = ColorTailStock.openingRecord(input && input.quantities, {
      createdAt: new Date().toISOString(), actor: access.email,
    }, ledger.opening);
    if (ledger.opening) return ColorTailStock.project(opening, ledger.events);

    var snapshot = ColorTailStock.project(opening, []);
    var sheet = ensureSheet_(getSpreadsheet_(), COLOR_TAIL_STOCK_SHEET_, COLOR_TAIL_STOCK_HEADERS_);
    appendColorTailStockRow_(sheet, COLOR_TAIL_STOCK_OPENING_, opening);
    return snapshot;
  });
}

function saveColorTailInventoryChange(input) {
  requireWorkerAccess_();
  return withDocumentLock_(function () {
    var access = requireWorkerAccess_();
    var ledger = readColorTailStockLedger_();
    var result = ColorTailStock.apply(ledger.opening, ledger.events, input, {
      createdAt: new Date().toISOString(), actor: access.email,
    });
    if (result.event) appendColorTailStockRow_(ledger.sheet, "op:" + result.event.request.opId, result.event);
    return result.snapshot;
  });
}

function readColorTailStockLedger_() {
  var sheet = getSpreadsheet_().getSheetByName(COLOR_TAIL_STOCK_SHEET_);
  var lastRow = sheet ? sheet.getLastRow() : 0;
  if (!lastRow) return { sheet: sheet, opening: null, events: [] };
  var rows = sheet.getRange(1, 1, lastRow, COLOR_TAIL_STOCK_HEADERS_.length).getValues();
  if (!COLOR_TAIL_STOCK_HEADERS_.every(function (header, index) { return rows[0][index] === header; })) {
    throw new Error("色しっぽ・パイプ在庫の見出しが一致しません。管理者に確認してください。");
  }
  if (lastRow === 1) return { sheet: sheet, opening: null, events: [] };
  return {
    sheet: sheet,
    opening: readColorTailStockRow_(rows[1], 2, COLOR_TAIL_STOCK_OPENING_),
    events: rows.slice(2).map(function (row, index) { return readColorTailStockRow_(row, index + 3); }),
  };
}

function readColorTailStockRow_(row, rowNumber, openingId) {
  var data;
  try { data = JSON.parse(row[1]); } catch (error) { data = null; }
  var id = openingId || (data && data.request && typeof data.request.opId === "string" ? "op:" + data.request.opId : "");
  if (!data || typeof data !== "object" || !id || row[0] !== id || !Number.isFinite(Date.parse(data.createdAt)) || typeof data.actor !== "string") {
    throw new Error("色しっぽ・パイプ在庫の" + rowNumber + "行目を読み取れません。管理者に確認してください。");
  }
  return data;
}

function appendColorTailStockRow_(sheet, id, data) {
  sheet.appendRow([id, JSON.stringify(data)]);
  SpreadsheetApp.flush();
}
