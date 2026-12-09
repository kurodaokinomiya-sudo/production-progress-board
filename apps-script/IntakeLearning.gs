function readIntakeLearningRecords_() {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.LEARNING);
  var records = Object.create(null);
  if (!sheet || sheet.getLastRow() < 2) return records;
  sheet.getRange(2, 1, sheet.getLastRow() - 1, APP.LEARNING_HEADERS.length).getValues().forEach(function(row, index) {
    if (!row[0] || !row[1]) return;
    var rule;
    try { rule = JSON.parse(String(row[1])); } catch (error) { throw new Error("保存した製品補完の形式が不正です。補完一覧を確認してください。"); }
    if (!rule || rule.key !== String(row[0])) throw new Error("保存した製品補完の識別情報が一致しません。");
    if (records[rule.key]) throw new Error("同じ製品補完が重複しています。補完一覧を確認してください。");
    records[rule.key] = { rule: rule, rowNumber: index + 2 };
  });
  return records;
}

function activeIntakeLearningRules_(records) {
  return IntakeLearning.sanitizeRules(Object.keys(records).map(function(key) { return records[key].rule; })
    .filter(function(rule) { return rule.disabled !== true; }));
}

function readIntakeLearningRules_() {
  return activeIntakeLearningRules_(readIntakeLearningRecords_());
}

function writeIntakeLearningRule_(rule, knownRow) {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.LEARNING);
  if (!sheet) throw new Error("製品補完の保存先が見つかりません。");
  var value = JSON.stringify(rule);
  if (value.length > 15000) throw new Error("製品補完が長すぎます。備考を短くしてください。");
  var found = [];
  if (knownRow === undefined && sheet.getLastRow() >= 2) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().forEach(function(row, index) {
      if (String(row[0]) === rule.key) found.push(index + 2);
    });
  }
  if (found.length > 1) throw new Error("同じ製品補完が重複しています。補完一覧を確認してください。");
  var row = knownRow || (found.length ? found[0] : sheet.getLastRow() + 1);
  sheet.getRange(row, 1, 1, APP.LEARNING_HEADERS.length).setValues(sheetValues_([[rule.key, value, rule.updatedAt]]));
  return row;
}

function getIntakeLearningRules() {
  requireEditorAccess_();
  ensureSystem_();
  return { rules: readIntakeLearningRules_() };
}

function forgetIntakeLearningRule(input) {
  requireEditorAccess_();
  if (!input || typeof input.key !== "string" || !input.key || input.key.length > 2500 || typeof input.intakeId !== "string") {
    throw new Error("製品補完を特定できません。一覧を開き直してください。");
  }
  ensureSystem_();
  return withDocumentLock_(function() {
    requireEditorAccess_();
    var rules = readIntakeLearningRules_();
    var current = rules.find(function(rule) { return rule.key === input.key; });
    if (!current) return { rules: rules };
    if (current.intakeId !== input.intakeId) throw new Error("この製品補完が別の画面で更新されています。一覧を開き直してください。");
    writeIntakeLearningRule_(Object.assign({}, current, { disabled: true, updatedAt: new Date().toISOString() }));
    appendLog_("intake.learning.forget", "product", current.key, { intakeId: current.intakeId });
    return { rules: readIntakeLearningRules_() };
  });
}

function intakeLearningRevision_(rule) {
  return rule ? JSON.stringify([rule.intakeId, rule.updatedAt, rule.disabled === true]) : "";
}

// Store the intended change before writing the learning row. A retry can
// identify its own write and must leave a later correction or removal intact.
function learnIntakeProduct_(candidate, job, request, receipt, batch) {
  var records = batch.records || (batch.records = readIntakeLearningRecords_());
  var plan = receipt.learningPlan;
  if (!plan) {
    var now = new Date().toISOString();
    var result = IntakeLearning.remember({ rules: activeIntakeLearningRules_(records), parsed: candidate.parsed || {}, order: job,
      intakeId: String(candidate.id), includeNote: request.learnNote, editedFields: request.editedFields, updatedAt: now });
    if (!result.changed) return result.message || "";
    var key = result.rule ? result.rule.key : result.removedKey;
    var previous = records[key] && records[key].rule;
    var desired = result.rule || Object.assign({}, previous, { disabled: true, intakeId: String(candidate.id), updatedAt: now });
    plan = { rule: desired, expected: intakeLearningRevision_(previous), notice: result.message || "" };
    receipt.learningPlan = plan;
    writeIntakeApproval_(candidate, receipt);
  }
  var rule = plan.rule;
  var current = records[rule.key];
  var revision = intakeLearningRevision_(current && current.rule);
  var written = revision === intakeLearningRevision_(rule);
  if (!written && revision !== plan.expected) return "案件は反映しました。別の確認で更新された製品補完を保持しました。";
  if (!written) {
    var row = writeIntakeLearningRule_(rule, current ? current.rowNumber : 0);
    records[rule.key] = { rowNumber: row, rule: rule };
  }
  var action = rule.disabled ? "intake.learning.forget" : "intake.learning.update";
  var requestId = "intake-materials:" + candidate.id;
  if (!written || !loggedRequestEntityIds_(action, "product", requestId).has(rule.key)) {
    var detail = { intakeId: String(candidate.id), requestId: requestId };
    if (!rule.disabled) { detail.fields = rule.fields; detail.note = Boolean(rule.note); }
    appendLog_(action, "product", rule.key, detail, receipt.actor);
  }
  return plan.notice;
}
