var FINISHED_STOCK_HEADERS_ = Object.freeze(["id", "requestId", "action", "date", "eventJson"]);

function ensureFinishedStockSheet_() {
  return ensureSheet_(getSpreadsheet_(), APP.SHEETS.FINISHED_STOCK, FINISHED_STOCK_HEADERS_);
}

function readFinishedStockEventsIfPresent_() {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.FINISHED_STOCK);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var header = sheet.getRange(1, 1, 1, FINISHED_STOCK_HEADERS_.length).getDisplayValues()[0];
  if (!FINISHED_STOCK_HEADERS_.every(function (name, index) { return header[index] === name; })) {
    throw new Error("Tezoe完成品在庫の履歴シート見出しが不正です。管理者に確認してください。");
  }
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, FINISHED_STOCK_HEADERS_.length).getValues();
  return rows.filter(function (row) { return row.some(function (cell) { return cell !== ""; }); }).map(function (row) {
    try { return JSON.parse(String(row[4] || "")); }
    catch (error) { throw new Error("Tezoe完成品在庫の履歴を読み取れません。管理者に確認してください。"); }
  });
}

function jobsWithCompletedShipmentQuantities_(jobs, stockEvents) {
  if (typeof FinishedStock === "undefined" || typeof FinishedStockOrders === "undefined") return jobs;
  function needsHistory(job) {
    return !job.archived && job.shippingStatus === "shipped" && !FinishedStockOrders.isStockOnly(job) &&
      (job.completionKind === "stock_fulfillment" || FinishedStock.needsJobValidation(job));
  }
  if (!jobs.some(needsHistory)) return jobs;
  var events;
  try { events = stockEvents || readFinishedStockEventsIfPresent_(); }
  catch (error) {
    // Keep the jobs available if the stock history cannot be read.
    return jobs.map(function(job) { return needsHistory(job) ? Object.assign({}, job, { customerShipmentQuantity: null }) : job; });
  }
  return FinishedStockOrders.withCompletedShipmentQuantities(jobs, events);
}

function appendFinishedStockEvent_(event) {
  var sheet = ensureFinishedStockSheet_();
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, FINISHED_STOCK_HEADERS_.length).setValues(sheetValues_([[
    event.id, event.requestId, event.action, event.date, JSON.stringify(event)
  ]]));
  SpreadsheetApp.flush();
}

function getFinishedStock() {
  requireEditorAccess_();
  ensureSystem_();
  return withDocumentLock_(function () {
    requireEditorAccess_();
    var events = readFinishedStockEventsIfPresent_();
    var rows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS, true);
    return FinishedStock.snapshot({ jobs: reconcileStockFulfillments_(rows, rows.map(jobFromRow_), events), events: events });
  });
}

// Repairable after an event write whose reply (or subsequent job write) failed.
// Never reduce/increase stock here: the original reversal event owns that effect.
function reconcileStockFulfillments_(rows, jobs, events, loggedEvent) {
  var reversals = FinishedStock.fulfillmentReversals(jobs, events);
  return jobs.map(function(job, index) {
    var reversal = reversals[job.id];
    if (!reversal) return job;
    var reopened = FinishedStock.reopenFulfilledJob(job);
    reopened.version += 1;
    reopened.updatedAt = new Date().toISOString();
    logStockFulfillmentReopen_(reopened, reversal, loggedEvent && loggedEvent.id === reversal.id);
    var values = rows[index]._rawValues.slice();
    ["shippingStatus", "completedAt", "completionKind", "version", "updatedAt"].forEach(function(field) {
      values[APP.JOB_HEADERS.indexOf(field)] = reopened[field];
    });
    getSpreadsheet_().getSheetByName(APP.SHEETS.JOBS).getRange(rows[index]._rowNumber, 1, 1, APP.JOB_HEADERS.length).setValues(sheetValues_([values]));
    SpreadsheetApp.flush();
    return reopened;
  });
}

function logFinishedStockEvent_(event, retry) {
  var action = "finished-stock." + event.action;
  if (retry && loggedRequestEntityIds_(action, "finished-stock", event.requestId).has(String(event.id))) return;
  appendLog_(action, "finished-stock", event.id, {
    requestId: event.requestId, productId: event.productId || "", quantity: event.quantity || 0, eventId: event.eventId || ""
  }, event.actor);
}

function logStockFulfillmentReopen_(job, reversal, reversalJustLogged) {
  if (!reversalJustLogged) {
    logFinishedStockEvent_(reversal, true);
    if (loggedRequestEntityIds_("job.fulfillment.reopen", "job", reversal.requestId).has(String(job.id))) return;
  }
  // Record the durable reversal's reopening before changing the job. A failed
  // job write can retry from the reversal without dropping or duplicating this log.
  appendLog_("job.fulfillment.reopen", "job", job.id, { reason: "stock-shipment-reversed", version: job.version, requestId: reversal.requestId }, reversal.actor);
}

function receiveFinishedStock(input) {
  requireEditorAccess_();
  return mutateFinishedStock_("receive", input);
}

function shipFinishedStock(input) {
  requireEditorAccess_();
  return mutateFinishedStock_("ship", input);
}

function openFinishedStock(input) {
  requireEditorAccess_();
  return mutateFinishedStock_("opening", input);
}

function reverseFinishedStock(input) {
  requireEditorAccess_();
  return mutateFinishedStock_("reverse", input);
}

function saveFinishedStockSchedule(input) {
  requireEditorAccess_();
  return mutateFinishedStock_("schedule", input);
}

function saveFinishedStockNote(input) {
  requireEditorAccess_();
  return mutateFinishedStock_("note", input);
}

function mutateFinishedStock_(action, input) {
  ensureSystem_();
  var access = requireEditorAccess_();
  return withDocumentLock_(function () {
    access = requireEditorAccess_();
    var rows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS, true);
    var jobs = rows.map(jobFromRow_);
    var events = readFinishedStockEventsIfPresent_();
    var result = FinishedStock.prepareMutation(action, input, {
      jobs: jobs, events: events, at: new Date().toISOString(), actor: access.email || "", id: Utilities.getUuid()
    });
    if (result.event) {
      appendFinishedStockEvent_(result.event);
      logFinishedStockEvent_(result.event, false);
    } else if (result.retry) {
      logFinishedStockEvent_(result.prior, true);
    }
    if (action === "note") return result.snapshot;
    var committed = result.event ? events.concat([result.event]) : events;
    return FinishedStock.snapshot({ jobs: reconcileStockFulfillments_(rows, jobs, committed, result.event), events: committed });
  });
}
