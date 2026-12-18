/* Finished Tezoe stock rules shared by Apps Script and the browser API. */
var FinishedStock = (function () {
  "use strict";
  var MAX_QUANTITY = 1000000;
  var MAX_NOTE_LENGTH = 1000;
  var ACTIONS = ["opening", "receive", "ship", "reverse", "schedule", "note"];
  var CATALOG = [
    { id: "26001", code: "26001", name: "Tezoe スタンツェ 直上", family: "スタンツェ", shape: "直・上向", identificationColor: "赤" },
    { id: "26002", code: "26002", name: "Tezoe スタンツェ 直下", family: "スタンツェ", shape: "直・下向", identificationColor: "青" },
    { id: "26011", code: "26011", name: "Tezoe スタンツェ 弱弯上", family: "スタンツェ", shape: "弱弯・上向", identificationColor: "赤" },
    { id: "26012", code: "26012", name: "Tezoe スタンツェ 弱弯下", family: "スタンツェ", shape: "弱弯・下向", identificationColor: "青" },
    { id: "26021", code: "26021", name: "Tezoe スタンツェ 強弯上", family: "スタンツェ", shape: "強弯・上向", identificationColor: "赤" },
    { id: "26022", code: "26022", name: "Tezoe スタンツェ 強弯下", family: "スタンツェ", shape: "強弯・下向", identificationColor: "青" },
    { id: "35002", code: "35002", name: "Tezoe ケリソン 直上35°", family: "ケリソン", shape: "直・上向35°", identificationColor: "紫", bladeWidthMm: 2 }
  ];
  function text(value) { return String(value === undefined || value === null ? "" : value).trim(); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function fail(message) { throw new Error("FINISHED_STOCK_INVALID: " + message); }
  function safeInteger(value, min, max, label) {
    if (typeof value === "boolean" || value === "" || value === null || value === undefined) fail((label || "数量") + "は整数で入力してください。");
    var n = Number(value);
    if (!Number.isSafeInteger(n) || n < min || n > max) fail((label || "数量") + "は" + min + "〜" + max + "の整数で入力してください。");
    return n;
  }
  function normalizePlannedQuantity(value, total) {
    if (value === undefined || value === null || value === "") value = 0;
    var totalNumber = total === "" || total === null || total === undefined ? 0 : Number(total);
    if (typeof total === "boolean" || !isFinite(totalNumber) || totalNumber < 0) fail("製造総数量を確認してください。");
    var quantity = safeInteger(value, 0, MAX_QUANTITY, "在庫予定数量");
    if (quantity > 0 && (!Number.isSafeInteger(totalNumber) || totalNumber > MAX_QUANTITY)) fail("製造総数量を整数で確認してください。");
    if (quantity > totalNumber) fail("在庫予定数量は製造総数量以下にしてください。");
    return quantity;
  }
  function isTezoe(job) { return /tezoe|テゾエ|テッツェ/i.test(text(job && job.product).normalize("NFKC")); }
  function customProduct(job) {
    var definition = {};
    ["productCode", "product", "specLength", "specShape", "bladeWidth"].forEach(function (field) {
      definition[field] = text(job[field]).normalize("NFKC").replace(/\s+/g, " ");
      if (definition[field].length > 500) fail("Tezoe製品の仕様は500文字以内で入力してください。");
    });
    definition.productCode = definition.productCode.toUpperCase();
    var identity = Object.keys(definition).map(function (field) { return definition[field].toLowerCase(); });
    var specifications = [definition.specLength, definition.specShape, definition.bladeWidth].filter(function (value) {
      return value && definition.product.toLowerCase().indexOf(value.toLowerCase()) < 0;
    });
    return {
      id: "tezoe-" + hash(identity), code: definition.productCode, name: [definition.product].concat(specifications).join(" / "),
      shape: definition.specShape, bladeWidth: definition.bladeWidth, specLength: definition.specLength,
      custom: true, definition: definition
    };
  }
  function catalog(jobs, events) {
    var products = clone(CATALOG), byId = Object.create(null);
    products.forEach(function (product) { byId[product.id] = product; });
    (events || []).forEach(function (event) {
      if (!event || !event.productDefinition) return;
      var definition = event.productDefinition;
      if (typeof definition !== "object" || Array.isArray(definition) ||
          ["productCode", "product", "specLength", "specShape", "bladeWidth"].some(function (field) { return typeof definition[field] !== "string"; })) fail("Tezoe製品の登録履歴が不正です。");
      // Earlier versions accepted contradictory numbers on custom products.
      // Keep the recorded identity for display and reversal.
      var product = productFor(definition, { historicalDefinition: true });
      if (!product || !product.custom || product.id !== event.productId) fail("在庫履歴の製品と登録仕様が一致しません。");
      if (!byId[product.id]) { products.push(product); byId[product.id] = product; }
    });
    (jobs || []).forEach(function (job) {
      var product;
      try { product = productFor(job); } catch (error) { return; }
      if (product && !byId[product.id]) { products.push(product); byId[product.id] = product; }
    });
    return products;
  }
  // Use the same spelling normalization at the save boundary and product lookup.
  // The previous identity keeps linked history protected during product edits.
  function needsJobValidation(job, previous) {
    return [job, previous].some(function (entry) { return entry && (Number(entry.stockPlannedQuantity || 0) > 0 || isTezoe(entry)); });
  }
  function productNumberIssue(code, product) {
    if (!code) return "";
    var embedded = product.match(/(?:^|[^A-Z0-9]|TEZOE)((?:260|350)\d{2})(?=$|[^A-Z0-9])/gi) || [];
    for (var i = 0; i < embedded.length; i++) {
      var inName = embedded[i].slice(-5);
      if (inName !== code) return "Tezoeの製品番号と品名が一致しません。品名の " + inName + " と製品番号欄の " + code + " を確認してください。";
    }
    return "";
  }
  function catalogEntry(code, product) {
    if (/特注|試作|custom|special/i.test(product)) return null;
    return CATALOG.find(function (entry) { return entry.code === code; });
  }
  function productSpec(job, product) {
    return (text(job.specShape) + " " + product).normalize("NFKC");
  }
  function validateCatalogDirection(entry, spec, recordedCompletion) {
    var directionUp = /上向|直\s*上/.test(spec) || !recordedCompletion && /[弱強][弯湾彎曲][\s・/、,-]*上/.test(spec);
    var directionDown = /下向|直\s*下/.test(spec) || !recordedCompletion && /[弱強][弯湾彎曲][\s・/、,-]*下/.test(spec);
    var expectedUp = entry.shape.indexOf("上向") >= 0;
    if (directionUp && !expectedUp || directionDown && expectedUp) fail("製品番号と刃向きが一致しません。");
  }
  function validateCatalogWidth(entry, job, recordedCompletion) {
    // Legacy orders can carry the identification color alone or alongside a measurement.
    var value = text(job.bladeWidth).normalize("NFKC");
    if (!value) return;
    // Preserve the old color-only acceptance rule for already fulfilled orders.
    if (recordedCompletion && value.indexOf(entry.identificationColor) >= 0) return;
    var colors = value.match(/[赤青紫]/g) || [];
    if (colors.some(function (color) { return color !== entry.identificationColor; })) fail("製品番号と識別色が一致しません。");
    if (/^[赤青紫]色?$/.test(value)) return;
    var width = value.replace(/\(([^()]+)\)$/, " $1").trim()
      .replace(/^[赤青紫]色?\s*[・\/]?|[・\/]?\s*[赤青紫]色?$/, "").trim();
    var match = width.match(/^(\d+(?:\.\d+)?)\s*(?:mm|ミリ)?$/i);
    if (!match || colors.length > 1 || !isFinite(Number(match[1])) || Number(match[1]) <= 0) fail("刃幅または識別色を確認してください。");
    if (entry.bladeWidthMm && Number(match[1]) !== entry.bladeWidthMm) fail("製品番号" + entry.code + "の刃幅は" + entry.bladeWidthMm + "mmです。");
  }
  function productFor(job, options) {
    job = job || {};
    options = options || {};
    var code = text(job.productCode).normalize("NFKC").toUpperCase();
    var product = text(job.product).normalize("NFKC");
    if (!isTezoe(job)) return null;
    var entry = catalogEntry(code, product);
    var issue = productNumberIssue(code, product);
    if (issue && !(options.historicalDefinition && !entry)) fail(issue);
    if (!entry) {
      var identity = customProduct(job);
      if (issue) identity.identityIssue = issue;
      return identity;
    }
    if (entry.family === "ケリソン" && !/ケリソン|kerrison/i.test(product) || entry.family === "スタンツェ" && /ケリソン|kerrison/i.test(product)) fail("製品番号とTezoe製品名の種類が一致しません。");
    var spec = productSpec(job, product);
    var expected = entry.code === "26011" || entry.code === "26012" ? /弱[弯湾彎曲]/ : entry.code === "26021" || entry.code === "26022" ? /強[弯湾彎曲]/ : /直/;
    var curveKinds = [/直/, /弱[弯湾彎曲]/, /強[弯湾彎曲]/].filter(function (pattern) { return pattern.test(spec); }).length;
    validateCatalogDirection(entry, spec, options.recordedCompletion);
    var hasShape = /(?:直|弱[弯湾彎曲]|強[弯湾彎曲])/.test(spec);
    if (hasShape && (!expected.test(spec) || curveKinds > 1)) fail("製品番号と型が一致しません。");
    var angles = spec.match(/(\d+)\s*°/g) || [];
    if (entry.code === "35002" && angles.some(function (angle) { return angle.replace(/\s|°/g, "") !== "35"; })) fail("製品番号と角度が一致しません。");
    validateCatalogWidth(entry, job, options.recordedCompletion);
    return entry;
  }
  function planned(job) {
    var raw = normalizePlannedQuantity(job && job.stockPlannedQuantity, job && job.quantity);
    var total = Number(job && job.quantity);
    if (FinishedStockOrders.isStockOnly(job) && isTezoe(job) && Number.isSafeInteger(total) && total >= 0 && total <= MAX_QUANTITY) return total;
    return raw;
  }
  function hashStable(value) {
    if (Array.isArray(value)) return "[" + value.map(function (item) { return hashStable(item === undefined ? null : item); }).join(",") + "]";
    if (value && typeof value === "object") return "{" + Object.keys(value).filter(function (key) { return value[key] !== undefined; }).sort().map(function (key) { return JSON.stringify(key) + ":" + hashStable(value[key]); }).join(",") + "}";
    return JSON.stringify(value);
  }
  function hash(value) {
    var input = unescape(encodeURIComponent(hashStable(value))), words = [], length = input.length * 8, primes = [], candidate = 2, index, j;
    while (primes.length < 64) { var prime = true; for (j = 2; j * j <= candidate; j += 1) if (candidate % j === 0) { prime = false; break; } if (prime) primes.push(candidate); candidate += 1; }
    var h = primes.slice(0, 8).map(function (p) { return (Math.sqrt(p) % 1 * 4294967296) | 0; });
    var constants = primes.map(function (p) { return (Math.pow(p, 1 / 3) % 1 * 4294967296) | 0; });
    input += "\x80"; while (input.length % 64 !== 56) input += "\x00";
    for (index = 0; index < input.length; index += 1) words[index >> 2] = (words[index >> 2] || 0) | input.charCodeAt(index) << (24 - index % 4 * 8);
    words.push(Math.floor(length / 4294967296), length | 0);
    function rotr(x, n) { return x >>> n | x << (32 - n); }
    for (index = 0; index < words.length; index += 16) {
      var w = words.slice(index, index + 16), a = h.slice();
      for (j = 0; j < 64; j += 1) {
        if (j >= 16) { var x = w[j - 15], y = w[j - 2]; w[j] = (w[j - 16] + (rotr(x, 7) ^ rotr(x, 18) ^ x >>> 3) + w[j - 7] + (rotr(y, 17) ^ rotr(y, 19) ^ y >>> 10)) | 0; }
        var t1 = (a[7] + (rotr(a[4], 6) ^ rotr(a[4], 11) ^ rotr(a[4], 25)) + (a[4] & a[5] ^ ~a[4] & a[6]) + constants[j] + w[j]) | 0;
        var t2 = ((rotr(a[0], 2) ^ rotr(a[0], 13) ^ rotr(a[0], 22)) + (a[0] & a[1] ^ a[0] & a[2] ^ a[1] & a[2])) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      h = h.map(function (value, position) { return (value + a[position]) | 0; });
    }
    return h.map(function (value) { return (value >>> 0).toString(16).padStart(8, "0"); }).join("");
  }
  function isoDate(value, label) {
    var date = text(value), match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    var parsed = match && new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    if (!match || parsed.toISOString().slice(0, 10) !== date) fail((label || "日付") + "を正しく入力してください。");
    return date;
  }
  function producersFrom(value, required) {
    if (value === undefined || value === null) value = [];
    if (typeof value === "string") value = value.split(/[・、,，\n]+/).map(function (name) { return name.trim(); }).filter(Boolean);
    if (!Array.isArray(value) || value.length > 30 || value.some(function (name) { return typeof name !== "string" || text(name).length > 80; })) fail("製造担当者の形式が不正です。");
    var result = Array.from(new Set(value.map(text).filter(Boolean)));
    if (required && !result.length) fail("製造担当者を記録してください。");
    return result;
  }
  function japanToday(value) {
    var date = value ? new Date(value) : new Date();
    if (!isFinite(date.getTime())) fail("操作日時が不正です。");
    return new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  function normalizeEvents(events) {
    if (!Array.isArray(events)) fail("在庫履歴の形式が不正です。");
    var products = catalog([], events);
    var byId = Object.create(null), requests = Object.create(null), reversed = Object.create(null), productNotes = Object.create(null), histories = [];
    events.forEach(function (source) {
      var event = clone(source);
      if (!event || !text(event.id) || byId[event.id] || !text(event.requestId) || requests[event.requestId] || !/^[a-f0-9]{64}$/.test(text(event.requestHash)) || !isFinite(Date.parse(event.at)) || ACTIONS.indexOf(event.action) < 0) fail("Tezoe在庫履歴が壊れているか重複しています。");
      event.date = isoDate(event.date);
      if (["opening", "receive", "ship"].indexOf(event.action) >= 0) event.quantity = safeInteger(event.quantity, event.action === "opening" ? 0 : 1, MAX_QUANTITY, "数量");
      if (event.action === "schedule") {
        if (!text(event.jobId) || !products.some(function (product) { return product.id === event.productId; }) || ["split", "together"].indexOf(event.shipmentMode) < 0) fail("出荷予定の履歴が不正です。");
        event.stockQuantity = safeInteger(event.stockQuantity, 0, MAX_QUANTITY, "在庫出荷予定数");
        if (event.orderQuantity !== undefined) event.orderQuantity = safeInteger(event.orderQuantity, 0, MAX_QUANTITY, "注文数量");
        if (event.shipDate) isoDate(event.shipDate, "出荷予定日");
        if (event.completionDate) isoDate(event.completionDate, "完成予定日");
      }
      if (event.action === "opening" || event.action === "receive" || event.action === "note") {
        if (!products.some(function (product) { return product.id === event.productId; })) fail("履歴の製品番号が不正です。");
      }
      if (event.action === "note") {
        if (typeof event.note !== "string" || event.note.length > MAX_NOTE_LENGTH) fail("製品の備考履歴が不正です。");
        productNotes[event.productId] = event;
      }
      if (event.action === "reverse") {
        var target = byId[text(event.eventId)];
        if (!target || ["opening", "receive", "ship"].indexOf(target.action) < 0 || reversed[target.id] || event.date < target.date || !text(event.note)) fail("在庫取消の参照または理由が不正です。");
        if (target.action !== "ship" && event.date !== target.date && event.date < target.date) fail("取消日は元の記録日以降にしてください。");
        reversed[target.id] = event;
      }
      byId[event.id] = event; requests[event.requestId] = event; histories.push(event);
    });
    var lots = [], lotById = Object.create(null), activeShipments = [];
    events.forEach(function (event) {
      if (event.action === "opening" || event.action === "receive") {
        if (reversed[event.id]) return;
        var lot = {
          id: event.id, productId: event.productId, lotNo: text(event.lotNo), quantity: event.quantity,
          remainingQuantity: event.quantity, productionDate: text(event.productionDate), producers: Array.isArray(event.producers) ? event.producers.slice() : [],
          stageAssignees: event.stageAssignees || {}, jobId: text(event.jobId), serialNo: text(event.serialNo),
          product: text(event.product), customer: text(event.customer), dueDate: text(event.dueDate), date: event.date, at: event.at, note: text(event.note),
          unknownOrigin: event.action === "opening" && (!event.productionDate || !(event.producers || []).length)
        };
        if (lotById[lot.id]) fail("ロットIDが重複しています。");
        lotById[lot.id] = lot; lots.push(lot);
      }
      if (event.action === "ship" && !reversed[event.id]) activeShipments.push(event);
    });
    activeShipments.forEach(function (event) {
      if (!Array.isArray(event.allocations) || !event.allocations.length) fail("出荷のロット割当がありません。");
      var allocated = 0;
      event.allocations.forEach(function (allocation) {
        var lot = lotById[text(allocation.lotId)], qty = safeInteger(allocation.quantity, 1, MAX_QUANTITY, "出荷数量");
        if (!lot || lot.productId !== event.productId || qty > lot.remainingQuantity || event.date < lot.date || lot.productionDate && event.date < lot.productionDate) fail("在庫履歴の出荷割当が不正です。");
        lot.remainingQuantity -= qty; allocated += qty;
      });
      if (allocated !== event.quantity) fail("出荷数量とロット割当が一致しません。");
    });
    return { events: histories, requests: requests, byId: byId, reversed: reversed, lots: lots, lotById: lotById, activeShipments: activeShipments, productNotes: productNotes };
  }
  function fulfillment(job, events) {
    function quantity(value) {
      if ((typeof value !== "number" && typeof value !== "string") || !text(value)) fail("数量を確認してください。");
      return safeInteger(value, 0, MAX_QUANTITY, "数量");
    }
    try {
      if (!job || !text(job.id) || job.archived || FinishedStockOrders.isStockOnly(job)) return null;
      if (quantity(job.quantity) !== 0 || quantity(job.stockPlannedQuantity) !== 0) return null;
      // Completed stock-only jobs were recorded using the former direction parser.
      // Keep rechecking their recorded quantities and any later reversals.
      var recordedCompletion = job.shippingStatus === "shipped" && job.completionKind === "stock_fulfillment";
      var product = productFor(job, { recordedCompletion: recordedCompletion });
      if (!product) return null;
      var polishing = job.polishing || {};
      var sent = polishing.sentQuantity === undefined ? 0 : quantity(polishing.sentQuantity);
      var returned = polishing.returnedQuantity === undefined ? 0 : quantity(polishing.returnedQuantity);
      if (sent !== returned) return null;
      var state = normalizeEvents(events || []), schedule = null, capturedQuantity = null, jobId = text(job.id);
      // Event append order is the sequence used by snapshot's schedule projection.
      state.events.forEach(function (event, index) {
        if (FinishedStockOrders.isShipmentSchedule(event) && event.jobId === jobId) { schedule = event; capturedQuantity = events[index].orderQuantity; }
      });
      if (!schedule || schedule.productId !== product.id || quantity(capturedQuantity) <= 0) return null;
      var shipments = state.activeShipments.filter(function(event) { return event.orderJobId === jobId; });
      if (shipments.some(function(event) { return !FinishedStockOrders.shipmentMatches(event, job, product.id); })) return null;
      var shipped = 0, date = "";
      shipments.forEach(function (event) {
        shipped += event.quantity;
        if (event.date > date) date = event.date;
      });
      if (!date || shipped !== schedule.orderQuantity) return null;
      return { date: date, orderQuantity: schedule.orderQuantity, shippedQuantity: shipped, productId: product.id };
    } catch (error) {
      return null;
    }
  }
  function fulfillmentReversals(jobs, events) {
    var result = Object.create(null);
    var eligible = jobs.filter(function(job) {
      return !job.archived && job.shippingStatus === "shipped" && job.completionKind === "stock_fulfillment";
    });
    if (!eligible.length || !events.some(function(event) { return event.action === "reverse"; })) return result;
    var state = normalizeEvents(events), orders = Object.create(null);
    eligible.forEach(function(job) { orders[job.id] = { schedule: null, shipped: 0, reversal: null }; });
    state.events.forEach(function(event) {
      if (orders[event.jobId] && FinishedStockOrders.isShipmentSchedule(event)) orders[event.jobId].schedule = event;
    });
    state.events.forEach(function(event) {
      if (event.action !== "ship" && event.action !== "reverse") return;
      var shipment = event.action === "ship" ? event : state.byId[event.eventId];
      var order = orders[shipment.orderJobId], schedule = order && order.schedule;
      if (shipment.action !== "ship" || !schedule || !schedule.orderQuantity || shipment.productId !== schedule.productId) return;
      var wasFulfilled = order.shipped >= schedule.orderQuantity;
      order.shipped += event.action === "ship" ? shipment.quantity : -shipment.quantity;
      if (order.shipped >= schedule.orderQuantity) order.reversal = null;
      else if (wasFulfilled) order.reversal = event;
    });
    // A canceled shipment must account for the missing quantity. A mismatch
    // in the customer's current fields is not evidence of a reversal.
    eligible.forEach(function(job) {
      if (orders[job.id].reversal) result[job.id] = orders[job.id].reversal;
    });
    return result;
  }
  function reopenFulfilledJob(job) {
    var reopened = Object.assign({}, job, { shippingStatus: "not_ready", completedAt: "", completionKind: "" });
    delete reopened.customerShipmentQuantity;
    return reopened;
  }
  function validateShipmentCompletion(job, previous, jobs, events) {
    // Check the destination that is being saved, even when it corrects old
    // data. Preserve the prior manufacturing demand for unscheduled orders.
    var pending = Object.assign({}, job, { shippingStatus: previous.shippingStatus, quantity: previous.quantity, stockPlannedQuantity: previous.stockPlannedQuantity });
    var order = snapshot({ jobs: jobs.map(function(entry) { return entry.id === pending.id ? pending : entry; }), events: events }).orders.find(function(entry) { return entry.jobId === pending.id; });
    if (!order) return;
    // Allocation measures stock currently on hand. A saved shipment target
    // remains due even when no lot is available to reserve against it.
    var stockRemaining = Number(order.hasSchedule ? order.stockTargetQuantity : order.allocatedQuantity) || 0;
    if (stockRemaining > 0) throw new Error("在庫からの出荷予定分が残っています。Tezoe製品在庫で実際の出荷を記録するか、出荷予定を調整してください。");
    // Unscheduled legacy orders derive demand from their manufacturing plan;
    // only an explicit order quantity is independent of that plan.
    var orderProduction = Math.max(0, Number(job.quantity || 0) - planned(job));
    if (order.hasSchedule && Number(order.remainingQuantity) > orderProduction) throw new Error("注文数量を満たす製造分が不足しています。製造計画または出荷予定を確認してください。");
  }
  // The operator may enter different actual producers. Bind the reviewed
  // assignment and remainder independently of those editable lot fields.
  function receiptPlan(job, product, quantity, received) {
    var assignees = Object.keys(job.stages || {}).reduce(function (out, key) {
      out[key] = text(job.stages[key] && job.stages[key].assignee);
      return out;
    }, {});
    var plan = {
      jobId: text(job.id), productId: product.id, product: product.name,
      customer: text(job.customer), serialNo: text(job.serialNo),
      quantity: quantity - received, plannedQuantity: quantity, receivedQuantity: received,
      totalQuantity: Number(job.quantity || 0), orderQuantity: Math.max(0, Number(job.quantity || 0) - quantity),
      finishReady: FinishedStockOrders.finishReady(job), stageAssignees: assignees
    };
    plan.receiptKey = hashStable(plan);
    plan.producers = Array.from(new Set(Object.keys(assignees).map(function (key) { return assignees[key]; }).filter(Boolean)));
    plan.jobVersion = Number(job.version || 0);
    plan.dueDate = text(job.dueDate);
    return plan;
  }
  function snapshot(options) {
    options = options || {};
    var jobs = options.jobs || [], state = normalizeEvents(options.events || []), products = catalog(jobs, options.events), plans = [];
    var receiptTotals = Object.create(null), planIssues = Object.create(null);
    state.lots.forEach(function (lot) { if (lot.jobId) receiptTotals[lot.jobId] = (receiptTotals[lot.jobId] || 0) + lot.quantity; });
    jobs.forEach(function (job) {
      if (!job || job.archived || !needsJobValidation(job)) return;
      var quantity, product;
      var received = receiptTotals[job.id] || 0;
      try {
        quantity = planned(job);
        if (received > quantity) fail("実績数量が在庫製造計画を超えています。");
        if (!quantity) return;
        product = productFor(job);
        if (!product) fail("在庫製造計画の製品を確認してください。");
      } catch (error) {
        if (!text(error.message).startsWith("FINISHED_STOCK_INVALID:")) throw error;
        planIssues[text(job.id)] = error.message;
        return;
      }
      plans.push(receiptPlan(job, product, quantity, received));
    });
    var productRows = products.map(function (product) {
      var productLots = state.lots.filter(function (lot) { return lot.productId === product.id; });
      var productPlans = plans.filter(function (plan) { return plan.productId === product.id && plan.quantity > 0; });
      var stockQuantity = productLots.reduce(function (sum, lot) { return sum + lot.remainingQuantity; }, 0);
      var noteEvent = state.productNotes[product.id];
      return { id: product.id, code: product.code, name: product.name, custom: !!product.custom, identityIssue: product.identityIssue || "", stockQuantity: stockQuantity, stockRegistered: state.events.some(function (event) { return event.productId === product.id && (event.action === "opening" || event.action === "receive"); }), plannedQuantity: productPlans.reduce(function (sum, plan) { return sum + plan.quantity; }, 0), nextDueDate: productPlans.map(function (plan) { return plan.dueDate; }).filter(Boolean).sort()[0] || "", note: noteEvent ? noteEvent.note : "", noteRevision: noteEvent ? noteEvent.id : "" };
    });
    var lots = state.lots.map(function (lot) { return clone(lot); }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.at.localeCompare(b.at) || a.id.localeCompare(b.id); });
    var history = state.events.map(function (event, index) { return Object.assign({}, event, { sequence: index }); }).filter(function (event) { return event.action !== "note"; }).sort(function (a, b) { return b.sequence - a.sequence; });
    var result = { version: state.events.length, products: productRows, plans: plans, lots: lots, history: history };
    var projection = FinishedStockOrders.project(result, jobs, { productFor: productFor, planIssues: planIssues, today: options.today || japanToday(options.at) });
    Object.keys(projection).forEach(function (key) { result[key] = projection[key]; });
    return result;
  }
  function receivedFinishingIssue(job, previous, lots) {
    if (!previous || FinishedStockOrders.finishReady(job) || !lots.length) return "";
    var nextPolishing = job.polishing || {}, previousPolishing = previous.polishing || {};
    var changed = FinishedStockOrders.finishReady(previous) || Number(job.quantity) !== Number(previous.quantity) ||
      text(job.stages && job.stages.finish && job.stages.finish.status) !== text(previous.stages && previous.stages.finish && previous.stages.finish.status) ||
      Number(nextPolishing.returnedQuantity || 0) < Number(previousPolishing.returnedQuantity || 0) ||
      Number(nextPolishing.sentQuantity || 0) < Number(previousPolishing.sentQuantity || 0);
    if (!changed) return "";
    var receipt = "この案件は在庫受領済みです。Tezoe製品在庫の履歴で在庫受領を先に取り消してください。";
    return lots.some(function(lot) { return lot.remainingQuantity < lot.quantity; }) ?
      "この案件は在庫受領後に出荷済みです。Tezoe製品在庫の履歴で関連する出荷を先に取り消し、続けて在庫受領を取り消してください。" : receipt;
  }
  function validateReceivedFinishing(job, previous, events) {
    if (!needsJobValidation(job, previous) || FinishedStockOrders.finishReady(job) || !events.length) return;
    var lots = normalizeEvents(events).lots.filter(function(lot) { return lot.jobId === text(job.id); });
    var issue = receivedFinishingIssue(job, previous, lots);
    if (issue) throw new Error(issue);
  }
  function validateCompletedAllocation(job, schedule, shipped, previous) {
    if (job.shippingStatus !== "shipped" || FinishedStockOrders.isStockOnly(job)) return;
    var manufacturing = FinishedStockOrders.customerManufacturingQuantity(job);
    var shortage = schedule && schedule.orderQuantity !== undefined ? manufacturing === null || manufacturing + shipped < schedule.orderQuantity
      : previous && planned(job) !== planned(previous) && manufacturing !== FinishedStockOrders.customerManufacturingQuantity(previous);
    if (shortage) fail("出荷済みの注文数量を維持できません。完成品リストで出荷を再開し、製造数量と在庫補充の内訳を確認してください。");
  }
  function validateJob(job, previous, events) {
    job = job || {};
    var quantity = planned(job), received = 0, state = normalizeEvents(events || []), jobId = text(job.id);
    var receivedLots = state.lots.filter(function(lot) { return jobId && lot.jobId === jobId; });
    receivedLots.forEach(function(lot) { received += lot.quantity; });
    var finishingIssue = receivedFinishingIssue(job, previous, receivedLots);
    if (finishingIssue) fail(finishingIssue);
    var newProduct = quantity ? productFor(job) : null;
    if (!quantity && isTezoe(job)) {
      var code = text(job.productCode).normalize("NFKC").toUpperCase(), product = text(job.product).normalize("NFKC");
      var issue = productNumberIssue(code, product);
      if (issue) fail(issue);
      var entry = catalogEntry(code, product);
      if (entry) {
        validateCatalogDirection(entry, productSpec(job, product));
        validateCatalogWidth(entry, job);
      }
    }
    if (quantity && !newProduct) fail("在庫製造計画には対応するTezoe製品番号と品名が必要です。");
    if (received > quantity) fail("在庫として受領済みの数量より在庫予定数量を少なくできません。");
    if (received && (!previous || !newProduct || state.lots.some(function (lot) { return lot.jobId === jobId && lot.productId !== newProduct.id; }))) fail("在庫受領済み案件の製品番号は変更できません。訂正する場合は関連する出荷と入庫を先に取り消してください。");
    var shipments = state.activeShipments.filter(function (event) { return jobId && event.orderJobId === jobId; });
    var shipped = shipments.reduce(function (sum, event) { return sum + event.quantity; }, 0);
    var schedules = state.events.filter(function (event) { return jobId && FinishedStockOrders.isShipmentSchedule(event) && event.jobId === jobId; });
    var schedule = schedules[schedules.length - 1];
    var reopeningAsSaved = previous && previous.shippingStatus === "shipped" && job.shippingStatus !== "shipped" &&
      ["customer", "serialNo", "productCode", "product", "specLength", "specShape", "bladeWidth", "quantity", "stockPlannedQuantity"].every(function(field) { return text(previous[field]) === text(job[field]); });
    if (shipped) {
      var identity = productFor(job);
      if (!reopeningAsSaved && (!identity || shipments.some(function (event) { return !FinishedStockOrders.shipmentMatches(event, job, identity.id, previous); }))) fail(FinishedStockOrders.SHIPMENT_IDENTITY_ISSUE);
      if ((schedule && schedule.orderQuantity !== undefined ? schedule.orderQuantity : Number(job.quantity || 0) - quantity) < shipped) fail("注文分を在庫から出荷済みの数量より少なくできません。");
    }
    if (schedule && schedule.orderQuantity > 0 && !reopeningAsSaved) {
      var scheduledIdentity = productFor(job);
      if (!scheduledIdentity || scheduledIdentity.id !== schedule.productId) fail("出荷予定を設定済みの受注の製品は変更できません。注文数量を0にして予定を解除してから変更してください。");
    }
    if (events && previous && needsJobValidation(job, previous) && previous.shippingStatus === "shipped" && job.shippingStatus === "shipped") {
      if (FinishedStockOrders.isStockOnly(previous) !== FinishedStockOrders.isStockOnly(job)) fail("出荷済み案件の在庫用区分を変更するには、完成品リストで出荷を再開してください。");
      if (Number(job.quantity) !== Number(previous.quantity) || quantity !== planned(previous)) validateCompletedAllocation(job, schedule, shipped, previous);
    }
    return quantity;
  }
  function requestContent(action, input) {
    var copy = {};
    Object.keys(input || {}).forEach(function (key) { if (key !== "requestId" && key !== "expectedVersion" && key !== "expectedRevision") copy[key] = input[key]; });
    return { action: action, input: copy };
  }
  function prepareMutation(action, input, options) {
    input = input || {}; options = options || {};
    if (ACTIONS.indexOf(action) < 0) fail("不明な在庫操作です。");
    var common = ["expectedVersion", "requestId", "note"];
    var completionOnly = action === "schedule" && input.completionOnly === true;
    var extras = action === "note" ? ["productId", "expectedRevision"]
      : action === "opening" ? ["productId", "quantity", "date", "productionDate", "producers", "lotNo"]
      : action === "receive" ? ["jobId", "jobVersion", "quantity", "date", "productionDate", "producers", "lotNo", "productId", "receiptKey"]
      : action === "ship" ? ["productId", "quantity", "date", "customer", "orderRef", "purpose", "lotId", "orderJobId", "jobVersion"]
      : completionOnly ? ["jobId", "jobVersion", "completionOnly", "completionDate"]
      : action === "schedule" ? ["jobId", "jobVersion", "orderQuantity", "stockQuantity", "shipmentMode", "shipDate", "completionDate"]
      : ["eventId", "date"];
    if (Object.keys(input).some(function (key) { return common.concat(extras).indexOf(key) < 0; })) fail("在庫操作に許可されていない項目があります。");
    var requestId = text(input.requestId);
    if (!requestId || requestId.length > 120) fail("操作IDを指定してください。");
    var state = normalizeEvents(options.events || []), requestHash = hash(requestContent(action, input)), prior = state.requests[requestId];
    if (prior) {
      if (prior.requestHash !== requestHash) fail("同じリクエストIDで異なる内容は保存できません。");
      return { event: null, snapshot: snapshot({ jobs: options.jobs || [], events: options.events || [] }), retry: true, prior: prior };
    }
    if (action === "note") {
      var previousNote = state.productNotes[text(input.productId)];
      if (input.expectedRevision !== (previousNote ? previousNote.id : "")) fail("別の端末で製品の備考が更新されています。画面を更新してください。");
      if (typeof input.note !== "string") fail("備考の内容を確認してください。");
    } else if (!Number.isInteger(input.expectedVersion) || input.expectedVersion !== state.events.length) fail("別の端末で在庫が更新されています。画面を更新してください。");
    var note = text(input.note);
    if (note.length > MAX_NOTE_LENGTH) fail("備考・理由は1000文字以内にしてください。");
    if (action === "opening" && !note) fail("現在庫を記録する理由を入力してください。");
    var today = japanToday(options.at), date = action === "schedule" || action === "note" ? today : isoDate(input.date, "記録日");
    if ((action === "opening" || action === "receive") && date > today) fail("実際の入庫日には今日までの日付を入力してください。");
    if ((action === "ship" || action === "reverse") && date > today) fail("実際の出庫・取消日には今日までの日付を入力してください。");
    var event = { id: text(options.id) || requestId, requestId: requestId, requestHash: requestHash, action: action, date: date, at: text(options.at) || new Date().toISOString(), actor: text(options.actor), note: note };
    if (action === "note") {
      event.productId = text(input.productId);
    } else if (action === "schedule") {
      var scheduledJob = (options.jobs || []).filter(function (item) { return text(item.id) === text(input.jobId); })[0];
      if (!scheduledJob || scheduledJob.archived || scheduledJob.shippingStatus === "shipped") fail("出荷予定を設定できる受注が見つかりません。");
      if (Number(scheduledJob.version || 0) !== Number(input.jobVersion)) fail("案件が別の端末で更新されています。画面を更新してください。");
      var scheduledProduct = productFor(scheduledJob);
      if (!scheduledProduct) fail("Tezoe製品の受注を選択してください。");
      var shipments = state.activeShipments.filter(function (entry) { return entry.orderJobId === scheduledJob.id; });
      if (shipments.some(function(entry) { return !FinishedStockOrders.shipmentMatches(entry, scheduledJob, scheduledProduct.id); })) fail(FinishedStockOrders.SHIPMENT_IDENTITY_ISSUE);
      var shippedAlready = shipments.reduce(function (sum, entry) { return sum + entry.quantity; }, 0);
      var scheduleValues = input;
      if (completionOnly) {
        if (typeof input.completionDate !== "string") fail("製造の完成予定日を確認してください。");
        // Retain the existing schedule fields on disk so older versions can
        // replay the ledger. Current readers apply only this event's date.
        var priorSchedules = state.events.filter(function (entry) {
          return FinishedStockOrders.isShipmentSchedule(entry) && entry.jobId === scheduledJob.id && entry.productId === scheduledProduct.id;
        });
        scheduleValues = priorSchedules[priorSchedules.length - 1] || { stockQuantity: shippedAlready, shipmentMode: "split", shipDate: "" };
        event.completionOnly = true;
      }
      var customerQuantity = completionOnly && scheduleValues.orderQuantity === undefined ? Number(scheduledJob.quantity) - planned(scheduledJob) : scheduleValues.orderQuantity;
      var ordered = safeInteger(customerQuantity, 0, MAX_QUANTITY, "注文数量");
      var stockTarget = safeInteger(scheduleValues.stockQuantity, shippedAlready, ordered, "在庫出荷予定数");
      if (FinishedStockOrders.isStockOnly(scheduledJob) && (ordered > 0 || stockTarget > 0)) fail("在庫用の製造案件に顧客向けの注文数・出荷数は設定できません。");
      if (["split", "together"].indexOf(scheduleValues.shipmentMode) < 0) fail("出荷方法を選択してください。");
      var shipDate = scheduleValues.shipDate ? isoDate(scheduleValues.shipDate, "出荷予定日") : "";
      var completionDate = input.completionDate ? isoDate(input.completionDate, "完成予定日") : "";
      if (scheduleValues.shipmentMode === "together" && stockTarget < ordered && shipDate && (completionDate || scheduledJob.dueDate) && shipDate < (completionDate || scheduledJob.dueDate)) fail("一緒に出荷する予定日は不足分の完成予定日以降にしてください。");
      event.jobId = scheduledJob.id; event.jobVersion = scheduledJob.version; event.productId = scheduledProduct.id;
      if (scheduleValues.orderQuantity !== undefined) event.orderQuantity = ordered;
      event.stockQuantity = stockTarget; event.shipmentMode = scheduleValues.shipmentMode; event.shipDate = shipDate; event.completionDate = completionDate;
      event.customer = text(scheduledJob.customer); event.serialNo = text(scheduledJob.serialNo); event.quantity = stockTarget;
    } else if (action === "opening") {
      var openingProduct = catalog(options.jobs, options.events).filter(function (item) { return item.id === text(input.productId); })[0];
      if (!openingProduct) fail("製品を選択してください。");
      if (openingProduct.identityIssue) fail(openingProduct.identityIssue);
      event.productId = openingProduct.id; event.quantity = safeInteger(input.quantity, 0, MAX_QUANTITY, "数量"); event.lotNo = text(input.lotNo).slice(0, 120) || event.id;
      event.productionDate = input.productionDate ? isoDate(input.productionDate, "製造日") : "";
      event.producers = producersFrom(input.producers, false);
      if (event.productionDate && (event.productionDate > today || event.productionDate > date)) fail("製造日は今日まで、入庫日以前の日付にしてください。");
    } else if (action === "receive") {
      var job = (options.jobs || []).filter(function (item) { return text(item.id) === text(input.jobId); })[0];
      if (!job || job.archived) fail("在庫製造案件が見つかりません。");
      if (Number(job.version || 0) !== Number(input.jobVersion)) fail("案件が別の端末で更新されています。画面を更新してください。");
      var product = productFor(job), quantity = safeInteger(input.quantity, 1, MAX_QUANTITY, "数量");
      if (!product) fail("製品番号を確認してください。");
      if (!FinishedStockOrders.finishReady(job)) fail("最終仕上げ完了後、研磨から全数量が戻った案件だけ在庫へ受領できます。");
      if (job.shippingStatus === "shipped" && !FinishedStockOrders.isStockOnly(job)) {
        var receiptSchedules = state.events.filter(function(entry) { return entry.jobId === job.id && FinishedStockOrders.isShipmentSchedule(entry); });
        var shipmentSchedule = receiptSchedules[receiptSchedules.length - 1];
        var receiptShipments = state.activeShipments.filter(function(entry) { return entry.orderJobId === job.id; });
        if (shipmentSchedule && shipmentSchedule.productId !== product.id || receiptShipments.some(function(entry) { return !FinishedStockOrders.shipmentMatches(entry, job, product.id); })) fail(FinishedStockOrders.SHIPMENT_IDENTITY_ISSUE);
        var previouslyShipped = receiptShipments.reduce(function(total, entry) { return total + entry.quantity; }, 0);
        validateCompletedAllocation(job, shipmentSchedule, previouslyShipped);
      }
      if (date > today) fail("実際の入庫日には今日までの日付を入力してください。");
      var productionDate = isoDate(input.productionDate, "製造日");
      if (productionDate > today || productionDate > date) fail("製造日は今日まで、入庫日以前の日付にしてください。");
      var already = state.lots.filter(function (lot) { return lot.jobId === job.id; }).reduce(function (sum, lot) { return sum + lot.quantity; }, 0);
      var plan = planned(job);
      if (already + quantity > plan) fail("在庫受領数量が残りの在庫製造計画を超えています。");
      if (product.id !== input.productId || input.receiptKey !== receiptPlan(job, product, plan, already).receiptKey) {
        fail("入庫対象が一致しません。画面を更新し、製品・連番・製造担当・入庫可能残数を確認してください。");
      }
      var producers = producersFrom(input.producers, true);
      event.productId = product.id; event.quantity = quantity; event.jobId = job.id; event.jobVersion = job.version;
      event.customer = text(job.customer); event.serialNo = text(job.serialNo); event.product = text(job.product); event.dueDate = text(job.dueDate);
      event.lotNo = text(input.lotNo).slice(0, 120) || event.id; event.productionDate = productionDate; event.producers = producers;
      event.stageAssignees = Object.keys(job.stages || {}).reduce(function (out, key) { out[key] = text(job.stages[key] && job.stages[key].assignee); return out; }, {});
    } else if (action === "ship") {
      var shipProduct = catalog(options.jobs, options.events).filter(function (item) { return item.id === text(input.productId); })[0];
      if (!shipProduct) fail("製品を選択してください。");
      if (shipProduct.identityIssue) fail(shipProduct.identityIssue);
      event.productId = shipProduct.id; event.quantity = safeInteger(input.quantity, 1, MAX_QUANTITY, "数量");
      var current = snapshot({ jobs: options.jobs || [], events: options.events || [], at: options.at });
      var orderJobId = text(input.orderJobId), linkedOrder = null;
      if (orderJobId) {
        linkedOrder = current.orders.filter(function (order) { return order.jobId === orderJobId; })[0];
        if (!linkedOrder || linkedOrder.productId !== shipProduct.id || linkedOrder.remainingQuantity <= 0) fail("出荷する受注の製品・残数を確認してください。");
        if (Number(linkedOrder.jobVersion) !== Number(input.jobVersion)) fail("案件が別の端末で更新されています。画面を更新してください。");
        if (text(input.customer) !== linkedOrder.customer || text(input.orderRef) !== (linkedOrder.serialNo || linkedOrder.jobId)) fail("得意先・連番が確認時と一致しません。最新の受注を確認してください。");
        if (event.quantity > linkedOrder.allocatedQuantity) fail("出荷数量がこの受注に確保できる在庫数を超えています。");
        var togetherIssue = FinishedStockOrders.togetherShipmentIssue(linkedOrder);
        if (togetherIssue) fail(togetherIssue);
        event.orderJobId = orderJobId;
      } else {
        var availableProduct = current.products.filter(function (row) { return row.id === shipProduct.id; })[0];
        if (event.quantity > availableProduct.stockQuantity) fail("出荷数量が在庫を超えています。");
        if (event.quantity > availableProduct.availableQuantity) fail("他の受注に確保済みの在庫です。対象の受注から出荷するか出荷予定を調整してください。");
      }
      event.customer = text(input.customer).slice(0, 160); event.orderRef = text(input.orderRef).slice(0, 240); event.purpose = input.purpose;
      if (linkedOrder) {
        event.customer = linkedOrder.customer; event.orderRef = text(linkedOrder.serialNo || orderJobId);
        event.serialNo = text(linkedOrder.serialNo);
      }
      if (!event.customer || !event.orderRef || ["sale", "demo"].indexOf(event.purpose) < 0) fail("得意先・注文番号・出荷目的を入力してください。");
      var eligible = state.lots.filter(function (lot) { return lot.productId === shipProduct.id && lot.remainingQuantity > 0; }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.at.localeCompare(b.at) || a.id.localeCompare(b.id); });
      var selected = text(input.lotId);
      if (selected) eligible = eligible.filter(function (lot) { return lot.id === selected; });
      var left = event.quantity, allocations = [];
      eligible.forEach(function (lot) { if (!left) return; if (date < lot.date || lot.productionDate && date < lot.productionDate) fail("出荷日は入庫日・製造日以降にしてください。"); var use = Math.min(left, lot.remainingQuantity); allocations.push({ lotId: lot.id, quantity: use, lotNo: lot.lotNo, productionDate: lot.productionDate, producers: lot.producers.slice(), stageAssignees: clone(lot.stageAssignees || {}), jobId: lot.jobId, serialNo: lot.serialNo, unknownOrigin: lot.unknownOrigin }); left -= use; });
      if (left) fail("出荷数量が選択ロットの在庫を超えています。");
      event.allocations = allocations;
    } else {
      var target = state.byId[text(input.eventId)];
      if (!target || ["opening", "receive", "ship"].indexOf(target.action) < 0 || state.reversed[target.id]) fail("取消対象の在庫記録が見つかりません。");
      if (target.action === "ship" && target.orderJobId) {
        var completedOrder = (options.jobs || []).filter(function (job) { return job.id === target.orderJobId; })[0];
        if (completedOrder && completedOrder.shippingStatus === "shipped" && completedOrder.completionKind !== "stock_fulfillment") {
          fail("この注文は出荷完了しています。完成品リストで注文を再開してから、在庫出荷を取り消してください。");
        }
      }
      if (!note) fail("取消理由を入力してください。");
      if (date < target.date) fail("取消日は元の記録日以降にしてください。");
      if (target.action !== "ship") {
        var lot = state.lotById[target.id];
        if (!lot || lot.remainingQuantity !== lot.quantity) fail("このロットは一部または全部を出荷済みのため取消できません。");
      }
      event.eventId = target.id; event.productId = target.productId; event.quantity = target.quantity;
    }
    var registeredProduct = catalog(options.jobs, options.events).filter(function (product) { return product.id === event.productId; })[0];
    if (action === "note" && !registeredProduct) fail("製品を選択してください。");
    if (registeredProduct && registeredProduct.custom) event.productDefinition = clone(registeredProduct.definition);
    var candidateEvents = (options.events || []).concat([event]);
    var resultSnapshot = snapshot({ jobs: options.jobs || [], events: candidateEvents });
    return { event: event, snapshot: resultSnapshot, retry: false };
  }
  return { CATALOG: catalog(), catalog: catalog, snapshot: snapshot, prepareMutation: prepareMutation, normalizePlannedQuantity: normalizePlannedQuantity, needsJobValidation: needsJobValidation, validateJob: validateJob, validateShipmentCompletion: validateShipmentCompletion, validateReceivedFinishing: validateReceivedFinishing, productFor: productFor, fulfillment: fulfillment, fulfillmentReversals: fulfillmentReversals, reopenFulfilledJob: reopenFulfilledJob, hash: hash };
}());
