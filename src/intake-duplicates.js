/* Shared by the browser, MockApi and Apps Script. Order content alone is not an identity. */
var IntakeDuplicates = (function () {
  "use strict";

  function text(value) {
    return String(value === undefined || value === null ? "" : value).trim();
  }

  function key(value) {
    var valueText = text(value);
    try { valueText = valueText.normalize("NFKC"); } catch (ignore) { /* Keep the original on older engines. */ }
    return valueText.replace(/[‐‑–−－]/g, "-").replace(/[\s\u3000]+/g, "").toLocaleLowerCase("ja");
  }

  function first(source, names) {
    for (var index = 0; index < names.length; index += 1) {
      if (text(source && source[names[index]])) return text(source[names[index]]);
    }
    return "";
  }

  function identity(order) {
    order = order || {};
    return {
      customer: text(order.customer),
      serialNo: text(order.serialNo),
      externalOrderNo: first(order, ["externalOrderNo", "externalOrderId", "purchaseOrderNo", "orderNo", "purchaseNo"]),
      externalLineNo: first(order, ["externalLineNo", "externalLineId", "orderLineNo", "lineNo", "itemNo"])
    };
  }

  function reasons(order, other) {
    var left = identity(order), right = identity(other), found = [];
    if (!key(left.customer) || key(left.customer) !== key(right.customer)) return found;
    if (key(left.serialNo) && key(left.serialNo) === key(right.serialNo)) {
      found.push("同じ得意先・連番（" + left.serialNo + "）");
    }
    if (key(left.externalOrderNo) && key(left.externalOrderNo) === key(right.externalOrderNo)) {
      if (key(left.externalLineNo) && key(right.externalLineNo)) {
        if (key(left.externalLineNo) === key(right.externalLineNo)) found.push("同じ得意先・外部注文番号・明細番号（" + left.externalOrderNo + " / " + left.externalLineNo + "）");
      } else {
        found.push("同じ得意先・外部注文番号（" + left.externalOrderNo + "、明細番号を確認）");
      }
    }
    return found;
  }

  function summary(kind, id, status, order, matchReasons) {
    var orderIdentity = identity(order);
    return {
      kind: kind, id: text(id), status: status,
      customer: orderIdentity.customer, serialNo: orderIdentity.serialNo,
      externalOrderNo: orderIdentity.externalOrderNo, externalLineNo: orderIdentity.externalLineNo,
      product: text(order.product), productCode: text(order.productCode), quantity: order.quantity === undefined || order.quantity === null ? "" : order.quantity,
      dueDate: text(order.dueDate), reasons: matchReasons,
      version: Number(order.version || 0)
    };
  }

  function fingerprint(order) {
    var orderIdentity = identity(order);
    return [key(orderIdentity.customer), key(orderIdentity.serialNo), key(orderIdentity.externalOrderNo), key(orderIdentity.externalLineNo),
      text(order.product), text(order.productCode), text(order.quantity), text(order.dueDate)];
  }

  function hash(value) {
    var firstHash = 2166136261, secondHash = 5381;
    for (var index = 0; index < value.length; index += 1) {
      firstHash = Math.imul(firstHash ^ value.charCodeAt(index), 16777619);
      secondHash = Math.imul(secondHash, 33) ^ value.charCodeAt(index);
    }
    return (firstHash >>> 0).toString(16) + "-" + (secondHash >>> 0).toString(16);
  }

  function reviewRevision(candidate) {
    var parsed = Object.assign(Object.create(null), candidate.parsed);
    // An approval retry may have recorded the duplicate audit before saving the job.
    delete parsed._duplicateApproval;
    delete parsed._approval;
    var content = [candidate.id, candidate.updatedAt || "", candidate.sourceType || "",
      candidate.sourceRef || "", candidate.originalText || "", parsed];
    return hash(JSON.stringify(content, function(key, value) {
      if (!value || typeof value !== "object" || Array.isArray(value)) return value;
      return Object.fromEntries(Object.keys(value).sort().map(function(name) { return [name, value[name]]; }));
    }));
  }

  var approvalTextFields = ["customer", "product", "productCode", "dueDate", "serialNo", "category",
    "specLength", "specShape", "bladeWidth", "note", "externalOrderNo", "externalLineNo"];
  var learningFields = ["product", "productCode", "category", "specLength", "specShape", "bladeWidth"];
  var approvalConflictMessage = "この候補は別の内容で反映されています。入力は保持しています。反映済みの案件と照合してください。";

  function approvalOrder(input, parsed) {
    input = input || {};
    var order = {};
    approvalTextFields.forEach(function(field) { order[field] = text(input[field]); });
    var external = identity(parsed);
    order.externalOrderNo = external.externalOrderNo || order.externalOrderNo;
    order.externalLineNo = external.externalLineNo || order.externalLineNo;
    order.quantity = input.quantity;
    order.stockPlannedQuantity = input.stockPlannedQuantity;
    return order;
  }

  function approvalContent(order) {
    return approvalTextFields.map(function(field) { return text(order[field]); })
      .concat(Number(order.quantity), Number(order.stockPlannedQuantity || 0));
  }

  function approvalChoices(request) {
    var learnProduct = request.learnProduct === true;
    return { learnProduct: learnProduct, learnNote: learnProduct && request.learnNote === true,
      editedFields: learnProduct && Array.isArray(request.editedFields) ? learningFields.filter(function(field) {
        return request.editedFields.indexOf(field) >= 0;
      }) : null };
  }

  function approvalSignature(order, choices) {
    return JSON.stringify([approvalContent(order), choices.learnProduct, choices.learnNote, choices.editedFields]);
  }

  function approvalFromSignature(signature) {
    try {
      var value = JSON.parse(signature);
      if (!Array.isArray(value) || !Array.isArray(value[0]) || value[0].length !== approvalTextFields.length + 2) return null;
      var order = Object.fromEntries(approvalTextFields.map(function(field, index) { return [field, value[0][index]]; }));
      order.quantity = value[0][approvalTextFields.length];
      order.stockPlannedQuantity = value[0][approvalTextFields.length + 1];
      var choices = approvalChoices({ learnProduct: value[1], learnNote: value[2], editedFields: value[3] });
      return approvalSignature(order, choices) === signature ? Object.assign({ order: order }, choices) : null;
    } catch (error) { return null; }
  }

  function inspect(options) {
    options = options || {};
    var order = options.order || {}, intakeId = text(options.intakeId), matches = [];
    var batchItems = Array.isArray(options.batchItems) ? options.batchItems : [];
    var batchById = Object.create(null);
    batchItems.forEach(function(entry) { if (entry) batchById[text(entry.intakeId)] = entry; });
    (options.jobs || []).forEach(function(job) {
      if (!job || (intakeId && text(job.sourceType) === "intake" && text(job.sourceRef) === intakeId)) return;
      var matchReasons = reasons(order, job);
      if (!matchReasons.length) return;
      var status = job.archived === true || text(job.archived).toLowerCase() === "true" ? "archived"
        : job.shippingStatus === "shipped" ? "completed" : "active";
      matches.push(summary("job", job.id, status, job, matchReasons));
    });
    var seenIntakes = Object.create(null);
    (options.intakes || []).forEach(function(item) {
      if (!item || text(item.id) === intakeId || text(item.status || "pending") !== "pending") return;
      var otherId = text(item.id), batch = batchById[otherId];
      seenIntakes[otherId] = true;
      var otherOrder = batch ? (batch.order || {}) : (item.parsed || {});
      var matchReasons = reasons(order, otherOrder);
      if (matchReasons.length) matches.push(summary(batch ? "batch" : "intake", otherId, "pending", otherOrder, matchReasons));
    });
    // Also cover edited batch rows when the caller only supplied a pending subset.
    batchItems.forEach(function(entry) {
      if (!entry || text(entry.intakeId) === intakeId || seenIntakes[text(entry.intakeId)]) return;
      var matchReasons = reasons(order, entry.order || {});
      if (matchReasons.length) matches.push(summary("batch", entry.intakeId, "pending", entry.order || {}, matchReasons));
    });
    matches.sort(function(left, right) {
      var leftKey = left.kind + ":" + left.id, rightKey = right.kind + ":" + right.id;
      return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
    });
    var signatureValue = JSON.stringify([intakeId, fingerprint(order), matches.map(function(match) {
      return [match.kind, match.id, match.status, match.version, fingerprint(match), match.reasons];
    })]);
    return {
      matches: matches,
      duplicateSignature: matches.length ? "intake-duplicate-v1:" + hash(signatureValue) : "",
      message: matches.length ? "同じ注文の可能性があります。一致する案件・候補を確認してください。" : ""
    };
  }

  function identityChanged(order, previous) {
    if (!previous) return true;
    var current = identity(order), before = identity(previous);
    return Object.keys(current).some(function(field) { return key(current[field]) !== key(before[field]); });
  }

  function inspectManual(order, jobs, previous) {
    var others = previous ? jobs.filter(function(job) { return text(job.id) !== text(previous.id); }) : jobs;
    var result = inspect({ order: order, jobs: others });
    if (previous && result.matches.length) {
      result.duplicateSignature = "job-edit-v1:" + hash(JSON.stringify([previous.id, previous.version, result.duplicateSignature]));
    }
    return result;
  }

  function decisionAccepted(duplicate, decision) {
    return Boolean(duplicate && duplicate.matches && duplicate.matches.length && decision && decision.action === "add_separate" &&
      text(decision.signature) === duplicate.duplicateSignature);
  }

  return Object.freeze({
    identity: identity, identityChanged: identityChanged, reasons: reasons, inspect: inspect, decisionAccepted: decisionAccepted, reviewRevision: reviewRevision,
    approvalOrder: approvalOrder, approvalContent: approvalContent, approvalChoices: approvalChoices,
    approvalSignature: approvalSignature, approvalFromSignature: approvalFromSignature, inspectManual: inspectManual,
    approvalConflictMessage: approvalConflictMessage
  });
}());
