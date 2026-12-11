var IN_HOUSE_COLOR_TAIL_SHEET_ = "工程管理_色しっぽ在庫";
var IN_HOUSE_COLOR_TAIL_HEADERS_ = ["記録ID", "内容JSON"];

function getInHouseColorTailInventory() {
  requireEditorAccess_();
  var ledger = readInHouseColorTailLedger_();
  return InHouseColorTailStock.project(ledger.seed, ledger.events);
}

function saveInHouseColorTailInventoryChange(input) {
  requireEditorAccess_();
  return withDocumentLock_(function () {
    var access = requireEditorAccess_();
    var ledger = readInHouseColorTailLedger_();
    var result = InHouseColorTailStock.apply(ledger.seed, ledger.events, input, {
      actor: access.email, createdAt: new Date().toISOString(),
    });
    if (result.event) {
      ledger.sheet.appendRow(["op:" + result.event.request.opId, JSON.stringify(result.event)]);
      SpreadsheetApp.flush();
    }
    return result.snapshot;
  });
}

function readInHouseColorTailLedger_() {
  var sheet = getSpreadsheet_().getSheetByName(IN_HOUSE_COLOR_TAIL_SHEET_);
  var lastRow = sheet ? sheet.getLastRow() : 0;
  if (!lastRow) return { sheet: sheet, seed: null, events: [] };
  var rows = sheet.getRange(1, 1, lastRow, IN_HOUSE_COLOR_TAIL_HEADERS_.length).getValues();
  if (!IN_HOUSE_COLOR_TAIL_HEADERS_.every(function (header, index) { return header === rows[0][index]; })) {
    throw new Error("色しっぽ在庫の台帳の見出しが一致しません。管理者に確認してください。");
  }
  if (lastRow === 1) return { sheet: sheet, seed: null, events: [] };
  return {
    sheet: sheet,
    seed: readInHouseColorTailRow_(rows[1], 2),
    events: rows.slice(2).map(function (row, index) { return readInHouseColorTailRow_(row, index + 3); }),
  };
}

function readInHouseColorTailRow_(row, rowNumber) {
  var data;
  try { data = JSON.parse(row[1]); } catch (error) { data = null; }
  var id = rowNumber === 2 ? "開始" : data && data.request && "op:" + data.request.opId;
  if (!data || typeof data !== "object" || Array.isArray(data) || !id || row[0] !== id) {
    throw new Error("色しっぽ在庫の" + rowNumber + "行目の記録を読み取れません。管理者に確認してください。");
  }
  return data;
}
