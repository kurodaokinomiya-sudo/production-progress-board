function readRows_(sheetName, headers, includeRawValues) {
  var sheet = getSpreadsheet_().getSheetByName(sheetName);
  var lastRow = sheet ? sheet.getLastRow() : 0;
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values.map(function(row, index) {
    return { row: row, rowNumber: index + 2 };
  }).filter(function(entry) {
    return entry.row.some(function(cell) { return cell !== ""; });
  }).map(function(entry) {
    return recordFromValues_(entry.row, headers, entry.rowNumber, includeRawValues);
  });
}

function recordFromValues_(values, headers, rowNumber, includeRawValues) {
  var record = { _rowNumber: rowNumber };
  headers.forEach(function(header, column) {
    var value = values[column];
    if (header === "dueDate") record[header] = normalizeStoredDate_(value);
    // Monthly identifiers such as 10-1 can be date cells in existing Sheets.
    else if (header === "serialNo" && value instanceof Date) record[header] = Utilities.formatDate(value, "Asia/Tokyo", "M-d");
    else record[header] = serializeCell_(value);
  });
  if (includeRawValues) record._rawValues = values;
  return record;
}

// Call only inside the same script lock as the read and writes. Reconstruct
// the exact post-write model without another full sheet read or a data cache.
function jobsAfterRowUpdates_(rows, updates) {
  var updatedRows = Object.create(null);
  updates.forEach(function(update) { updatedRows[update.rowNumber] = update; });
  var jobs = rows.map(function(row) {
    var update = updatedRows[row._rowNumber];
    if (!update) return jobFromRow_(row);
    delete updatedRows[row._rowNumber];
    return jobFromRow_(recordFromValues_(update.values, APP.JOB_HEADERS, update.rowNumber));
  });
  Object.keys(updatedRows).forEach(function(rowNumber) {
    var update = updatedRows[rowNumber];
    jobs.push(jobFromRow_(recordFromValues_(update.values, APP.JOB_HEADERS, update.rowNumber)));
  });
  return jobs;
}

function serializeCell_(value) {
  if (value instanceof Date) return value.toISOString();
  return value;
}

function readSettings_() {
  var spreadsheet;
  try { spreadsheet = getSpreadsheet_(); } catch (error) { return {}; }
  var sheet = spreadsheet.getSheetByName(APP.SHEETS.SETTINGS);
  var lastRow = sheet ? sheet.getLastRow() : 0;
  if (lastRow < 2) return {};
  var rows = sheet.getRange(2, 1, lastRow - 1, APP.SETTING_HEADERS.length).getDisplayValues();
  return rows.reduce(function(settings, row) {
    if (row[0]) settings[row[0]] = row[1];
    return settings;
  }, {});
}

function settingsForAccess_(settings, access) {
  var response = Object.assign({}, settings || {});
  if (!access || !access.isOwner) {
    delete response.gmailQuery;
    delete response.maxEmailThreads;
  }
  if (!access || access.canEdit !== true) {
    delete response.customerRules;
    delete response.importSettings;
  }
  if (access && access.role === "worker") {
    delete response.polishingRates;
    delete response.polishingProductRules;
  }
  return response;
}

function readJobs_(options) {
  var rows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS);
  if (options && options.unshippedOnly) {
    rows = rows.filter(function(row) { return !isArchivedValue_(row.archived) && row.shippingStatus !== "shipped"; });
  }
  return rows.map(jobFromRow_);
}

function jobFromRow_(row) {
  var product = String(row.product || "");
  var productCode = storedProductCode_(row.productCode) || legacyProductCodeFromNote_(row.note);
  var inferredSpecs = inferSpecsFromProductName_(product, {
    specLength: row.specLength,
    specShape: row.specShape,
    bladeWidth: row.bladeWidth
  });
  var stages = {};
  APP.STAGES.forEach(function(key) {
    stages[key] = {
      status: row[key + "Status"] || "not_started",
      assignee: row[key + "Assignee"] || ""
    };
  });
  var polishing = normalizePolishing_(row.polishingJson);
  var shippingStatus = String(row.shippingStatus || "not_ready");
  stages.finish.status = attachmentFinishStatus_(stages.finish.status, polishing, shippingStatus);
  return {
    id: String(row.id || ""),
    customer: String(row.customer || ""),
    product: product,
    productCode: productCode,
    dueDate: normalizeStoredDate_(row.dueDate),
    quantity: row.quantity === "" ? "" : Number(row.quantity),
    specLength: inferredSpecs.specLength,
    specShape: inferredSpecs.specShape,
    bladeWidth: inferredSpecs.bladeWidth,
    serialNo: String(row.serialNo || ""),
    externalOrderNo: String(row.externalOrderNo || ""),
    externalLineNo: String(row.externalLineNo || ""),
    stockPlannedQuantity: row.stockPlannedQuantity === "" || row.stockPlannedQuantity === null || row.stockPlannedQuantity === undefined ? 0 : Number(row.stockPlannedQuantity),
    category: normalizeCategory_(row.category, product),
    stages: stages,
    shippingStatus: shippingStatus,
    note: String(row.note || ""),
    sourceType: String(row.sourceType || "manual"),
    sourceRef: String(row.sourceRef || ""),
    priority: String(row.priority || "normal"),
    archived: isArchivedValue_(row.archived),
    createdAt: normalizeDateTime_(row.createdAt),
    updatedAt: normalizeDateTime_(row.updatedAt),
    version: Number(row.version || 1),
    completedAt: normalizeDateTime_(row.completedAt),
    completionKind: row.completionKind === "stock_fulfillment" ? "stock_fulfillment" : "",
    labelPrintStatus: normalizeLabelPrintStatus_(row.labelPrintStatus),
    labelPrintedAt: normalizeDateTime_(row.labelPrintedAt),
    distributionAssignee: String(row.distributionAssignee || ""),
    polishing: polishing,
    materials: typeof MaterialInventory !== "undefined" ? MaterialInventory.normalizeState(row.materialsJson) : undefined,
    _materialsJsonRaw: row.materialsJson || "",
    _processSaveJsonRaw: row.processSaveJson || ""
  };
}

function isArchivedValue_(value) {
  return value === true || String(value).toLowerCase() === "true";
}

function validatedJobArchive_(requested, polishing) {
  if (requested !== true) return false;
  if (polishingOutstanding_(polishing) > 0) throw new Error("研磨から未返却の数量がある案件は削除できません。");
  return true;
}

function normalizeStoredDate_(value) {
  if (!value) return "";
  if (value instanceof Date) return Utilities.formatDate(value, "Asia/Tokyo", "yyyy-MM-dd");
  var text = String(value);
  var iso = text.match(/^\d{4}-\d{2}-\d{2}/);
  return iso ? iso[0] : text;
}

function normalizeDateTime_(value) {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function validateJob_(input) {
  if (!input || typeof input !== "object") throw new Error("案件データがありません。");
  if (!String(input.customer || "").trim()) throw new Error("得意先を入力してください。");
  if (!String(input.product || "").trim()) throw new Error("品名を入力してください。");
  if (input.dueDate && !isValidIsoDate_(String(input.dueDate))) throw new Error("納期は正しい日付で入力してください。");
  if (input.quantity !== "" && input.quantity !== null && input.quantity !== undefined) {
    var quantity = Number(input.quantity);
    if (!isFinite(quantity) || quantity < 0) throw new Error("数量は0以上の数値で入力してください。");
  }
}

function isValidIsoDate_(value) {
  var match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  var year = Number(match[1]);
  var month = Number(match[2]);
  var day = Number(match[3]);
  var date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function sanitizeText_(value, maxLength) {
  return String(value === undefined || value === null ? "" : value).trim().slice(0, maxLength || 500);
}

function sanitizeStatus_(value) {
  var allowed = ["not_started", "working", "done", "hold"];
  return allowed.indexOf(value) >= 0 ? value : "not_started";
}

function sanitizeAssignee_(value, stageKey) {
  var text = sanitizeText_(value, 80);
  if (!text) return "";
  if (APP.ASSIGNEES.indexOf(text) < 0) {
    throw new Error("工程「" + stageKey + "」の担当者が不正です。固定担当者から選択してください。");
  }
  return text;
}

function storedProductCode_(value) {
  var code = String(value || "").normalize("NFKC").trim().replace(/[‐‑–−]/g, "-");
  // The reference master can use purchase-style numbers as product identities.
  return code;
}

function legacyProductCodeFromNote_(note) {
  var match = String(note || "").match(/(?:^|\s*\/\s*)品番\s*[:：]\s*([A-ZＡ-Ｚ0-9０-９]+(?:[_＿\-－‐‑–−][A-ZＡ-Ｚ0-9０-９]+)*)/i);
  return match ? storedProductCode_(match[1]) : "";
}

function sanitizeDistributionAssignee_(value) {
  var text = sanitizeText_(value, 80);
  if (text && APP.ASSIGNEES.indexOf(text) < 0) {
    throw new Error("配布担当者が不正です。固定担当者から選択してください。");
  }
  return text;
}

function normalizeLabelPrintStatus_(value) {
  var status = String(value || "");
  return ["waiting", "reprint", "printed", "not_required"].indexOf(status) >= 0 ? status : "not_required";
}

function labelContentChanged_(existing, next) {
  if (!existing) return false;
  return ["customer", "product", "productCode", "dueDate", "quantity", "specLength", "specShape", "bladeWidth", "serialNo"]
    .some(function(key) { return String(existing[key] === undefined || existing[key] === null ? "" : existing[key]) !== String(next[key] === undefined || next[key] === null ? "" : next[key]); });
}

function normalizeJobInput_(input, existing, normalizationOptions) {
  validateJob_(input);
  var now = new Date().toISOString();
  var product = sanitizeText_(input.product, 240);
  var inferredSpecs = inferSpecsFromProductName_(product, {
    specLength: sanitizeText_(input.specLength, 80),
    specShape: sanitizeText_(input.specShape, 120),
    bladeWidth: sanitizeText_(input.bladeWidth, 80)
  });
  var rawCategory = input.category;
  if (rawCategory === undefined || rawCategory === null) rawCategory = existing ? existing.category : "";
  var stages = {};
  APP.STAGES.forEach(function(key) {
    var source = input.stages && input.stages[key] ? input.stages[key] : {};
    stages[key] = { status: sanitizeStatus_(source.status), assignee: sanitizeAssignee_(source.assignee, key) };
  });
  var shipping = ["not_ready", "waiting", "shipped", "hold"].indexOf(input.shippingStatus) >= 0 ? input.shippingStatus : "not_ready";
  var priority = ["normal", "high", "urgent"].indexOf(input.priority) >= 0 ? input.priority : "normal";
  var polishing = normalizePolishing_(existing ? existing.polishing : null);
  stages.finish.status = attachmentFinishStatus_(stages.finish.status, polishing, shipping);
  var quantityValue = input.quantity === "" || input.quantity === null || input.quantity === undefined ? 0 : Number(input.quantity);
  if (existing && polishing.sentQuantity > quantityValue) throw new Error("研磨へ送付済みの数量より少なくできません。");
  // A quantity correction may make the returns complete. It cannot confirm final finishing.
  if (existing && existing.stages && existing.stages.finish && existing.shippingStatus !== "shipped" && stages.finish.status === "done" &&
      Number(existing.quantity) !== quantityValue && !finalFinishingReady_(existing) &&
      finalFinishingReady_({ quantity: quantityValue, polishing: polishing })) {
    if (existing.stages.finish.status !== "done") throw new Error("数量訂正後に最終仕上げの完了を記録してください。");
    stages.finish.status = "working";
  }
  var completed = shipping === "shipped";
  var wasShipped = existing && existing.shippingStatus === "shipped";
  var next = {
    id: existing ? existing.id : sanitizeText_(input.id, 80) || Utilities.getUuid(),
    customer: sanitizeText_(input.customer, 160),
    product: product,
    dueDate: sanitizeText_(input.dueDate, 10),
    quantity: input.quantity === "" || input.quantity === null || input.quantity === undefined ? "" : Number(input.quantity),
    specLength: inferredSpecs.specLength,
    specShape: inferredSpecs.specShape,
    bladeWidth: inferredSpecs.bladeWidth,
    serialNo: sanitizeText_(input.serialNo, 120),
    externalOrderNo: sanitizeText_(input.externalOrderNo === undefined ? (existing ? existing.externalOrderNo : "") : input.externalOrderNo, 240),
    externalLineNo: sanitizeText_(input.externalLineNo === undefined ? (existing ? existing.externalLineNo : "") : input.externalLineNo, 120),
    category: normalizeCategory_(rawCategory, product, true),
    stages: stages,
    shippingStatus: shipping,
    note: sanitizeText_(input.note, 1000),
    sourceType: existing ? existing.sourceType : sanitizeText_(input.sourceType, 40) || "manual",
    sourceRef: existing ? existing.sourceRef : sanitizeText_(input.sourceRef, 500),
    priority: priority,
    archived: validatedJobArchive_(input.archived, polishing),
    createdAt: existing ? existing.createdAt : sanitizeText_(input.createdAt, 40) || now,
    updatedAt: now,
    version: existing ? Number(existing.version || 1) + 1 : 1,
    completedAt: completed ? (wasShipped ? existing.completedAt || "" : now) : "",
    polishing: polishing,
    materials: existing ? existing.materials : null,
    _materialsJsonRaw: existing ? existing._materialsJsonRaw : "",
    _processSaveJsonRaw: existing ? existing._processSaveJsonRaw : ""
  };
  next.productCode = sanitizeText_(input.productCode === undefined || input.productCode === null
    ? (existing ? existing.productCode : "")
    : input.productCode, 120);
  next.stockPlannedQuantity = typeof FinishedStock !== "undefined"
    ? FinishedStock.normalizePlannedQuantity(input.stockPlannedQuantity === undefined ? (existing ? existing.stockPlannedQuantity : 0) : input.stockPlannedQuantity, next.quantity)
    : Number(input.stockPlannedQuantity === undefined ? (existing ? existing.stockPlannedQuantity : 0) : input.stockPlannedQuantity) || 0;
  var stockEvents = normalizationOptions && normalizationOptions.stockEvents || [];
  if (typeof FinishedStock !== "undefined") FinishedStock.validateJob(next, existing, stockEvents);
  var fulfillment = existing && !existing.archived && !next.archived && shipping === "shipped" && typeof FinishedStock !== "undefined"
    ? FinishedStock.fulfillment(next, stockEvents) : null;
  if (fulfillment) {
    if (stages.finish.status === "done") throw new Error("製造不要の受注は最終仕上げを完了にせず、受注履行完了を記録してください。");
    next.completionKind = "stock_fulfillment";
    next.completedAt = new Date(fulfillment.date + "T00:00:00+09:00").toISOString();
  } else {
    if (shipping === "shipped" && existing && existing.completionKind === "stock_fulfillment") throw new Error("有効な在庫出荷が注文数量を満たしていません。受注を再開して出荷履歴を確認してください。");
    validatePolishingLifecycle_(polishing, quantityValue, stages.finish.status, shipping, existing,
      !existing && normalizationOptions && normalizationOptions.historicalImport === true);
    next.completionKind = "";
  }
  // Remove the legacy note encoding once the dedicated field is saved, so an
  // explicit productCode clear does not reappear on the next read.
  if (Object.prototype.hasOwnProperty.call(input, "productCode")) {
    next.note = next.note.replace(/(?:^|\s*\/\s*)品番\s*[:：]\s*[A-ZＡ-Ｚ0-9０-９]+(?:[-－‐‑–−][A-ZＡ-Ｚ0-9０-９]+)*/ig, "").replace(/^\s*\/\s*|\s*\/\s*$/g, "").replace(/\s*\/\s*\/\s*/g, " / ").trim();
  }
  next.distributionAssignee = sanitizeDistributionAssignee_(input.distributionAssignee === undefined
    ? (existing ? existing.distributionAssignee : "")
    : input.distributionAssignee);
  var requestedLabelStatus = input.labelPrintStatus === undefined
    ? (existing ? existing.labelPrintStatus : "not_required")
    : input.labelPrintStatus;
  next.labelPrintStatus = normalizeLabelPrintStatus_(requestedLabelStatus);
  next.labelPrintedAt = next.labelPrintStatus === "printed"
    ? (existing && existing.labelPrintedAt ? existing.labelPrintedAt : now)
    : "";
  if (existing && existing.labelPrintStatus === "printed" && next.labelPrintStatus !== "not_required" && labelContentChanged_(existing, next)) {
    next.labelPrintStatus = "reprint";
    next.labelPrintedAt = "";
  }
  return next;
}

function jobToRow_(job) {
  var flat = {
    id: job.id, customer: job.customer, product: job.product, dueDate: job.dueDate, quantity: job.quantity,
    specLength: job.specLength, specShape: job.specShape, bladeWidth: job.bladeWidth, serialNo: job.serialNo,
    shippingStatus: job.shippingStatus, note: job.note, sourceType: job.sourceType, sourceRef: job.sourceRef,
    priority: job.priority, archived: job.archived, createdAt: job.createdAt, updatedAt: job.updatedAt, version: job.version,
    completedAt: job.completedAt, category: job.category, completionKind: job.completionKind || "",
    labelPrintStatus: job.labelPrintStatus, labelPrintedAt: job.labelPrintedAt,
    distributionAssignee: job.distributionAssignee,
    polishingJson: job._polishingJsonRaw !== undefined ? job._polishingJsonRaw : JSON.stringify(normalizePolishing_(job.polishing)),
    productCode: job.productCode, externalOrderNo: job.externalOrderNo, externalLineNo: job.externalLineNo,
    stockPlannedQuantity: job.stockPlannedQuantity || 0,
    processSaveJson: job._processSaveJsonRaw || "",
    materialsJson: job.materials !== undefined && job.materials !== null && typeof MaterialInventory !== "undefined"
      ? JSON.stringify(MaterialInventory.normalizeState(job.materials)) : job._materialsJsonRaw || ""
  };
  APP.STAGES.forEach(function(key) {
    flat[key + "Status"] = job.stages[key].status;
    flat[key + "Assignee"] = job.stages[key].assignee;
  });
  return APP.JOB_HEADERS.map(function(header) { return flat[header] === undefined ? "" : flat[header]; });
}

function saveJob(input) {
  requireEditorAccess_();
  ensureSystem_();
  return withDocumentLock_(function() {
    requireEditorAccess_();
    return saveJobUnlocked_(input);
  });
}

function decorateJobForResponse_(job, settings, stockEvents) {
  var response = typeof decorateProductJobs_ === "function" ? decorateProductJobs_([job], settings || readSettings_())[0] : job;
  var access = typeof requireAppAccess_ === "function" ? requireAppAccess_() : null;
  if (access && access.role !== "worker" && typeof jobsWithCompletedShipmentQuantities_ === "function") {
    response = jobsWithCompletedShipmentQuantities_([response], stockEvents)[0];
  }
  return jobForAccess_(response, access);
}

function jobForAccess_(job, access) {
  var response = Object.assign({}, job);
  delete response._materialsJsonRaw;
  delete response.materialsJson;
  delete response._processSaveJsonRaw;
  if (!access || access.canEdit !== true) delete response.materials;
  if (!access || access.role !== "worker") return response;

  delete response._polishingJsonRaw;
  delete response.polishingJson;
  if (job.productMaster) {
    response.productMaster = Object.assign({}, job.productMaster);
    delete response.productMaster.customRates;
  }
  if (job.polishing) {
    // Ledger clients read the latest dispatch date from the last send in history.
    // Keep the date and action fields they use alongside the running totals.
    var history = job.polishing.history || [];
    var latestDispatch = [];
    for (var i = history.length - 1; i >= 0; i -= 1) {
      if (history[i].action !== "send") continue;
      latestDispatch.push({ action: "send", at: history[i].at });
      break;
    }
    response.polishing = {
      sentQuantity: job.polishing.sentQuantity,
      returnedQuantity: job.polishing.returnedQuantity,
      history: latestDispatch
    };
  }
  return response;
}

// The job row (including material usage/retry identity) can commit before its
// separate product-label setting. Repair only that pending side effect, without
// rewriting the job or replacing a newer editor's setting.
function finishRetriedJobSave_(input, job, rows) {
  // A later save can change the product identity. An old retry must never apply
  // its former label choice to that newer job or its product settings.
  if (Number(job.version) !== Number(input.version || 0) + 1) {
    finishRetriedJobAudit_(job);
    return decorateJobForResponse_(job);
  }
  var labelRule = null;
  var relatedLabelJobs = [];
  if (typeof prepareProductLabelRule_ === "function") {
    if (input.productLabelRule !== undefined) {
      var currentRules = (readSettings_() || {}).productLabelRules || "{}";
      var probeInput = Object.assign({}, input, { productLabelRule: Object.assign({}, input.productLabelRule, { expectedRules: currentRules }) });
      var probe = prepareProductLabelRule_(probeInput, job, null);
      if (probe && !probe.changed) labelRule = probe;
    }
    if (!labelRule) {
      labelRule = prepareProductLabelRule_(input, job, null);
      if (labelRule) relatedLabelJobs = commitProductLabelRule_(labelRule, job, rows) || [];
    }
  }
  finishRetriedJobAudit_(job);
  var response = decorateJobForResponse_(job);
  if (labelRule) response.productLabelRules = labelRule.value;
  if (relatedLabelJobs.length) response.relatedLabelJobs = relatedLabelJobs;
  return response;
}

function readJobReceipts_(job) {
  try {
    var receipts = JSON.parse(job && job._processSaveJsonRaw || "{}");
    return receipts && typeof receipts === "object" && !Array.isArray(receipts) ? receipts : {};
  } catch (error) {
    throw new Error("案件の再試行情報が不正です。管理者に確認してください。");
  }
}

function finishJobAudit_(job) {
  var audit = readJobReceipts_(job).audit;
  if (audit) ensureOperationAudit_(audit, "job", job.id);
}

function finishRetriedJobAudit_(job) {
  // Recheck under the save lock if the first writer failed after ensureSystem_.
  if (job.polishing.history.length && typeof repairPolishingMirrorIfNeeded_ === "function") repairPolishingMirrorIfNeeded_(true);
  finishJobAudit_(job);
}

function saveJobUnlocked_(input, processOnlyRow, lockedRows, intakeApproval) {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.JOBS);
  var rows = lockedRows || readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS, true);
  if (!processOnlyRow && input.requestId && typeof MaterialInventory !== "undefined") {
    var retriedJob = MaterialInventory.findRequest(rows.map(jobFromRow_), String(input.requestId).trim(), MaterialInventory.jobRequestHash(input));
    if (retriedJob) return finishRetriedJobSave_(input, retriedJob, rows);
  }
  var row = rows.find(function(record) { return String(record.id) === String(input.id || ""); });
  if (!row && input.sourceRef) {
    var duplicate = rows.find(function(record) {
      return !isArchivedValue_(record.archived) && String(record.sourceRef || "") === String(input.sourceRef);
    });
    if (duplicate) return decorateJobForResponse_(jobFromRow_(duplicate));
  }
  var existing = row ? jobFromRow_(row) : null;
  if (!existing && Number(input.version || 0) > 0) throw new Error("案件が見つかりません。画面を更新してください。");
  if (existing && existing.archived) throw new Error("削除済みの案件は更新できません。");
  if (existing && Number(input.version || 0) !== Number(existing.version || 0)) {
    throw new Error("別の端末で先に更新されています。画面を更新して内容を確認してください。");
  }
  var stockEvents = typeof FinishedStock !== "undefined" && FinishedStock.needsJobValidation(input, existing) ? readFinishedStockEventsIfPresent_() : null;
  var job = normalizeJobInput_(input, existing, { stockEvents: stockEvents });
  var duplicateDecision = null;
  if (!processOnlyRow && !intakeApproval && typeof IntakeDuplicates !== "undefined" && IntakeDuplicates.identityChanged(job, existing)) {
    var duplicate = IntakeDuplicates.inspectManual(job, rows.map(jobFromRow_), existing);
    if (duplicate.matches.length) {
      if (!IntakeDuplicates.decisionAccepted(duplicate, input.duplicateDecision)) {
        return Object.assign({ code: "JOB_DUPLICATE" }, duplicate);
      }
      duplicateDecision = { action: "add_separate", signature: duplicate.duplicateSignature,
        matches: duplicate.matches.map(function(match) { return { id: match.id, status: match.status, reasons: match.reasons }; }) };
    }
  }
  if (stockEvents && existing && existing.shippingStatus !== "shipped" && job.shippingStatus === "shipped") {
    FinishedStock.validateShipmentCompletion(job, existing, rows.map(jobFromRow_), stockEvents);
  }
  if (!processOnlyRow && typeof prepareJobMaterials_ === "function" && typeof MaterialInventory !== "undefined") job.materials = prepareJobMaterials_(existing, job, input);
  var labelRule = !processOnlyRow && typeof prepareProductLabelRule_ === "function" ? prepareProductLabelRule_(input, job, existing) : null;
  if (labelRule && labelRule.changed && existing && existing.labelPrintStatus === "printed" && job.labelPrintStatus === "printed" &&
      jobsNeedingLabelReprints_([job], labelRule.beforeSettings, Object.assign({}, labelRule.beforeSettings, { productLabelRules: labelRule.value })).length) {
    job.labelPrintStatus = "reprint";
    job.labelPrintedAt = "";
  }
  var rowJob = job;
  if (processOnlyRow) {
    // Preserve the stored representation exactly for fields outside the worker
    // contract, including intentionally empty specs/category and print state.
    rowJob = {};
    Object.keys(job).forEach(function(key) { rowJob[key] = job[key]; });
    ["customer", "product", "dueDate", "quantity", "specLength", "specShape", "bladeWidth", "serialNo",
      "category", "note", "sourceType", "sourceRef", "priority", "archived", "createdAt", "labelPrintStatus",
      "labelPrintedAt", "distributionAssignee", "productCode", "externalOrderNo", "externalLineNo", "stockPlannedQuantity"].forEach(function(key) {
      rowJob[key] = processOnlyRow[key] === undefined ? "" : processOnlyRow[key];
    });
    rowJob.polishing = normalizePolishing_(processOnlyRow.polishingJson);
    rowJob._polishingJsonRaw = processOnlyRow.polishingJson;
    rowJob._materialsJsonRaw = processOnlyRow.materialsJson;
    rowJob._processSaveJsonRaw = processOnlyRow.processSaveJson || "";
    rowJob.materials = undefined;
  }
  if (existing) finishJobAudit_(existing);
  var requestId = (processOnlyRow && processOnlyRow.processRequestId) || String(input.requestId || "").trim();
  var detail = { version: job.version, sourceType: job.sourceType };
  if (duplicateDecision) detail.duplicateDecision = duplicateDecision;
  var actor = intakeApproval ? intakeApproval.actor : typeof requireAppAccess_ === "function" ? requireAppAccess_().email : "";
  var audit = { action: existing ? "job.update" : "job.create", detail: detail, actor: actor || "" };
  if (requestId) {
    // Commit the audit details with the row so a retry can repair only the log.
    detail.requestId = requestId;
    var receipts = readJobReceipts_(rowJob);
    receipts.audit = audit;
    rowJob._processSaveJsonRaw = job._processSaveJsonRaw = JSON.stringify(receipts);
  }
  var values = [jobToRow_(rowJob)];
  var rowNumber = row ? row._rowNumber : sheet.getLastRow() + 1;
  var normalizedLegacyFinish = existing && existing.stages.finish.status !== (row.finishStatus || "not_started");
  var refreshMirror = typeof preparePolishingMirrorUpdate_ === "function" &&
    preparePolishingMirrorUpdate_(existing, job, normalizedLegacyFinish);
  sheet.getRange(rowNumber, 1, 1, APP.JOB_HEADERS.length).setValues(sheetValues_(values));
  SpreadsheetApp.flush();
  var relatedLabelJobs = labelRule ? commitProductLabelRule_(labelRule, job, rows) || [] : [];
  var settings = typeof decorateProductJobs_ === "function" ? readSettings_() : null;
  if (refreshMirror) {
    syncPolishingMirrorBestEffort_(jobsAfterRowUpdates_(rows, [{ rowNumber: rowNumber, values: values[0] }]), settings);
  }
  appendLog_(audit.action, "job", job.id, detail, audit.actor);
  var response = decorateJobForResponse_(job, settings, stockEvents);
  if (labelRule) response.productLabelRules = labelRule.value;
  if (relatedLabelJobs.length) response.relatedLabelJobs = relatedLabelJobs;
  return response;
}

/**
 * 案件はシートの行を物理削除せず、archivedフラグで一覧から外す。
 * 更新番号を検証するため、別端末の編集を誤って隠すこともない。
 */
function setJobArchived(input) {
  requireEditorAccess_();
  ensureSystem_();
  if (!input || !input.id) throw new Error("案件を特定できません。");
  var requestId = input.requestId === undefined ? "" : String(input.requestId).trim();
  if (input.requestId !== undefined && (typeof input.requestId !== "string" || !requestId || requestId.length > 120)) {
    throw new Error("削除・復元のリクエストIDが不正です。");
  }
  return withDocumentLock_(function() {
    var access = requireEditorAccess_();
    var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.JOBS);
    var rows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS);
    var row = rows.find(function(record) { return String(record.id) === String(input.id); });
    if (!row) throw new Error("案件が見つかりません。画面を更新してください。");
    var job = jobFromRow_(row);
    var receipts = readJobReceipts_(job);
    var previousArchive = receipts.archive;
    var archived = input.archived === true;
    if (requestId && previousArchive && previousArchive.requestId === requestId) {
      if (previousArchive.version !== Number(input.version || 0) || previousArchive.archived !== archived) {
        throw new Error("同じリクエストIDで異なる削除・復元は保存できません。");
      }
      if (job.archived !== archived) throw new Error("別の端末で先に更新されています。画面を更新して内容を確認してください。");
      finishRetriedJobAudit_(job);
      return decorateJobForResponse_(job);
    }
    if (input.reconcileOnly === true) return null;
    if (Number(input.version || 0) !== Number(job.version || 0)) {
      throw new Error("別の端末で先に更新されています。画面を更新して内容を確認してください。");
    }
    var previous = Object.assign({}, job);
    job.archived = validatedJobArchive_(input.archived, job.polishing);
    var restoreDuplicate;
    if (previous.archived && !job.archived && typeof IntakeDuplicates !== "undefined") {
      restoreDuplicate = IntakeDuplicates.inspectManual(job, rows.filter(function(r) { return !isArchivedValue_(r.archived); }).map(jobFromRow_), previous);
      if (restoreDuplicate.matches.length && !IntakeDuplicates.decisionAccepted(restoreDuplicate, input.duplicateDecision)) {
        return Object.assign({ code: "JOB_DUPLICATE" }, restoreDuplicate);
      }
    }
    finishJobAudit_(previous);
    job.updatedAt = new Date().toISOString();
    job.version = Number(job.version || 1) + 1;
    var audit = { action: job.archived ? "job.delete" : "job.restore", actor: access && access.email || "",
      detail: { version: job.version } };
    if (restoreDuplicate && restoreDuplicate.matches.length) audit.detail.duplicateDecision = {
      action: "add_separate", signature: restoreDuplicate.duplicateSignature,
      matches: restoreDuplicate.matches.map(function(match) { return { id: match.id, status: match.status, reasons: match.reasons }; })
    };
    if (requestId) {
      receipts.archive = { requestId: requestId, version: Number(input.version || 0), archived: archived };
      audit.detail.requestId = requestId;
      receipts.audit = audit;
      job._processSaveJsonRaw = JSON.stringify(receipts);
    } else if (previousArchive) {
      delete receipts.archive;
      job._processSaveJsonRaw = JSON.stringify(receipts);
    }
    if (previous.archived && !job.archived && job.completionKind === "stock_fulfillment") {
      var reversal = FinishedStock.fulfillmentReversals([job], readFinishedStockEventsIfPresent_())[job.id];
      if (reversal) {
        job = FinishedStock.reopenFulfilledJob(job);
        logStockFulfillmentReopen_(job, reversal, false);
      }
    }
    var values = jobToRow_(job);
    var refreshMirror = typeof preparePolishingMirrorUpdate_ === "function" && preparePolishingMirrorUpdate_(previous, job);
    sheet.getRange(row._rowNumber, 1, 1, APP.JOB_HEADERS.length).setValues(sheetValues_([values]));
    SpreadsheetApp.flush();
    var settings = typeof decorateProductJobs_ === "function" ? readSettings_() : null;
    if (refreshMirror) {
      syncPolishingMirrorBestEffort_(jobsAfterRowUpdates_(rows, [{ rowNumber: row._rowNumber, values: values }]), settings);
    }
    appendLog_(audit.action, "job", job.id, audit.detail, audit.actor);
    return decorateJobForResponse_(job, settings);
  });
}

function processSaveIdentity_(input) {
  return JSON.stringify({ id: input.id, version: input.version, shippingStatus: input.shippingStatus || "",
    stages: APP.STAGES.filter(function(stage) { return Object.prototype.hasOwnProperty.call(input.stages, stage); }).map(function(stage) {
      return [stage, input.stages[stage].status, input.stages[stage].assignee];
    }) });
}

function saveJobProcess(input) {
  var access = requireWorkerAccess_();
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("工程更新の形式が不正です。");
  var allowed = ["id", "version", "stages", "shippingStatus", "requestId"];
  if (Object.keys(input).some(function(key) { return allowed.indexOf(key) < 0; })) throw new Error("工程更新に許可されていない項目があります。");
  if (!input.id || !Number.isInteger(input.version) || !input.stages || typeof input.stages !== "object" || Array.isArray(input.stages)) throw new Error("工程更新の形式が不正です。");
  if (input.requestId !== undefined && (typeof input.requestId !== "string" || !input.requestId.trim() || input.requestId.length > 120)) throw new Error("工程保存のリクエストIDが不正です。");
  if (input.shippingStatus !== undefined && ["not_ready", "waiting", "shipped", "hold"].indexOf(input.shippingStatus) < 0) throw new Error("出荷状態が不正です。");
  Object.keys(input.stages).forEach(function(stage) {
    if (APP.STAGES.indexOf(stage) < 0) throw new Error("不明な工程です: " + stage);
    var update = input.stages[stage];
    if (!update || typeof update !== "object" || Array.isArray(update) || Object.keys(update).some(function(key) { return key !== "status" && key !== "assignee"; })) throw new Error("工程更新の形式が不正です。");
    if (["not_started", "working", "done", "hold"].indexOf(update.status) < 0) throw new Error("工程の状態が不正です。");
    if (!Object.prototype.hasOwnProperty.call(update, "assignee")) throw new Error("工程担当の形式が不正です。");
    sanitizeAssignee_(update.assignee, stage);
  });
  ensureSystem_();
  return withDocumentLock_(function() {
    access = requireWorkerAccess_();
    var rows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS, true);
    var row = rows.find(function(record) { return String(record.id) === String(input.id); });
    if (!row) throw new Error("案件が見つかりません。画面を更新してください。");
    var existing = jobFromRow_(row);
    if (existing.archived) throw new Error("削除済みの案件は更新できません。");
    if (input.requestId && existing._processSaveJsonRaw) {
      var previousSave = readJobReceipts_(existing);
      if (previousSave.requestId === input.requestId) {
        if (previousSave.identity !== processSaveIdentity_(input)) throw new Error("同じリクエストIDで異なる工程を保存できません。");
        finishRetriedJobAudit_(existing);
        return decorateJobForResponse_(existing);
      }
    }
    if (Number(input.version) !== Number(existing.version || 0)) throw new Error("別の端末で先に更新されています。画面を更新して内容を確認してください。");
    if (!access.canEdit && (existing.shippingStatus === "shipped" || existing.stages.finish.status === "done" && finalFinishingReady_(existing))) {
      throw new Error("EDITOR_REQUIRED: 出荷待ち・出荷済みの案件を更新するには編集権限が必要です。");
    }
    if (!access.canEdit && input.shippingStatus !== undefined && input.shippingStatus !== existing.shippingStatus) {
      throw new Error("EDITOR_REQUIRED: 出荷状態を変更するには編集権限が必要です。");
    }
    var mergedStages = {};
    APP.STAGES.forEach(function(stage) { mergedStages[stage] = { status: existing.stages[stage].status, assignee: existing.stages[stage].assignee }; });
    Object.keys(input.stages).forEach(function(stage) {
      var update = input.stages[stage];
      mergedStages[stage] = { status: update.status, assignee: update.assignee };
    });
    var safeInput = {
      id: existing.id, version: existing.version, customer: existing.customer, product: existing.product,
      dueDate: existing.dueDate, quantity: existing.quantity, specLength: existing.specLength,
      specShape: existing.specShape, bladeWidth: existing.bladeWidth, serialNo: existing.serialNo,
      stockPlannedQuantity: existing.stockPlannedQuantity,
      category: existing.category, stages: mergedStages,
      shippingStatus: input.shippingStatus === undefined ? existing.shippingStatus : input.shippingStatus,
      note: existing.note, sourceType: existing.sourceType, sourceRef: existing.sourceRef,
      priority: existing.priority, archived: existing.archived, createdAt: existing.createdAt,
      distributionAssignee: existing.distributionAssignee, labelPrintStatus: existing.labelPrintStatus,
      labelPrintedAt: existing.labelPrintedAt
    };
    var rawValues = row._rawValues;
    var rawRow = {};
    APP.JOB_HEADERS.forEach(function(header, index) { rawRow[header] = rawValues[index]; });
    if (input.requestId) {
      var receipts = readJobReceipts_(existing);
      receipts.requestId = input.requestId;
      receipts.identity = processSaveIdentity_(input);
      rawRow.processSaveJson = JSON.stringify(receipts);
      rawRow.processRequestId = input.requestId;
    }
    return saveJobUnlocked_(safeInput, rawRow, rows);
  });
}

function setDistributionAssignee(input) {
  var access = requireWorkerAccess_();
  ensureSystem_();
  if (!input || !input.id) throw new Error("案件を特定できません。");
  return withDocumentLock_(function() {
    access = requireWorkerAccess_();
    var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.JOBS);
    var rows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS);
    var row = rows.find(function(record) { return String(record.id) === String(input.id); });
    if (!row) throw new Error("案件が見つかりません。画面を更新してください。");
    var job = jobFromRow_(row);
    if (job.archived) throw new Error("削除済みの案件には配布担当を設定できません。");
    if (job.category !== "鋭匙鉗子") throw new Error("配布担当を設定できるのは鋭匙鉗子の案件だけです。");
    if (Number(input.version || 0) !== Number(job.version || 0)) {
      throw new Error("別の端末で先に更新されています。画面を更新して内容を確認してください。");
    }
    if (!access.canEdit && (job.shippingStatus === "shipped" || job.stages.finish.status === "done" && finalFinishingReady_(job))) {
      throw new Error("EDITOR_REQUIRED: 出荷待ち・出荷済みの案件を更新するには編集権限が必要です。");
    }
    var assignee = sanitizeDistributionAssignee_(input.assignee);
    if (assignee === job.distributionAssignee) return decorateJobForResponse_(job);

    job.distributionAssignee = assignee;
    job.updatedAt = new Date().toISOString();
    job.version = Number(job.version || 1) + 1;
    sheet.getRange(row._rowNumber, 1, 1, APP.JOB_HEADERS.length).setValues(sheetValues_([jobToRow_(job)]));
    SpreadsheetApp.flush();
    appendLog_("job.distribution-assignee", "job", job.id, { assignee: assignee, version: job.version });
    return decorateJobForResponse_(job);
  });
}

function markLabelsPrinted(input) {
  requireEditorAccess_();
  var requested = input && Array.isArray(input.jobs) ? input.jobs.slice(0, 9) : [];
  if (!requested.length) throw new Error("印刷済みにする案件がありません。");
  var requestId = input.requestId;
  if (requestId !== undefined && (typeof requestId !== "string" || !requestId.trim() || requestId.length > 120)) {
    throw new Error("印刷済み登録のリクエストIDが不正です。");
  }
  var ids = new Set();
  var identity = JSON.stringify(requested.map(function(item) {
    var id = String(item && item.id || "");
    if (!id || ids.has(id)) throw new Error("印刷対象の案件を確認してください。");
    ids.add(id);
    return [id, Number(item.version || 0), item.content || ""];
  }));
  ensureSystem_();
  return withDocumentLock_(function() {
    var access = requireEditorAccess_();
    var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.JOBS);
    var rows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS, true);
    var now = new Date().toISOString();
    var targets = requested.map(function(item) {
      var row = rows.find(function(record) { return String(record.id) === String(item.id || ""); });
      if (!row) throw new Error("印刷対象の案件が見つかりません。画面を更新してください。");
      return row;
    });
    var jobs = targets.map(jobFromRow_);
    if (typeof decorateProductJobs_ === "function") jobs = decorateProductJobs_(jobs, readSettings_());
    var updates = requested.map(function(item, index) {
      var row = targets[index];
      var job = jobs[index];
      var version = Number(item.version || 0);
      // Reuse the row's save metadata so the receipt lands in the same write as
      // the print state. Preserve the existing process receipt keys.
      var receipts = {};
      if (requestId && row.processSaveJson) {
        try { receipts = JSON.parse(row.processSaveJson); } catch (error) { receipts = null; }
        if (!receipts || typeof receipts !== "object" || Array.isArray(receipts)) throw new Error("案件の再試行情報を確認できません。管理者に確認してください。");
      }
      var prior = requestId && receipts.labelPrint && receipts.labelPrint.requestId === requestId;
      if (prior && receipts.labelPrint.identity !== identity) throw new Error("同じリクエストIDで異なる印刷対象を登録できません。");
      if (job.archived || job.version !== (prior ? version + 1 : version) || prior && job.labelPrintStatus !== "printed") {
        throw new Error("印刷対象が別の端末で更新されています。画面を更新してラベル内容を確認してください。");
      }
      if (typeof productLabelSignature_ === "function" && item.content !== productLabelSignature_(job)) {
        throw new Error("印刷対象のラベル内容が変更されています。画面を更新して新しいラベルを印刷してください。");
      }
      if (prior) return { rowNumber: row._rowNumber, job: job };
      var fields = { labelPrintStatus: "printed", labelPrintedAt: now, updatedAt: now, version: job.version + 1 };
      Object.assign(job, fields);
      if (requestId) {
        receipts.labelPrint = { requestId: requestId, identity: identity };
        fields.processSaveJson = JSON.stringify(receipts);
        job._processSaveJsonRaw = fields.processSaveJson;
      }
      var values = APP.JOB_HEADERS.map(function(header, index) {
        return Object.prototype.hasOwnProperty.call(fields, header) ? fields[header] : row._rawValues[index];
      });
      return { rowNumber: row._rowNumber, job: job, values: values };
    });
    var logged = updates.some(function(update) { return !update.values; })
      ? loggedRequestEntityIds_("label.print", "job", requestId) : new Set();
    try {
      updates.forEach(function(update) {
        if (update.values) {
          sheet.getRange(update.rowNumber, 1, 1, APP.JOB_HEADERS.length).setValues(sheetValues_([update.values]));
        }
        if (!logged.has(update.job.id)) {
          appendLog_("label.print", "job", update.job.id, { printedAt: update.job.labelPrintedAt, requestId: requestId });
        }
      });
    } finally {
      SpreadsheetApp.flush();
    }
    if (typeof jobsWithCompletedShipmentQuantities_ === "function") jobs = jobsWithCompletedShipmentQuantities_(jobs);
    return jobs.map(function(job) { return jobForAccess_(job, access); });
  });
}

function withDocumentLock_(callback) {
  // Keep the legacy helper name, but every entry point must use the same
  // script-wide mutex (including AccessControl). Web apps have no document lock.
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function readIntake_(options) {
  options = options || {};
  var rows = options.pendingOnly === true ? readPendingIntakeRows_() : readRows_(APP.SHEETS.INTAKE, APP.INTAKE_HEADERS);
  var approvalJobs;
  return rows.filter(function(row) {
    return options.pendingOnly !== true || !row.status || String(row.status) === "pending";
  }).map(function(row) {
    var parsed = {};
    try { parsed = row.parsedJson ? JSON.parse(String(row.parsedJson)) : {}; } catch (error) { parsed = {}; }
    var recovery = null;
    if (parsed && options.includeApprovalRecovery === true && parsed._approval && !parsed._approval.audited && !parsed._approval.legacy) {
      if (!approvalJobs) approvalJobs = new Set((options.jobs || readJobs_()).filter(function(job) {
        return job.sourceType === "intake";
      }).map(function(job) { return job.sourceRef; }));
      if (approvalJobs.has(String(row.id))) recovery = IntakeDuplicates.approvalFromSignature(parsed._approval.signature);
    }
    if (parsed && options.includeRowNumber !== true) {
      delete parsed._approval;
      delete parsed._rejection;
    }
    var item = {
      id: String(row.id || ""), sourceType: String(row.sourceType || ""), sourceRef: String(row.sourceRef || ""),
      receivedAt: normalizeDateTime_(row.receivedAt), sender: String(row.sender || ""), subject: String(row.subject || ""),
      originalText: String(row.originalText || ""), parsed: parsed, confidence: Number(row.confidence || 0),
      status: String(row.status || "pending"), createdAt: normalizeDateTime_(row.createdAt), updatedAt: normalizeDateTime_(row.updatedAt)
    };
    if (options.includeRowNumber === true) item._rowNumber = row._rowNumber;
    if (recovery) item.approvalRecovery = recovery;
    return item;
  });
}

// Snapshot callers can request only pending intake. Scan the narrow status
// column first, then fetch selected full-width blocks. Coalesce smaller gaps
// when there are more than eight blocks to cap Sheets service calls.
function readPendingIntakeRows_() {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.INTAKE);
  var lastRow = sheet ? Number(sheet.getLastRow() || 0) : 0;
  if (lastRow < 2) return [];
  var count = lastRow - 1;
  var statusColumn = APP.INTAKE_HEADERS.indexOf("status") + 1;
  var statuses = sheet.getRange(2, statusColumn, count, 1).getValues();
  var selected = [];
  for (var index = 0; index < count; index += 1) {
    var status = String(statuses[index][0] || "pending");
    // Blank status is conservatively treated as pending. Empty rows are removed
    // after the payload read, preserving rows with other fields but no ID/status.
    if (status === "pending") selected.push(index + 2);
  }
  if (!selected.length) return [];

  var blocks = [];
  selected.forEach(function(rowNumber) {
    var last = blocks[blocks.length - 1];
    if (last && rowNumber === last.end + 1) last.end = rowNumber;
    else blocks.push({ start: rowNumber, end: rowNumber });
  });
  if (blocks.length > 8) {
    var gaps = [];
    for (var blockIndex = 0; blockIndex < blocks.length - 1; blockIndex += 1) {
      gaps.push({ index: blockIndex, size: blocks[blockIndex + 1].start - blocks[blockIndex].end - 1 });
    }
    // Keep the seven largest gaps as separators; equal gaps keep earlier
    // separators first. This bounds coalescing to O(n log n), not repeated merges.
    gaps.sort(function(left, right) { return right.size - left.size || left.index - right.index; });
    var separators = Object.create(null);
    gaps.slice(0, 7).forEach(function(gap) { separators[gap.index] = true; });
    var bounded = [blocks[0]];
    for (var gapIndex = 0; gapIndex < blocks.length - 1; gapIndex += 1) {
      if (separators[gapIndex]) bounded.push(blocks[gapIndex + 1]);
      else bounded[bounded.length - 1].end = blocks[gapIndex + 1].end;
    }
    blocks = bounded;
  }

  var result = [];
  blocks.forEach(function(block) {
    var values = sheet.getRange(block.start, 1, block.end - block.start + 1, APP.INTAKE_HEADERS.length).getValues();
    values.forEach(function(valuesRow, offset) {
      if (!valuesRow.some(function(cell) { return cell !== ""; })) return;
      var record = recordFromValues_(valuesRow, APP.INTAKE_HEADERS, block.start + offset);
      // Recheck status after the wide read in case a row was approved after the
      // status scan but before its payload was fetched.
      if (!record.status || String(record.status) === "pending") result.push(record);
    });
  });
  return result;
}

function appendIntake_(item) {
  return appendIntakes_([item])[0];
}

// Validate/prepare the entire batch before the first write. Callers hold the
// shared lock. A range write is not a transaction: callers must verify/recover
// a partial or uncertain write using their stable source identities.
function appendIntakes_(items) {
  if (!Array.isArray(items) || !items.length || items.length > 100) throw new Error("取込候補は1〜100件で保存してください。");
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.INTAKE);
  var now = new Date().toISOString();
  var normalizedItems = items.map(function(item) { return {
    id: item.id || Utilities.getUuid(), sourceType: sanitizeText_(item.sourceType, 40), sourceRef: sanitizeText_(item.sourceRef, 500),
    receivedAt: item.receivedAt || now, sender: sanitizeText_(item.sender, 240), subject: sanitizeText_(item.subject, 500),
    originalText: sanitizeText_(item.originalText, 45000), parsedJson: JSON.stringify(item.parsed || {}),
    confidence: Number(item.confidence || 0), status: item.status || "pending", createdAt: now, updatedAt: now
  }; });
  var rows = normalizedItems.map(function(normalized) {
    return APP.INTAKE_HEADERS.map(function(header) { return normalized[header] === undefined ? "" : normalized[header]; });
  });
  if (rows.some(function(row) { return row.some(function(value) { return typeof value === "string" && value.length > 45000; }); })) {
    throw new Error("取込候補の保存文字数が上限を超えています。原本を分けて再度読み取ってください。");
  }
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, APP.INTAKE_HEADERS.length).setValues(sheetValues_(rows));
  return normalizedItems.map(function(normalized, index) { return {
    id: normalized.id, sourceType: normalized.sourceType, sourceRef: normalized.sourceRef, receivedAt: normalized.receivedAt,
    sender: normalized.sender, subject: normalized.subject, originalText: normalized.originalText, parsed: items[index].parsed || {},
    confidence: normalized.confidence, status: normalized.status, createdAt: now, updatedAt: now
  }; });
}

function retainsIntakeSourceRef_(entry) {
  return entry.status === "pending" || entry.status === "approved";
}

function appendIntakeIfNew_(item) {
  return withDocumentLock_(function() {
    requireOwnerAccess_();
    var exists = readIntake_().some(function(entry) { return entry.sourceRef === item.sourceRef && retainsIntakeSourceRef_(entry); }) ||
      readJobs_().some(function(job) { return !job.archived && job.sourceRef === item.sourceRef; });
    return exists ? null : appendIntake_(item);
  });
}

function updateIntakeStatus_(id, status, rowNumber, rejection) {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.INTAKE);
  if (!rowNumber) {
    var row = readRows_(APP.SHEETS.INTAKE, APP.INTAKE_HEADERS).find(function(record) { return String(record.id) === String(id); });
    if (!row) throw new Error("取込候補が見つかりません。画面を更新してください。");
    rowNumber = row._rowNumber;
  }
  var statusColumn = APP.INTAKE_HEADERS.indexOf("status") + 1;
  var updatedColumn = APP.INTAKE_HEADERS.indexOf("updatedAt") + 1;
  if (rejection) {
    var parsedColumn = APP.INTAKE_HEADERS.indexOf("parsedJson") + 1;
    var range = sheet.getRange(rowNumber, parsedColumn, 1, updatedColumn - parsedColumn + 1);
    var values = range.getValues()[0];
    values[0] = JSON.stringify(rejection.parsed);
    values[statusColumn - parsedColumn] = status;
    values[updatedColumn - parsedColumn] = new Date().toISOString();
    range.setValues(sheetValues_([values]));
    return;
  }
  sheet.getRange(rowNumber, statusColumn).setValue(sheetCellValue_(status));
  sheet.getRange(rowNumber, updatedColumn).setValue(new Date().toISOString());
}

function approveIntake(input) {
  requireEditorAccess_();
  if (!input || !input.intakeId) throw new Error("取込候補を特定できません。");
  var result = approveIntakes({ items: [input] });
  if (result.errors.length) {
    if (["INTAKE_DUPLICATE", "INTAKE_CHANGED", "INTAKE_APPROVAL_CONFLICT"].indexOf(result.errors[0].code) >= 0) return result.errors[0];
    throw new Error(result.errors[0].message);
  }
  var saved = result.items[0];
  return saved.learningNotice ? Object.assign({}, saved.job, { importLearningNotice: saved.learningNotice }) : saved.job;
}

/**
 * 確認済みの取込候補を複数案件へ反映する。
 *
 * 一括処理では、候補と案件の存在確認・入力検証を先に全件行う。
 * その後の保存は1つのドキュメントロック内で候補ごとに独立して行い、
 * 途中の行で失敗しても、成功した行を失わずに結果へ返す。
 */
function approveIntakes(input) {
  requireEditorAccess_();
  ensureSystem_();
  var requests = input && Array.isArray(input.items) ? input.items : null;
  if (!requests || !requests.length || requests.length > 100) throw new Error("1〜100件を選択してください。");

  return withDocumentLock_(function() {
    var access = requireEditorAccess_();
    var intakeItems = readIntake_({ includeRowNumber: true });
    var intakeById = Object.create(null);
    intakeItems.forEach(function(item) { if (!intakeById[item.id]) intakeById[item.id] = item; });
    var jobRows = readRows_(APP.SHEETS.JOBS, APP.JOB_HEADERS, true);
    var jobs = jobRows.map(jobFromRow_);
    var prepared = [];
    var validationErrors = [];
    var seen = Object.create(null);

    requests.forEach(function(request) {
      request = request && typeof request === "object" && !Array.isArray(request) ? request : {};
      var requestedIntakeId = request.intakeId;
      var intakeId = requestedIntakeId === undefined || requestedIntakeId === null ? "" : String(requestedIntakeId);
      var duplicate = Object.prototype.hasOwnProperty.call(seen, intakeId);
      seen[intakeId] = true;
      var candidate = intakeById[intakeId];
      var existing = findIntakeApprovalJob_(jobs, intakeId, candidate, intakeItems);
      var candidateStatus = candidate ? String(candidate.status || "pending") : "";
      var receipt = candidate && candidate.parsed && candidate.parsed._approval;
      var resume = request.resumeApproval === true;
      var message = "";
      var order = null;

      if (duplicate) message = "同じ候補が重複しています。";
      if (!intakeId) message = message || "取込候補を特定できません。";
      if (!candidate || ["pending", "approved"].indexOf(candidateStatus) < 0) {
        message = message || "この候補は処理済みか、見つかりません。";
      }
      if (!existing && hasAmbiguousLegacyIntakeJob_(jobs, candidate, intakeItems)) {
        message = message || "対応する案件を特定できません。";
      }
      if (candidateStatus === "approved" && !existing) {
        message = message || "反映済みの案件が見つかりません。";
      }
      if (!message && resume) {
        var confirmed = existing && existing.sourceType === "intake" && existing.sourceRef === intakeId && receipt && !receipt.legacy &&
          IntakeDuplicates.approvalFromSignature(receipt.signature);
        if (!confirmed || Object.keys(request).some(function(key) { return key !== "intakeId" && key !== "resumeApproval"; })) {
          validationErrors.push({ intakeId: intakeId, code: "INTAKE_APPROVAL_CONFLICT", message: IntakeDuplicates.approvalConflictMessage });
          return;
        }
        request = confirmed;
      }
      var choices = IntakeDuplicates.approvalChoices(request);
      if (!message && !existing && candidateStatus === "pending" && request.candidateRevision !== undefined &&
          request.candidateRevision !== IntakeDuplicates.reviewRevision(candidate)) {
        validationErrors.push({ intakeId: requestedIntakeId, code: "INTAKE_CHANGED",
          message: "取込候補が更新されました。確認画面を閉じ、最新の候補を開いてください。" });
        return;
      }
      var normalized, signature;
      if (!message) {
        try {
          var validated = normalizeBulkIntakeOrder_(intakeId, request.order, resume ? null : candidate);
          order = validated.order;
          normalized = validated.normalized;
          signature = IntakeDuplicates.approvalSignature(order, choices);
        } catch (error) {
          message = bulkApprovalErrorMessage_(error);
        }
        var legacyMatch = existing && normalized && JSON.stringify(IntakeDuplicates.approvalContent(normalized)) ===
          JSON.stringify(IntakeDuplicates.approvalContent(existing));
        if (existing && (receipt ? receipt.signature !== signature : !legacyMatch)) {
          validationErrors.push({ intakeId: intakeId, code: "INTAKE_APPROVAL_CONFLICT", message: IntakeDuplicates.approvalConflictMessage });
          return;
        }
      }
      if (message) validationErrors.push({ intakeId: requestedIntakeId, message: message });
      prepared.push({
        intakeId: requestedIntakeId,
        intakeKey: intakeId,
        candidate: candidate,
        candidateStatus: candidateStatus,
        existing: existing,
        order: order,
        normalized: normalized,
        receipt: existing ? receipt : null,
        signature: signature,
        choices: choices,
        duplicateDecision: request.duplicateDecision
      });
    });

    // 1件でも検証エラーがあれば、案件・候補のどちらにも書き込まない。
    if (validationErrors.length) return { items: [], errors: validationErrors };

    // The UI preview can be stale. Recheck stored jobs, pending candidates and
    // edited siblings together, after acquiring the same lock used for writes.
    var batchItems = prepared.filter(function(entry) { return !entry.existing; }).map(function(entry) {
      return { intakeId: entry.intakeKey, order: entry.order };
    });
    var duplicateErrors = [];
    prepared.forEach(function(entry) {
      if (entry.existing) return;
      var duplicate = IntakeDuplicates.inspect({
        order: entry.order, intakeId: entry.intakeKey, jobs: jobs, intakes: intakeItems, batchItems: batchItems
      });
      if (!duplicate.matches.length) return;
      if (!IntakeDuplicates.decisionAccepted(duplicate, entry.duplicateDecision)) {
        duplicateErrors.push({ intakeId: entry.intakeId, code: "INTAKE_DUPLICATE", message: duplicate.message,
          matches: duplicate.matches, duplicateSignature: duplicate.duplicateSignature });
        return;
      }
      entry.confirmedDuplicate = duplicate;
    });
    if (duplicateErrors.length) return { items: [], errors: duplicateErrors };

    var savedItems = [];
    var runtimeErrors = [];
    var learning = {};
    prepared.forEach(function(entry) {
      try {
        var job = entry.existing;
        var alreadyApproved = entry.candidateStatus === "approved";
        var receipt = entry.receipt;
        var retry = Boolean(receipt);
        if (alreadyApproved && (!receipt || receipt.audited)) {
          savedItems.push({ intakeId: entry.intakeId, job: decorateJobForResponse_(job), learningNotice: "" });
          return;
        }
        if (!receipt) {
          receipt = { signature: entry.signature, actor: access && access.email || "", audited: false };
          // An older saved job has no record of the original learning choices.
          if (job) receipt.legacy = true;
          if (job || !entry.choices.learnProduct) receipt.learningDone = true;
          if (!job) recordIntakeDuplicateDecision_(entry.candidate, entry.confirmedDuplicate, receipt);
          else writeIntakeApproval_(entry.candidate, receipt);
        }
        var requestId = entry.order.requestId;
        if (!job) {
          job = saveJobUnlocked_(entry.order, null, jobRows, receipt);
        } else if (retry && !alreadyApproved && !receipt.legacy) {
          job = finishRetriedJobSave_(entry.order, job, jobRows);
          if (!loggedRequestEntityIds_("job.create", "job", requestId).has(job.id)) {
            appendLog_("job.create", "job", job.id, { version: 1, sourceType: job.sourceType, requestId: requestId }, receipt.actor);
          }
        }
        var learningNotice = "";
        if (!alreadyApproved) {
          ensureIntakeDuplicateLog_(entry.candidate, job, Boolean(entry.existing), receipt.legacy ? undefined : requestId, receipt.actor);
          if (!receipt.learningDone && typeof learnIntakeProduct_ === "function") {
            learningNotice = learnIntakeProduct_(entry.candidate, entry.normalized, entry.choices, receipt, learning);
            receipt.learningDone = true;
            delete receipt.learningPlan;
            writeIntakeApproval_(entry.candidate, receipt);
          }
        }
        if (!retry || !loggedRequestEntityIds_("intake.approve", "intake", requestId).has(entry.intakeKey)) {
          appendLog_("intake.approve", "intake", entry.intakeId, { jobId: job.id, requestId: requestId }, receipt.actor);
        }
        if (!alreadyApproved) updateIntakeStatus_(entry.intakeId, "approved", entry.candidate._rowNumber);
        receipt.audited = true;
        writeIntakeApproval_(entry.candidate, receipt);
        savedItems.push({ intakeId: entry.intakeId, job: entry.existing ? decorateJobForResponse_(job) : job, learningNotice: learningNotice || "" });
      } catch (error) {
        delete learning.records;
        runtimeErrors.push({ intakeId: entry.intakeId, message: bulkApprovalErrorMessage_(error) });
      }
    });
    return { items: savedItems, errors: runtimeErrors };
  });
}

function recordIntakeDuplicateDecision_(candidate, duplicate, receipt) {
  var parsed = candidate.parsed || {};
  if (duplicate) {
    parsed._duplicateApproval = {
      action: "add_separate", signature: duplicate.duplicateSignature, at: new Date().toISOString(),
      matches: duplicate.matches.map(function(match) {
        return { kind: match.kind, id: match.id, status: match.status, reasons: match.reasons };
      })
    };
  } else {
    delete parsed._duplicateApproval;
  }
  candidate.parsed = parsed;
  writeIntakeApproval_(candidate, receipt);
}

function writeIntakeApproval_(candidate, receipt) {
  candidate.parsed = candidate.parsed || {};
  candidate.parsed._approval = receipt;
  getSpreadsheet_().getSheetByName(APP.SHEETS.INTAKE)
    .getRange(candidate._rowNumber, APP.INTAKE_HEADERS.indexOf("parsedJson") + 1).setValue(JSON.stringify(candidate.parsed));
}

function ensureIntakeDuplicateLog_(candidate, job, retry, requestId, actor) {
  var decision = candidate && candidate.parsed && candidate.parsed._duplicateApproval;
  if (!decision || decision.action !== "add_separate" || !decision.signature || !Array.isArray(decision.matches)) return;
  if (retry) {
    var recorded = requestId && loggedRequestEntityIds_("intake.add_separate", "intake", requestId).has(String(candidate.id));
    if (!requestId) recorded = readRows_(APP.SHEETS.LOG, APP.LOG_HEADERS).some(function(row) {
      return String(row.action) === "intake.add_separate" && String(row.entityType) === "intake" && String(row.entityId) === String(candidate.id);
    });
    if (recorded) return;
  }
  appendLog_("intake.add_separate", "intake", candidate.id, {
    jobId: job.id, decision: "add_separate", duplicateSignature: decision.signature,
    confirmedAt: decision.at, matches: decision.matches, requestId: requestId
  }, actor);
}

function normalizeBulkIntakeOrder_(intakeId, input, candidate) {
  var order = IntakeDuplicates.approvalOrder(input, candidate && candidate.parsed);
  order.sourceType = "intake";
  order.sourceRef = intakeId;
  order.requestId = "intake-materials:" + intakeId;
  order.labelPrintStatus = "waiting";
  order.labelPrintedAt = "";
  order.shippingStatus = "not_ready";
  order.archived = false;
  order.priority = "normal";
  order.completedAt = "";
  order.stages = {};
  APP.STAGES.forEach(function(key) {
    order.stages[key] = { status: "not_started", assignee: "" };
  });

  var rawQuantity = order.quantity;
  var quantity = typeof rawQuantity === "boolean" ? NaN : Number(rawQuantity);
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 1000000) {
    throw new Error("数量を原本と確認し、1以上の整数で入力してください。");
  }
  // 納期・得意先・品名・分類などの共通ルールは通常の案件正規化へ委譲する。
  return { order: order, normalized: normalizeJobInput_(order, null) };
}

function findIntakeApprovalJob_(jobs, intakeId, candidate, intakeItems) {
  var direct = (jobs || []).find(function(job) {
    return String(job.sourceType || "") === "intake" && String(job.sourceRef || "") === intakeId;
  });
  if (direct) return direct;

  // 旧 approveIntake は候補の sourceType/sourceRef をそのまま保存していた。
  // 既存データも対応する案件として扱い、一括再実行で重複を作らない。
  if (!candidate || !candidate.sourceRef) return null;
  var sibling = hasIntakeSourceSibling_(candidate, intakeItems);
  // 旧形式の sourceRef が複数候補で共有されている場合、どの案件か特定できない。
  if (sibling) return null;
  return (jobs || []).find(function(job) {
    return String(job.sourceType || "") === String(candidate.sourceType || "") &&
      String(job.sourceRef || "") === String(candidate.sourceRef || "");
  }) || null;
}

function hasIntakeSourceSibling_(candidate, intakeItems) {
  if (!candidate || !candidate.sourceRef) return false;
  return (intakeItems || []).some(function(item) {
    return String(item.id || "") !== String(candidate.id || "") &&
      String(item.sourceType || "") === String(candidate.sourceType || "") &&
      String(item.sourceRef || "") === String(candidate.sourceRef || "");
  });
}

function hasAmbiguousLegacyIntakeJob_(jobs, candidate, intakeItems) {
  if (!hasIntakeSourceSibling_(candidate, intakeItems)) return false;
  return (jobs || []).some(function(job) {
    return String(job.sourceType || "") === String(candidate.sourceType || "") &&
      String(job.sourceRef || "") === String(candidate.sourceRef || "");
  });
}

function bulkApprovalErrorMessage_(error) {
  return error && error.message ? String(error.message) : "一括承認に失敗しました。";
}

function findIntakeRejectionJob_(jobs, candidate) {
  if (!candidate) return null;
  var intakeId = String(candidate.id || "");
  var direct = (jobs || []).find(function(job) {
    return String(job.sourceType || "") === "intake" && String(job.sourceRef || "") === intakeId;
  });
  if (direct) return direct;

  // 旧 rejectIntake/approveIntake は候補の sourceType/sourceRef をそのまま保存した。
  // 既存案件も候補との紐付きを保護し、候補の削除で案件を孤立させない。
  if (!candidate.sourceRef) return null;
  return (jobs || []).find(function(job) {
    return String(job.sourceType || "") === String(candidate.sourceType || "") &&
      String(job.sourceRef || "") === String(candidate.sourceRef || "");
  }) || null;
}

function rejectionErrorMessage_(error) {
  return error && error.message ? String(error.message) : "取込候補の削除に失敗しました。";
}

/**
 * 取込候補を複数選択で非表示化する。候補行は物理削除せず、rejected 状態にする。
 * 承認済み候補や既存案件に紐づく候補は、誤操作や競合から保護する。
 */
function rejectIntakes(input) {
  requireEditorAccess_();
  ensureSystem_();
  var requested = input && Array.isArray(input.intakeIds) ? input.intakeIds : null;
  if (!requested || !requested.length || requested.length > 100) throw new Error("1〜100件を選択してください。");
  var requestId = input.requestId;
  if (requestId !== undefined && (typeof requestId !== "string" || !requestId.trim() || requestId.length > 120)) {
    throw new Error("取込削除のリクエストIDが不正です。");
  }

  return withDocumentLock_(function() {
    var access = requireEditorAccess_();
    var intakeItems = readIntake_({ includeRowNumber: true });
    var jobs = readJobs_();
    var prepared = [];
    var validationErrors = [];
    var seen = {};

    for (var index = 0; index < requested.length; index += 1) {
      var rawIntakeId = requested[index];
      var intakeId = typeof rawIntakeId === "string" ? rawIntakeId.trim() : "";
      var duplicate = Object.prototype.hasOwnProperty.call(seen, intakeId);
      seen[intakeId] = true;
      var candidate = intakeItems.find(function(item) { return String(item.id || "") === intakeId; });
      var candidateStatus = candidate ? String(candidate.status || "pending") : "";
      var linkedJob = findIntakeRejectionJob_(jobs, candidate);
      var message = "";

      if (duplicate) message = "同じ取込候補が重複しています。";
      if (!intakeId || typeof rawIntakeId !== "string") message = message || "取込候補IDが不正です。";
      if (!candidate) message = message || "この候補は処理済みか、見つかりません。";
      if (candidateStatus === "approved") message = message || "承認済みの取込候補は削除できません。";
      if (linkedJob) message = message || "この候補に紐づく案件が存在するため削除できません。";
      if (candidate && ["pending", "rejected", "approved"].indexOf(candidateStatus) < 0) {
        message = message || "この候補は処理済みか、見つかりません。";
      }

      if (message) validationErrors.push({ intakeId: intakeId, message: message });
      prepared.push({ intakeId: intakeId, candidateStatus: candidateStatus, candidate: candidate });
    }

    // 入力検証に失敗した場合は全件を書き込まず、呼び出し側が安全に修正して再試行できるようにする。
    if (validationErrors.length) return { items: [], errors: validationErrors };

    var rejectedItems = [];
    var runtimeErrors = [];
    prepared.forEach(function(entry) {
      try {
        var parsed = entry.candidate.parsed || {};
        if (entry.candidateStatus === "pending") {
          var audit = { action: "intake.reject", actor: access && access.email || "",
            detail: { requestId: requestId || "intake-reject:" + entry.intakeId } };
          parsed._rejection = audit;
          updateIntakeStatus_(entry.intakeId, "rejected", entry.candidate._rowNumber, { parsed: parsed });
          appendLog_(audit.action, "intake", entry.intakeId, audit.detail, audit.actor);
        } else if (parsed._rejection) {
          ensureOperationAudit_(parsed._rejection, "intake", entry.intakeId);
        }
        rejectedItems.push({ intakeId: entry.intakeId });
      } catch (error) {
        runtimeErrors.push({ intakeId: entry.intakeId, message: rejectionErrorMessage_(error) });
      }
    });
    return { items: rejectedItems, errors: runtimeErrors };
  });
}

function rejectIntake(input) {
  requireEditorAccess_();
  if (!input || !input.intakeId) throw new Error("取込候補を特定できません。");
  var result = rejectIntakes({ intakeIds: [input.intakeId], requestId: input.requestId });
  if (result.errors && result.errors.length) throw new Error(result.errors[0].message);
  return { ok: true };
}

function ensureOperationAudit_(audit, entityType, entityId) {
  if (!loggedRequestEntityIds_(audit.action, entityType, audit.detail.requestId, audit.detail.version).has(String(entityId))) {
    appendLog_(audit.action, entityType, entityId, audit.detail, audit.actor);
  }
}

function loggedRequestEntityIds_(action, entityType, requestId, version) {
  var ids = new Set();
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.LOG);
  var lastRow = sheet ? sheet.getLastRow() : 0;
  if (lastRow < 2) return ids;
  var detailColumn = APP.LOG_HEADERS.indexOf("detailJson");
  var actionColumn = APP.LOG_HEADERS.indexOf("action");
  var typeColumn = APP.LOG_HEADERS.indexOf("entityType");
  var idColumn = APP.LOG_HEADERS.indexOf("entityId");
  var rows = sheet.getRange(2, detailColumn + 1, lastRow - 1, 1)
    .createTextFinder('"requestId":' + JSON.stringify(requestId)).matchCase(true).findAll()
    .map(function(range) { return range.getRow(); }).sort(function(a, b) { return a - b; });
  // Logs for a batch are usually contiguous. Read only the matching runs.
  for (var i = 0; i < rows.length;) {
    var start = rows[i++], end = start;
    while (rows[i] === end + 1) end = rows[i++];
    sheet.getRange(start, 1, end - start + 1, APP.LOG_HEADERS.length).getValues().forEach(function(row) {
      if (row[actionColumn] !== action || row[typeColumn] !== entityType) return;
      try {
        var detail = JSON.parse(row[detailColumn]);
        if (detail.requestId === requestId && (version === undefined || detail.version === version)) ids.add(String(row[idColumn]));
      } catch (error) {
        // Ignore a malformed historical log entry.
      }
    });
  }
  return ids;
}

function appendLog_(action, entityType, entityId, detail, actor) {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.LOG);
  if (!sheet) return;
  var email = actor || "";
  if (actor === undefined || actor === null) {
    try { email = requireAppAccess_().email; } catch (error) { email = ""; }
  }
  sheet.appendRow(sheetValues_([[new Date().toISOString(), action, entityType, entityId, email, JSON.stringify(detail || {})]])[0]);
}
