import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import test from "node:test";
import {localProductMetadata} from "../tools/local-product-master.mjs";

const source=await readFile(new URL("../src/app.js",import.meta.url),"utf8");
const intakeDuplicates=await readFile(new URL("../src/intake-duplicates.js",import.meta.url),"utf8");
function harness(){
  const storage=new Map();
  const context=vm.createContext({Date,Intl,Math,Number,Object,String,Array,RegExp,Set,Map,JSON,URL,structuredClone,setTimeout,clearTimeout,crypto:webcrypto,
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},window:{},document:{querySelector(){},querySelectorAll:()=>[]},
    fetch:async(url,request)=>({ok:true,json:async()=>url==="/api/local/product-metadata"?localProductMetadata(JSON.parse(request.body)):{} }),
  });
  vm.runInContext(intakeDuplicates+"\n"+source.slice(0,source.indexOf("async function init()"))+"\nstate.access={role:'editor',canEdit:true}; globalThis.ui={api,productDisplayName,labelTitle,orderTableRows,productLabelMarkup,labelPrintItem};",context);
  return context.ui;
}

test("local saving and reload retain a material correction and apply it to a subsequent matching product",async()=>{
  const ui=harness();
  const base={customer:"田中",product:"鋭匙鉗子/マイクロ",productCode:"06-58-20",specLength:"16.5cm",specShape:"直",bladeWidth:"2mm",quantity:1,labelPrintStatus:"waiting"};
  const saved=await ui.api.saveJob({...base,productLabelRule:{mode:"manual",keywords:["ｱﾘｼﾞ","ｳｽｲ"],expectedRules:{}}});
  assert.equal(ui.productDisplayName(saved),"鋭匙鉗子/マイクロ ｱﾘｼﾞ・ｳｽｲ");
  const next=await ui.api.saveJob({...base,serialNo:"NEXT"});
  assert.equal(ui.productDisplayName(next),ui.productDisplayName(saved));
  const snapshot=await ui.api.getSnapshot();
  const reloaded=snapshot.jobs.find(job=>job.id===saved.id);
  assert.equal(ui.labelTitle(reloaded),"鋭匙鉗子/マイクロ ｱﾘｼﾞ・ｳｽｲ 直");
  const currentRules=JSON.parse(snapshot.settings.productLabelRules);
  await assert.rejects(ui.api.saveJob({...reloaded,productLabelRule:{mode:"manual",keywords:["白銅"],expectedRules:{}}}),/別の端末/);
  const reset=await ui.api.saveJob({...reloaded,productLabelRule:{mode:"auto",expectedRules:currentRules}});
  assert.equal(ui.productDisplayName(reset),"鋭匙鉗子/マイクロ ｱﾘｼﾞ");
});

test("the ledger and print label highlight only ズレピン and escape the product name", () => {
  const ui = harness();
  const job = { id: "J1", product: "クロワードパンチ <特注>", productMaster: { labelKeywords: ["白銅", "ズレピン"] } };
  const markedName = 'クロワードパンチ &lt;特注&gt; 白銅・<span class="material-zurepin">ズレピン</span>';
  const row = ui.orderTableRows([job], { ledger: true });
  const label = ui.productLabelMarkup(job);
  assert.ok(row.includes(markedName));
  assert.ok(label.includes(`<span>${markedName}</span>`));
  assert.ok(row.includes('aria-label="クロワードパンチ &lt;特注&gt; 白銅・ズレピンの詳細を表示"'));
  assert.doesNotMatch(row + label, /<特注>/);
});

test("print confirmation keeps another job's polishing history saved while the metadata request is pending", async () => {
  const ui = harness();
  const order = { customer: "合成", product: "鋭匙鉗子 合成", quantity: 2, labelPrintStatus: "waiting" };
  const printing = await ui.api.saveJob({ ...order, id: "PRINT" });
  const polishing = await ui.api.saveJob({ ...order, id: "POLISH" });
  const original = ui.api.productMetadata.bind(ui.api);
  let release, started;
  const pending = new Promise((resolve) => { started = resolve; });
  const wait = new Promise((resolve) => { release = resolve; });
  ui.api.productMetadata = async (input) => {
    if (input.jobs.some((job) => job.id === printing.id)) {
      started();
      await wait;
    }
    return original(input);
  };
  const confirmation = ui.api.markLabelsPrinted({ requestId: "print-test", jobs: [ui.labelPrintItem(printing)] });
  await pending;
  try {
    await ui.api.savePolishingMovement({ requestId: "polish-test", action: "send", items: [{ id: polishing.id, version: polishing.version, quantity: 2 }] });
  } finally { release(); }
  await confirmation;
  const data = ui.api.read();
  assert.equal(data.jobs.find((job) => job.id === printing.id).labelPrintStatus, "printed");
  assert.equal(data.jobs.find((job) => job.id === polishing.id).polishing.sentQuantity, 2);
  assert.equal(data.logs.filter((log) => log.detail.requestId === "polish-test").length, 1);
});

test("approving a material in an imported name creates the same scoped label rule and reprint state locally", async () => {
  const ui = harness();
  const order = { customer: "合成", product: "鋭匙鉗子 合成", productCode: "SYN-01", specShape: "直", specLength: "18cm",
    bladeWidth: "3mm", quantity: 2, labelPrintStatus: "printed" };
  const first = await ui.api.saveJob({ ...order, id: "PREVIOUS", serialNo: "PREVIOUS" });
  const otherSpec = await ui.api.saveJob({ ...order, id: "OTHER-SPEC", serialNo: "OTHER-SPEC", specShape: "曲" });
  const data = ui.api.read();
  const imported = { ...order, product: "鋭匙鉗子 合成 白銅", serialNo: "IMPORTED" };
  data.intake = [{ id: "IMPORT", sourceType: "text", sourceRef: "source-IMPORT", status: "pending", parsed: imported }];
  ui.api.write(data);
  const request = { intakeId: "IMPORT", order: imported, learnProduct: false };
  const result = await ui.api.approveIntake(request);
  const reloaded = await ui.api.getSnapshot();
  const reset = reloaded.jobs.find((job) => job.id === first.id);
  assert.equal(reset.labelPrintStatus, "reprint");
  assert.equal(reset.version, first.version + 1);
  assert.match(ui.labelTitle(reset), /白銅/);
  assert.equal(reloaded.jobs.find((job) => job.id === otherSpec.id).labelPrintStatus, "printed");
  const stored = ui.api.read();
  assert.equal((await ui.api.approveIntake(request)).id, result.id);
  assert.deepEqual(ui.api.read(), stored);
});
