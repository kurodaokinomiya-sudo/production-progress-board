var PRODUCT_MASTER_SPREADSHEET_ID_ = "1xxbdg2aENU6b55HnjZb1xT-OTUGADphgghOkdYHcZ7g";
var PRODUCT_MASTER_SHEET_ID_ = 996819094;
var PRODUCT_MASTER_CACHE_PREFIX_ = "product-master-v1";
var PRODUCT_MASTER_CACHE_SECONDS_ = 600;
var PRODUCT_MASTER_CACHE_CHUNK_CHARS_ = 7000;
var PRODUCT_MASTER_SNAPSHOT_AS_OF_ = "2026-10-06";
var PRODUCT_MASTER_REQUEST_ROWS_ = null;
var PRODUCT_MASTER_STATE_ = { status: "snapshot", warning: "", asOf: PRODUCT_MASTER_SNAPSHOT_AS_OF_, count: 494 };
var PRODUCT_LABEL_KEYWORDS_ = ["ｱﾘｼﾞ", "白銅", "ｳｽｲ", "ズレピン"];
var PRODUCT_LABEL_KEYWORD_PATTERN_ = new RegExp(PRODUCT_LABEL_KEYWORDS_.join("|").normalize("NFKC"), "g");

// The snapshot contains only the explicitly approved product identity/specification columns.
var PRODUCT_MASTER_SNAPSHOT_ = [{"productCode":"06-04-08","product":"鋭匙鉗子　ｱﾘｼﾞ","shape":"直","bladeWidth":"8mm","specLength":"210.0","material":"Ｍ１レバー 　段付きケリソン　本体","customer":"田中医科"},{"productCode":"06-04-8","product":"鋭匙鉗子　ｱﾘｼﾞ白銅","shape":"直","bladeWidth":"8mm","specLength":"210.0","material":"道中210上 8mm","customer":"田中医科"},{"productCode":"06-07-L","product":"守屋式鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"4mm","specLength":"165.0","material":"ヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-07-M","product":"守屋式鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"3mm","specLength":"165.0","material":"ヘルニア　レバー　ヘルニア　本体","customer":"田中医科"},{"productCode":"06-07-S","product":"守屋式鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"2mm","specLength":"165.0","material":"ヘルニア　レバー　ヘルニア　本体","customer":"田中医科"},{"productCode":"06-10-D","product":"マイクロ鋭匙鉗子","shape":"下向","bladeWidth":"","specLength":"150.0","material":"グリワルド 本体　グリワルド　レバー","customer":"田中医科"},{"productCode":"06-10-DC","product":"マイクロ鋭匙鉗子","shape":"下曲","bladeWidth":"","specLength":"150.0","material":"グリワルド 本体　グリワルド　レバー","customer":"田中医科"},{"productCode":"06-10-S","product":"マイクロ鋭匙鉗子","shape":"直","bladeWidth":"","specLength":"150.0","material":"グリワルド 本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-10-U","product":"マイクロ鋭匙鉗子","shape":"上向","bladeWidth":"","specLength":"150.0","material":"グリワルド 本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-10-UC","product":"マイクロ鋭匙鉗子","shape":"上曲","bladeWidth":"","specLength":"150.0","material":"グリワルド 本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-11-L","product":"辻式髄核鉗子/大","shape":"直","bladeWidth":"5mm","specLength":"","material":"コットマン　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-11-S","product":"辻式髄核鉗子/小","shape":"直","bladeWidth":"4㎜","specLength":"210.0","material":"ＴＡレバー　コットマン　本体","customer":"田中医科"},{"productCode":"06-12","product":"辻式髄核鉗子　自社作","shape":"直","bladeWidth":"4㎜","specLength":"210.0","material":"ヘルニア　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-13-1","product":"辻式髄核鉗子","shape":"直･下開","bladeWidth":"","specLength":"210.0","material":"コットマン　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-14-1","product":"辻式髄核鉗子","shape":"下曲","bladeWidth":"","specLength":"210.0","material":"コットマン　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-15","product":"辻式髄核鉗子","shape":"上曲","bladeWidth":"","specLength":"210.0","material":"ヘルニア　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-15-L","product":"辻式髄核鉗子","shape":"直","bladeWidth":"6mm","specLength":"210.0","material":"コットマン　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-15-M","product":"辻式髄核鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"5㎜","specLength":"210.0","material":"コットマン　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-15-S","product":"辻式髄核鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"3㎜","specLength":"210.0","material":"コットマン　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-17-L","product":"辻式髄核鉗子/大","shape":"上向","bladeWidth":"5㎜","specLength":"170.0","material":"コットマン　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-17-M","product":"辻式髄核鉗子/中","shape":"上向","bladeWidth":"4㎜","specLength":"170.0","material":"ヘルニア　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-17-S","product":"辻式髄核鉗子/小","shape":"上向","bladeWidth":"3.5mm","specLength":"170.0","material":"ヘルニア　本体　ＴＡレバー","customer":"田中医科"},{"productCode":"06-21-15","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"1.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-15D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"1.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-18","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"1.8㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-18D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"1.8㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-20","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"2㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-20D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"2㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-25","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"2.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-25D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"2.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-30","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"3㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-30D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"3㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-35","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"3.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-35D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"3.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-40","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"4㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-40D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"4㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-21-50","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"5㎜","specLength":"210.0","material":"コットマン　本体くの字レバー","customer":"田中医科"},{"productCode":"06-21-50D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-22-20","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"2㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-22-25","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"2.5㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-22-30","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"3㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-22-35","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"3.5㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-22-40","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"4㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-22-50","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"5㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-15","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"1.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-15D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"1.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-18","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"1.8㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-18D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"1.8㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-20","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"2㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-20D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"2㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-25","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"2.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-25D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"2.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-30","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"3㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-30D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"3㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-35","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"3.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-35D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"3.5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-40","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"4㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-40D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"4㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-50","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-24-50D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"5㎜","specLength":"210.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-25-35","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"3.5㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-25-50","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"5㎜","specLength":"240.0","material":"コットマン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-27-20","product":"クロワードパンチ","shape":"斜刃/上向","bladeWidth":"2㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-27-25","product":"クロワードパンチ","shape":"斜刃/上向","bladeWidth":"2.5㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-27-30","product":"クロワードパンチ","shape":"斜刃/上向","bladeWidth":"3㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-27-35","product":"クロワードパンチ","shape":"斜刃/上向","bladeWidth":"3.5㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-27-40","product":"クロワードパンチ","shape":"斜刃/上向","bladeWidth":"4㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-27-50","product":"クロワードパンチ","shape":"斜刃/上向","bladeWidth":"5㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-31-20","product":"クロワードパンチ","shape":"斜刃/下向","bladeWidth":"2㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-31-25","product":"クロワードパンチ","shape":"斜刃/下向","bladeWidth":"2.5㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-31-35","product":"クロワードパンチ","shape":"斜刃/下向","bladeWidth":"3.5㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-31-50","product":"クロワードパンチ","shape":"斜刃/下向","bladeWidth":"5㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-51-20S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"2㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-20S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"2㎜","specLength":"210.0","material":"浮き止めスライド210 下２ｍｍ","customer":"田中医科"},{"productCode":"06-51-20U","product":"鋭匙鉗子　ｱﾘｼﾞ","shape":"上向","bladeWidth":"2㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-20UC","product":"鋭匙鉗子　ｱﾘｼﾞ","shape":"上曲","bladeWidth":"2㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-30S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"3㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-30S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"3㎜","specLength":"210.0","material":"浮き止めスライド210 下３ｍｍ","customer":"田中医科"},{"productCode":"06-51-30U","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"上向","bladeWidth":"3㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-30UC","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"上曲","bladeWidth":"3㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-40S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"4㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-40U","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"上向","bladeWidth":"4㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-40UC","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"上曲","bladeWidth":"4㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-50S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"5㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-50U","product":"鋭匙鉗子","shape":"上向","bladeWidth":"5㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-50UC","product":"鋭匙鉗子","shape":"上曲","bladeWidth":"5㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-60S","product":"鋭匙鉗子 (段ケリ)ｱﾘｼﾞ","shape":"直","bladeWidth":"6㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-60U","product":"鋭匙鉗子","shape":"上向","bladeWidth":"6㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-51-60UC","product":"鋭匙鉗子","shape":"上曲","bladeWidth":"6㎜","specLength":"210.0","material":"段付きケリソン　本体　Ｍ１レバー","customer":"田中医科"},{"productCode":"06-52-20S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-20U","product":"鋭匙鉗子","shape":"上向","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-20UC","product":"鋭匙鉗子","shape":"上曲","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-30S","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-30U","product":"鋭匙鉗子 ｱﾘｼﾞ","shape":"上向","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-30UC","product":"鋭匙鉗子","shape":"上曲","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-40S","product":"鋭匙鉗子","shape":"直","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-40U","product":"鋭匙鉗子","shape":"上向","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-40UC","product":"鋭匙鉗子","shape":"上曲","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-50S","product":"鋭匙鉗子","shape":"直","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-50U","product":"鋭匙鉗子","shape":"上向","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-50UC","product":"鋭匙鉗子","shape":"上曲","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-60S","product":"鋭匙鉗子","shape":"直","bladeWidth":"6㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-60U","product":"鋭匙鉗子","shape":"上向","bladeWidth":"6㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-52-60UC","product":"鋭匙鉗子","shape":"上曲","bladeWidth":"6㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-56-30S","product":"千葉大式鋭匙鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-30S","product":"千葉大式鋭匙鉗子","shape":"直","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-30UC","product":"千葉大式鋭匙鉗子","shape":"上曲","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-40S","product":"千葉大式鋭匙鉗子","shape":"直","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-40UC","product":"千葉大式鋭匙鉗子","shape":"上曲","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-50S","product":"千葉大式鋭匙鉗子","shape":"直","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-50UC","product":"千葉大式鋭匙鉗子","shape":"上曲","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-60S","product":"千葉大式鋭匙鉗子","shape":"直","bladeWidth":"6㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-56-60UC","product":"千葉大式鋭匙鉗子","shape":"上曲","bladeWidth":"6㎜","specLength":"180.0","material":"段付きケリソン　本体　輪レバー","customer":"田中医科"},{"productCode":"06-58-20","product":"鋭匙鉗子/マイクロ　ｱﾘｼﾞ","shape":"直","bladeWidth":"2㎜","specLength":"165.0","material":"段付きヘルニア　本体","customer":"田中医科"},{"productCode":"06-58-20","product":"鋭匙鉗子/マイクロ　ｱﾘｼﾞ","shape":"直","bladeWidth":"2㎜","specLength":"165.0","material":"ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-20","product":"鋭匙鉗子/マイクロ　ｱﾘｼﾞ","shape":"直","bladeWidth":"2㎜","specLength":"165.0","material":"浮き止めスライド165  上２ｍｍ","customer":"田中医科"},{"productCode":"06-58-20","product":"鋭匙鉗子/マイクロ　ｱﾘｼﾞ","shape":"直","bladeWidth":"2㎜","specLength":"165.0","material":"浮き止めスライド165  下２ｍｍ","customer":"田中医科"},{"productCode":"06-58-20D-1","product":"鋭匙鉗子/マイクロ","shape":"下向","bladeWidth":"2㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-20DC-1","product":"鋭匙鉗子/マイクロ","shape":"下曲","bladeWidth":"2㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-20DS-1","product":"鋭匙鉗子/マイクロ","shape":"下開","bladeWidth":"2㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-20U","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"上向","bladeWidth":"2㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-20UC","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"上曲","bladeWidth":"2㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-30","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"直","bladeWidth":"3㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-30D-1","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"下向","bladeWidth":"3㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-30DC-1","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"下曲","bladeWidth":"3㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-30DS-1","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"下開","bladeWidth":"3㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-30U","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"上向","bladeWidth":"3㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-30UC","product":"鋭匙鉗子/マイクロ ｱﾘｼﾞ","shape":"上曲","bladeWidth":"3㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-58-40","product":"鋭匙鉗子/マイクロ　ｱﾘｼﾞ","shape":"直","bladeWidth":"4㎜","specLength":"165.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-60-10D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"1㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-10U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"1㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-15D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"1.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-15U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"1.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-18D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"1.8㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-18U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"1.8㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-20D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-20U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-25D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"2.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-25U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"2.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-30D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-30U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-35D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"3.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-35U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"3.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-40D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-40U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-50D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-60-50U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-10D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"1㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-10U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"1㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-15D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"1.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-15U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"1.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-18D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"1.8㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-18U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"1.8㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-20D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-20U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-25D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"2.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-25U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"2.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-30D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-30U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-35D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"3.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-35U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"3.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-40D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-40U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"4㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-50D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-65-50U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-74-20DC","product":"カーブド・ケリソン","shape":"斜刃/下曲","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-74-20UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-74-25DC","product":"カーブド・ケリソン","shape":"斜刃/下曲","bladeWidth":"2.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-74-25UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"2.5㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-74-30DC","product":"カーブド・ケリソン","shape":"斜刃/下曲","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-74-30UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"3㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-20DC","product":"カーブド・ケリソン","shape":"斜刃/下曲","bladeWidth":"2㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-20UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"2㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-25DC","product":"カーブド・ケリソン","shape":"斜刃/下曲","bladeWidth":"2.5㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-25UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"2.5㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-30DC","product":"カーブド・ケリソン","shape":"斜刃/下曲","bladeWidth":"3㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-10UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"1㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-20UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"2㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-75-30UC","product":"カーブド・ケリソン","shape":"斜刃/上曲","bladeWidth":"3㎜","specLength":"210.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-76-20D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"2㎜","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-76-20U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"2mm","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-76-25D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"2.5mm","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-76-25U","product":"ケリソンパンチ(細型）","shape":"斜刃/上向","bladeWidth":"2.5mm","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-76-30D","product":"ケリソンパンチ","shape":"斜刃/下向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-76-30U","product":"ケリソンパンチ","shape":"斜刃/上向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-77-20D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-77-20U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-77-25D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-77-25U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-77-30D","product":"ケリソンパンチ","shape":"直角刃/下向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体　くの字レバー","customer":"田中医科"},{"productCode":"06-77-30U","product":"ケリソンパンチ","shape":"直角刃/上向","bladeWidth":"","specLength":"180.0","material":"段付きケリソン　本体","customer":"田中医科"},{"productCode":"06-82-20-1","product":"伊藤式鋭匙鉗子　在庫チェック","shape":"上向/下顎","bladeWidth":"2㎜","specLength":"180.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-82-30-1","product":"伊藤式鋭匙鉗子在庫チェック","shape":"上向/下顎","bladeWidth":"3㎜","specLength":"180.0","material":"段付きヘルニア　本体　ヘルニア　レバー","customer":"田中医科"},{"productCode":"06-83-50","product":"K－髄核鉗子","shape":"","bladeWidth":"5㎜","specLength":"210.0","material":"","customer":"田中医科"},{"productCode":"15-09","product":"メニスカス鉗子","shape":"直","bladeWidth":"3.5㎜","specLength":"165.0","material":"ヘルニア　本体タンテキレバー","customer":"田中医科"},{"productCode":"15-09","product":"メニスカス鉗子","shape":"直","bladeWidth":"3.5㎜","specLength":"165.0","material":"","customer":"田中医科"},{"productCode":"TC_26_0404","product":"脊椎前方鋭匙鉗子　特大 ｱﾘｼﾞ","shape":"直","bladeWidth":"8㎜","specLength":"215.0","material":"輪レバー","customer":"ミズホ"},{"productCode":"208001","product":"脊椎前方鋭匙鉗子 特大 ｱﾘｼﾞ NP","shape":"直","bladeWidth":"8㎜","specLength":"215.0","material":"コットマン　本体　道中215 上 8mm","customer":"ミズホ"},{"productCode":"208002","product":"脊椎前方鋭匙鉗子　大 NP","shape":"直","bladeWidth":"6㎜","specLength":"215.0","material":"コットマン　本体　輪レバー　　道中215 上 ６mm","customer":"ミズホ"},{"productCode":"208003","product":"脊椎前方鋭匙鉗子　大 NP","shape":"上向","bladeWidth":"6㎜","specLength":"215.0","material":"コットマン　本体　輪レバー","customer":"ミズホ"},{"productCode":"208004","product":"脊椎前方鋭匙鉗子　小 NP","shape":"直","bladeWidth":"4㎜","specLength":"215.0","material":"コットマン　本体　輪レバー","customer":"ミズホ"},{"productCode":"208005","product":"脊椎前方鋭匙鉗子　小 NP","shape":"上向","bladeWidth":"4㎜","specLength":"215.0","material":"コットマン　本体　輪レバー","customer":"ミズホ"},{"productCode":"208201","product":"鋭匙鉗子　大 ｱﾘｼﾞ NP","shape":"","bladeWidth":"","specLength":"","material":"グリワルド 本体　グリワルド　レバー","customer":"ミズホ"},{"productCode":"208300","product":"水野氏髄核鋭匙鉗子　ｱﾘｼﾞ NP","shape":"","bladeWidth":"","specLength":"","material":"グリワルド 本体　グリワルド　レバー","customer":"ミズホ"},{"productCode":"208405","product":"椎間板鋭匙鉗子B型 NP","shape":"直","bladeWidth":"3㎜","specLength":"150.0","material":"ヘルニア　本体　ヘルニア　レバー","customer":"ミズホ"},{"productCode":"208406","product":"椎間板鋭匙鉗子B型 NP","shape":"直","bladeWidth":"4㎜","specLength":"150.0","material":"ヘルニア　本体　ヘルニア　レバー","customer":"ミズホ"},{"productCode":"208407","product":"椎間板鋭匙鉗子B型","shape":"上向","bladeWidth":"3㎜","specLength":"150.0","material":"ヘルニア　本体　ヘルニア　レバー","customer":"ミズホ"},{"productCode":"208408","product":"椎間板鋭匙鉗子B型","shape":"上向","bladeWidth":"4㎜","specLength":"150.0","material":"ヘルニア　本体　ヘルニア　レバー","customer":"ミズホ"},{"productCode":"208601","product":"クロワーﾄﾞ型鋭匙鉗子 NP","shape":"直","bladeWidth":"3㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"ミズホ"},{"productCode":"208602","product":"クロワーﾄﾞ型鋭匙鉗子 NP","shape":"直","bladeWidth":"4㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"ミズホ"},{"productCode":"208603","product":"クロワーﾄﾞ型鋭匙鉗子 NP","shape":"上向","bladeWidth":"3㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"ミズホ"},{"productCode":"208604","product":"クロワーﾄﾞ型鋭匙鉗子 NP","shape":"上向","bladeWidth":"4㎜","specLength":"180.0","material":"コットマン　本体　輪レバー","customer":"ミズホ"},{"productCode":"22-66","product":"メニスカス剪刃","shape":"","bladeWidth":"","specLength":"165.0","material":"タンテキレバー　ヘルニア　本体","customer":"田中医科"},{"productCode":"280396","product":"ＭＩＳＥＴ髄核鋭匙鉗子 NP","shape":"直　中","bladeWidth":"3㎜","specLength":"","material":"西ハタ　本体　西ハター　レバー","customer":"ミズホ"},{"productCode":"280397","product":"ＭＩＳＥＴ髄核鋭匙鉗子 NP","shape":"弱弯","bladeWidth":"3㎜","specLength":"","material":"西ハタ　本体　西ハター　レバー","customer":"ミズホ"},{"productCode":"280398","product":"ＭＩＳＥＴ髄核鋭匙鉗子 NP","shape":"直","bladeWidth":"2.3㎜","specLength":"","material":"西ハタ　本体　西ハター　レバー","customer":"ミズホ"},{"productCode":"280399","product":"ＭＩＳＥＴ髄核鋭匙鉗子 NP","shape":"弱弯","bladeWidth":"2.3㎜","specLength":"","material":"西ハタ　本体　西ハター　レバー","customer":"ミズホ"},{"productCode":"700701","product":"マスターズリング 腫瘍鉗子　大 NP","shape":"直","bladeWidth":"","specLength":"","material":"グリワルド 本体　西ハター　レバー","customer":"ミズホ"},{"productCode":"700702","product":"マスターズリング 腫瘍鉗子　中 NP","shape":"直","bladeWidth":"","specLength":"","material":"西ハタ　本体　西ハター　レバー","customer":"ミズホ"},{"productCode":"700703","product":"マスターズリング 腫瘍鉗子　小 NP","shape":"直　小","bladeWidth":"","specLength":"","material":"西ハタ　本体　西ハター　レバー","customer":"ミズホ"},{"productCode":"700704","product":"マスターズリング 腫瘍鉗子　大 NP","shape":"上向","bladeWidth":"","specLength":"","material":"ヘルニア　本体","customer":"ミズホ"},{"productCode":"700705","product":"マスターズリング 腫瘍鉗子　中 NP","shape":"上向","bladeWidth":"","specLength":"","material":"ヘルニア　本体","customer":"ミズホ"},{"productCode":"700706","product":"マスターズリング 腫瘍鉗子　小 NP","shape":"上向","bladeWidth":"","specLength":"","material":"ヘルニア　本体","customer":"ミズホ"},{"productCode":"700710","product":"マスターズリング 軟骨パンチ(大)","shape":"直","bladeWidth":"4㎜","specLength":"150.0","material":"ヘルニア　レバー","customer":"ミズホ"},{"productCode":"700715","product":"マスターズリング 頭蓋底骨パンチ NP","shape":"直","bladeWidth":"","specLength":"","material":"ヘルニア　レバー","customer":"ミズホ"},{"productCode":"700716","product":"マスターズリング 頭蓋底骨パンチ NP","shape":"上向","bladeWidth":"","specLength":"","material":"ヘルニア　レバー","customer":"ミズホ"},{"productCode":"700717","product":"マスターズリング 頭蓋底骨パンチ NP","shape":"弯曲","bladeWidth":"","specLength":"","material":"ヘルニア　レバー","customer":"ミズホ"},{"productCode":"700718","product":"ﾏｽﾀｰｽﾞﾘﾝｸﾞ 頭蓋底骨ﾏｲｸﾛｹﾘｿﾝ NP","shape":"上向","bladeWidth":"","specLength":"","material":"ヘルニア　レバー","customer":"ミズホ"},{"productCode":"700719","product":"ﾏｽﾀｰｽﾞﾘﾝｸﾞ 頭蓋底骨ﾏｲｸﾛｹﾘｿﾝ NP","shape":"下向","bladeWidth":"","specLength":"","material":"ヘルニア　レバー","customer":"ミズホ"},{"productCode":"714800","product":"腫瘍摘出鉗子　大 NP","shape":"","bladeWidth":"10㎜","specLength":"","material":"ヘルニア　本体","customer":"ミズホ"},{"productCode":"714900","product":"腫瘍摘出鉗子　中 NP","shape":"","bladeWidth":"6㎜","specLength":"","material":"ヘルニア　本体","customer":"ミズホ"},{"productCode":"715000","product":"腫瘍摘出鉗子　小 NP","shape":"","bladeWidth":"3㎜","specLength":"","material":"ヘルニア　本体","customer":"ミズホ"},{"productCode":"CK001","product":"慈大式 彫骨器 ｳｽｲ","shape":"直･上向","bladeWidth":"","specLength":"CK001","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK002","product":"慈大式 彫骨器 ｳｽｲ","shape":"直･下向","bladeWidth":"","specLength":"CK002","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK006","product":"慈大式 彫骨器","shape":"直･上向","bladeWidth":"2㎜","specLength":"CK006","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK007","product":"慈大式 彫骨器 ｱﾘｼﾞ","shape":"直･下向","bladeWidth":"2㎜","specLength":"CK007","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK011","product":"慈大式 彫骨器 ｳｽｲ","shape":"弱弯･上向","bladeWidth":"","specLength":"CK011","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK012","product":"慈大式 彫骨器","shape":"弱弯･下向","bladeWidth":"","specLength":"CK012","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK021","product":"慈大式 彫骨器 ｳｽｲ","shape":"強弯･上向","bladeWidth":"","specLength":"CK021","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK022","product":"慈大式 彫骨器 ｳｽｲ","shape":"強弯･下向","bladeWidth":"","specLength":"CK022","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK071","product":"慈大式 彫骨器　眼科用","shape":"直･上向","bladeWidth":"","specLength":"CK071","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK076","product":"慈大式 彫骨器　眼科用","shape":"直･上向","bladeWidth":"2㎜","specLength":"CK076","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK301","product":"岩田 彫骨器スタンツェ","shape":"上向","bladeWidth":"","specLength":"CK301","material":"ＴＭスタンツェ　レバー","customer":"TMマツイ"},{"productCode":"CK321","product":"西端 彫骨器スタンツェ","shape":"上向","bladeWidth":"","specLength":"175.0","material":"TMスタンツェ　本体","customer":"TMマツイ"},{"productCode":"CK323","product":"西端 彫骨器　細型","shape":"上向","bladeWidth":"2.5mm","specLength":"175.0","material":"","customer":"TMマツイ"},{"productCode":"CK324","product":"西端 彫骨器　細型","shape":"下向","bladeWidth":"2.5mm","specLength":"175.0","material":"","customer":"TMマツイ"},{"productCode":"CK326","product":"西端 彫骨器スタンツェ","shape":"下向","bladeWidth":"","specLength":"175.0","material":"TMスタンツェ　本体","customer":"TMマツイ"},{"productCode":"CK324","product":"西端 彫骨器　細型","shape":"下向","bladeWidth":"2.5mm","specLength":"175.0","material":"","customer":"TMマツイ"},{"productCode":"KA2N16","product":"西端氏中鋭匙鉗子","shape":"上向","bladeWidth":"","specLength":"KA2N16","material":"","customer":"TMマツイ"},{"productCode":"CK751","product":"岩田 骨止血器","shape":"上向","bladeWidth":"","specLength":"CK751","material":"TMスタンツェ　本体","customer":"TMマツイ"},{"productCode":"CK756","product":"岩田 骨止血器","shape":"下向","bladeWidth":"","specLength":"CK756","material":"TMスタンツェ　本体","customer":"TMマツイ"},{"productCode":"F06-35-20L","product":"Yカーブドケリソン 左","shape":"上向 左","bladeWidth":"2㎜","specLength":"210.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"F06-35-20R","product":"Yカーブドケリソン 右","shape":"上向 右","bladeWidth":"2㎜","specLength":"210.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"F06-35-20S","product":"Yカーブドケリソン 上向","shape":"上向","bladeWidth":"2㎜","specLength":"210.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"F06-35-30L","product":"Yカーブドケリソン 左","shape":"上向 左","bladeWidth":"3㎜","specLength":"210.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"F06-35-30R","product":"Yカーブドケリソン 右","shape":"上向 右","bladeWidth":"3㎜","specLength":"210.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"F06-35-30S","product":"Yカーブドケリソン 上向","shape":"上向","bladeWidth":"3㎜","specLength":"210.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"KA1B21","product":"麦粒鉗子スーパーファイン","shape":"弱弯","bladeWidth":"","specLength":"KA1B21","material":"小鉗子　本体","customer":"TMマツイ"},{"productCode":"KA1F21","product":"鏡視下耳内鉗子　前開き","shape":"直　前開き","bladeWidth":"","specLength":"KA1F21","material":"小鉗子　本体","customer":"TMマツイ"},{"productCode":"KA1F26","product":"耳内鉗子　麦粒　KA1F26","shape":"弱弯　前開","bladeWidth":"","specLength":"KA1F26","material":"小鉗子　本体","customer":"TMマツイ"},{"productCode":"KA1F27","product":"耳内鉗子　麦粒　KA1F27","shape":"弱弯　上開","bladeWidth":"","specLength":"KA1F27","material":"小鉗子　本体","customer":"TMマツイ"},{"productCode":"KA1F41","product":"鏡視下耳内鉗子剪刀","shape":"直・前開","bladeWidth":"","specLength":"KA1F41","material":"小鉗子　本体","customer":"TMマツイ"},{"productCode":"KA1Z11","product":"小沢 耳垢鉗子","shape":"","bladeWidth":"","specLength":"KA1Z11","material":"小鉗子　本体","customer":"TMマツイ"},{"productCode":"KA2E01","product":"菊池鋭匙鉗子","shape":"","bladeWidth":"","specLength":"KA2E01","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"KA2G01","product":"ｸﾞﾘｭﾝﾜﾙﾄﾞ 鋭匙鉗子　小","shape":"直","bladeWidth":"","specLength":"KA2G01","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"KA2G02","product":"ｸﾞﾘｭﾝﾜﾙﾄﾞ 鋭匙鉗子　中","shape":"直","bladeWidth":"","specLength":"KA2G02","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"KA2G03","product":"ｸﾞﾘｭﾝﾜﾙﾄﾞ 鋭匙鉗子　大","shape":"直","bladeWidth":"","specLength":"KA2G03","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"KA2G11","product":"ｸﾞﾘｭﾝﾜﾙﾄﾞ 鋭匙鉗子　小","shape":"上向","bladeWidth":"","specLength":"KA2G11","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"KA2G12","product":"ｸﾞﾘｭﾝﾜﾙﾄﾞ 鋭匙鉗子　中","shape":"上向","bladeWidth":"","specLength":"KA2G12","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"KA2G13","product":"ｸﾞﾘｭﾝﾜﾙﾄﾞ 鋭匙鉗子　大","shape":"上向","bladeWidth":"","specLength":"KA2G13","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"KA2J01","product":"慈大式 細鋭匙鉗子","shape":"直･前開","bladeWidth":"","specLength":"KA2J01","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2J02","product":"慈大式 細鋭匙鉗子","shape":"直･上開","bladeWidth":"","specLength":"KA2J02","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2J03","product":"慈大式 細鋭匙鉗子","shape":"弱弯前開","bladeWidth":"","specLength":"KA2J03","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2J04","product":"慈大式 細鋭匙鉗子","shape":"弱弯上開","bladeWidth":"","specLength":"KA2J04","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2J05","product":"慈大式 細鋭匙鉗子","shape":"強弯･上開","bladeWidth":"","specLength":"KA2J05","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2J21","product":"慈大式 鋭匙鉗子","shape":"弱弯･前開","bladeWidth":"","specLength":"KA2J21","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2J22","product":"慈大式 鋭匙鉗子","shape":"弱弯･上開","bladeWidth":"","specLength":"KA2J22","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N01","product":"西端 小 鋭匙鉗子 Ａ ｱﾘｼﾞ","shape":"強弯","bladeWidth":"","specLength":"KA2N01","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N02","product":"西端 小 鋭匙鉗子 Ｂ ｱﾘｼﾞ","shape":"弱弯","bladeWidth":"","specLength":"KA2N02","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N03","product":"西端 小 鋭匙鉗子 Ｃ ｱﾘｼﾞ","shape":"直","bladeWidth":"","specLength":"KA2N03","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N05","product":"西端 小 鋭匙鉗子 Ｄ ｱﾘｼﾞ","shape":"中弯","bladeWidth":"","specLength":"KA2N05","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N06","product":"西端 小 鋭匙鉗子 強弯百度 ｱﾘｼﾞ","shape":"百度","bladeWidth":"","specLength":"KA2N06","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N07","product":"西端 小 鋭匙鉗子 強弯 ｱﾘｼﾞ","shape":"左開","bladeWidth":"","specLength":"KA2N07","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N08","product":"西端 小 鋭匙鉗子 強弯 ｱﾘｼﾞ","shape":"右開","bladeWidth":"","specLength":"KA2N08","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N11","product":"西端 中 鋭匙鉗子","shape":"直","bladeWidth":"","specLength":"KA2N11","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N16","product":"西端 中 鋭匙鉗子","shape":"上向","bladeWidth":"","specLength":"140.0","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"KA2N21","product":"西端氏大鋭匙鉗子","shape":"大・前開","bladeWidth":"","specLength":"140.0","material":"グリワルド 本体","customer":"TMマツイ"},{"productCode":"KA2N26","product":"西端氏　大鋭匙鉗子","shape":"上向","bladeWidth":"","specLength":"140.0","material":"西ハタ　本体","customer":"TMマツイ"},{"productCode":"SE311","product":"東京医大式篩骨剪刃","shape":"","bladeWidth":"","specLength":"SE311","material":"ヘルニア　本体","customer":"TMマツイ"},{"productCode":"YY-03-10UC","product":"Yカーブドケリソパンチ","shape":"斜刃/上曲","bladeWidth":"1㎜","specLength":"180.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"YY-03-10UCL","product":"Yカーブドケリソパンチ","shape":"","bladeWidth":"1㎜","specLength":"180.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"YY-03-20UC","product":"Yカーブドケリソパンチ","shape":"斜刃/上曲","bladeWidth":"2㎜","specLength":"180.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"YY-03-20UC","product":"Yカーブドケリソパンチ","shape":"斜刃/上曲","bladeWidth":"2㎜","specLength":"180.0","material":"長レバー　小","customer":"田中医科"},{"productCode":"YY-03-20UCL","product":"Yカーブドケリソパンチ","shape":"上曲 左","bladeWidth":"2㎜","specLength":"180.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"YY-03-20UCL","product":"Yカーブドケリソパンチ","shape":"","bladeWidth":"2㎜","specLength":"180.0","material":"長レバー　小","customer":"田中医科"},{"productCode":"YY-03-20UCR","product":"Yカーブドケリソパンチ","shape":"上曲 右","bladeWidth":"2㎜","specLength":"180.0","material":"長レバー　本体","customer":"田中医科"},{"productCode":"YY-03-20UCR","product":"Yカーブドケリソパンチ","shape":"","bladeWidth":"2㎜","specLength":"180.0","material":"長レバー　小","customer":"田中医科"},{"productCode":"ARI15013-16","product":"ﾏｲｸﾛｹﾘｿﾝ骨ﾊﾟﾝﾁ","shape":"直","bladeWidth":"1.6mm","specLength":"210.0","material":"段付きケリソン　本体","customer":"荒井製作所"},{"productCode":"ARI15013-16","product":"ﾏｲｸﾛｹﾘｿﾝ骨ﾊﾟﾝﾁ","shape":"直","bladeWidth":"1.6mm","specLength":"210.0","material":"くの字レバー","customer":"荒井製作所"},{"productCode":"fj8083-51","product":"頭蓋底用骨除去鉗子","shape":"直","bladeWidth":"2mm","specLength":"150.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-51L","product":"頭蓋底用骨除去鉗子","shape":"直","bladeWidth":"2mm","specLength":"170.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-61","product":"頭蓋底用骨除去鉗子","shape":"直","bladeWidth":"1mm","specLength":"150.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-71","product":"頭蓋底用骨除去鉗子（特注）","shape":"直","bladeWidth":"1.5mm","specLength":"150.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-81","product":"骨除去鉗子　太","shape":"直","bladeWidth":"2mm","specLength":"150.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj8083-81","product":"骨除去鉗子　太","shape":"直","bladeWidth":"2mm","specLength":"150.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-82","product":"骨除去鉗子　太","shape":"直","bladeWidth":"2mm","specLength":"120.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj8083-82","product":"骨除去鉗子　太","shape":"直","bladeWidth":"2mm","specLength":"120.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-86","product":"骨除去鉗子　太　(特注）","shape":"直","bladeWidth":"3mm","specLength":"150.0","material":"","customer":"フジタ医科"},{"productCode":"fj8083-91","product":"骨除去鉗子　太","shape":"直","bladeWidth":"1.5mm","specLength":"150.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj8083-91","product":"骨除去鉗子　太","shape":"直","bladeWidth":"1.5mm","specLength":"150.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-92","product":"骨除去鉗子　太","shape":"直","bladeWidth":"1.5mm","specLength":"120.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj8083-92","product":"骨除去鉗子　太","shape":"直","bladeWidth":"1.5mm","specLength":"120.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8026-tak-13","product":"下垂体剪刃 130mm","shape":"直","bladeWidth":"","specLength":"130.0","material":"小鉗子　レバー","customer":"フジタ医科"},{"productCode":"fj8026-tak-13","product":"下垂体剪刃 130mm","shape":"直","bladeWidth":"","specLength":"130.0","material":"小鉗子　本体","customer":"フジタ医科"},{"productCode":"fj8026-10A-15","product":"下垂体鋸刃　剪刀","shape":"直","bladeWidth":"","specLength":"150.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8026-10A-15","product":"下垂体鋸刃　剪刀","shape":"直","bladeWidth":"","specLength":"150.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-11A-15","product":"下垂体鋸刃　剪刀","shape":"上向","bladeWidth":"","specLength":"150.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8026-11A-15","product":"下垂体鋸刃　剪刀","shape":"上向","bladeWidth":"","specLength":"150.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8056-11A-170","product":"下垂体鋸刃　剪刀","shape":"上向","bladeWidth":"","specLength":"170.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8056-11A-170","product":"下垂体鋸刃　剪刀","shape":"上向","bladeWidth":"","specLength":"170.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-10A-170","product":"下垂体鋸刃　剪刀","shape":"直","bladeWidth":"","specLength":"170.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8026-10A-170","product":"下垂体鋸刃　剪刀","shape":"直","bladeWidth":"","specLength":"170.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-10","product":"下垂体マイクロ剪刃","shape":"直","bladeWidth":"","specLength":"190.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8026-10","product":"下垂体マイクロ剪刃","shape":"直","bladeWidth":"","specLength":"190.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-11","product":"下垂体マイクロ剪刀","shape":"上向","bladeWidth":"","specLength":"190.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-12","product":"下垂体マイクロ剪刀","shape":"右曲","bladeWidth":"","specLength":"190.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-13","product":"下垂体マイクロ剪刀","shape":"左曲","bladeWidth":"","specLength":"190.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-14","product":"下垂体マイクロ剪刀","shape":"下向","bladeWidth":"","specLength":"190.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8026-61","product":"シリンダー用マイクロ剪刃","shape":"直","bladeWidth":"","specLength":"135.0","material":"","customer":"フジタ医科"},{"productCode":"fj8026-61","product":"シリンダー用マイクロ剪刃","shape":"直","bladeWidth":"","specLength":"135.0","material":"小小手元","customer":"フジタ医科"},{"productCode":"fj2010tanigawa-6s","product":"下垂体剪刀","shape":"直","bladeWidth":"","specLength":"150.0","material":"","customer":"フジタ医科"},{"productCode":"fj2010tanigawa-6s","product":"下垂体剪刀","shape":"直","bladeWidth":"","specLength":"150.0","material":"","customer":"フジタ医科"},{"productCode":"fj2010tanigawa-6u","product":"下垂体剪刀","shape":"上向","bladeWidth":"","specLength":"150.0","material":"","customer":"フジタ医科"},{"productCode":"fj2010tanigawa-6u","product":"下垂体剪刀","shape":"上向","bladeWidth":"","specLength":"150.0","material":"","customer":"フジタ医科"},{"productCode":"fj8083-61","product":"頭蓋底用骨除去鉗子","shape":"直","bladeWidth":"1㎜","specLength":"150.0","material":"","customer":"フジタ医科"},{"productCode":"fj8083-???","product":"頭蓋底骨除去鉗子","shape":"直","bladeWidth":"2.2mm","specLength":"150.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8083-???","product":"頭蓋底骨除去鉗子","shape":"直","bladeWidth":"2.2mm","specLength":"150.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8083-???","product":"頭蓋底骨除去鉗子","shape":"直","bladeWidth":"2.0","specLength":"170.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8083-???","product":"頭蓋底骨除去鉗子","shape":"直","bladeWidth":"2.0","specLength":"170.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8083-51","product":"頭蓋底用骨除去鉗子","shape":"直","bladeWidth":"2㎜","specLength":"150.0","material":"","customer":"フジタ医科"},{"productCode":"fj8083-51Ｌ","product":"頭蓋底用骨除去鉗子","shape":"直","bladeWidth":"2㎜","specLength":"170.0","material":"","customer":"フジタ医科"},{"productCode":"fj8083-52","product":"頭蓋底骨除去鉗子(Fレバー)","shape":"右向","bladeWidth":"2.0","specLength":"150.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8083-52","product":"頭蓋底骨除去鉗子(Fレバー)","shape":"右向","bladeWidth":"2.0","specLength":"150.0","material":"段付きヘルニア　本体","customer":"フジタ医科"},{"productCode":"fj8083-52","product":"頭蓋底骨除去鉗子(Fレバー)","shape":"左向","bladeWidth":"2.0","specLength":"150.0","material":"ヘルニア　レバー","customer":"フジタ医科"},{"productCode":"fj8083-52","product":"頭蓋底骨除去鉗子(Fレバー)","shape":"左向","bladeWidth":"2.0","specLength":"150.0","material":"段付きヘルニアレバー","customer":"フジタ医科"},{"productCode":"fj120-2S","product":"頭蓋底骨除去鉗子(M1レバー)","shape":"直","bladeWidth":"2.0","specLength":"120.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj120-2S","product":"頭蓋底骨除去鉗子(M1レバー)","shape":"直","bladeWidth":"2.0","specLength":"120.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj150-2S","product":"頭蓋底骨除去鉗子(M1レバー)","shape":"直","bladeWidth":"2.0","specLength":"150.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj150-2S","product":"頭蓋底骨除去鉗子(M1レバー)","shape":"直","bladeWidth":"2.0","specLength":"150.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8083-86","product":"頭蓋底骨除去鉗子(M1レバー)太(特注)","shape":"直","bladeWidth":"3.0","specLength":"150.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj8083-86","product":"頭蓋底骨除去鉗子(M1レバー)太(特注)","shape":"直","bladeWidth":"3.0","specLength":"150.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8211-10","product":"蝶形骨ケリソン","shape":"斜上向","bladeWidth":"1㎜","specLength":"170.0","material":"Ｍ１レバー","customer":"フジタ医科"},{"productCode":"fj8211-10","product":"蝶形骨ケリソン","shape":"斜上向","bladeWidth":"1.0","specLength":"170.0","material":"段付きケリソン　本体","customer":"フジタ医科"},{"productCode":"fj8042-64、65","product":"アリゲータ鉗子","shape":"左右開き","bladeWidth":"","specLength":"135.0","material":"小鉗子　本体","customer":"フジタ医科"},{"productCode":"fj135-aL","product":"アリゲータ鉗子","shape":"左可動","bladeWidth":"１","specLength":"135.0","material":"小鉗子　本体","customer":"フジタ医科"},{"productCode":"fj8055-02","product":"深部用持針器　15°","shape":"上向","bladeWidth":"","specLength":"160.0","material":"","customer":"フジタ医科"},{"productCode":"fj8055-02","product":"深部用持針器　15°","shape":"上向","bladeWidth":"","specLength":"160.0","material":"","customer":"フジタ医科"},{"productCode":"fj8055-03","product":"深部用持針器　45°　ｱﾘｼﾞ","shape":"上向","bladeWidth":"","specLength":"170.0","material":"","customer":"フジタ医科"},{"productCode":"fj8055-03","product":"深部用持針器　45°　ｱﾘｼﾞ","shape":"上向","bladeWidth":"","specLength":"170.0","material":"","customer":"フジタ医科"},{"productCode":"ne5155-02（検査記録）","product":"脊椎用鋭匙鉗子","shape":"直","bladeWidth":"2mm","specLength":"180.0","material":"くの字レバー","customer":"根本商会"},{"productCode":"ne5155-02（検査記録）","product":"脊椎用鋭匙鉗子","shape":"直","bladeWidth":"2mm","specLength":"180.0","material":"段付きケリソン　本体","customer":"根本商会"},{"productCode":"ne5155-03（検査記録）","product":"脊椎用鋭匙鉗子","shape":"直","bladeWidth":"3mm","specLength":"180.0","material":"くの字レバー","customer":"根本商会"},{"productCode":"ne5155-03（検査記録）","product":"脊椎用鋭匙鉗子","shape":"直","bladeWidth":"3mm","specLength":"180.0","material":"段付きケリソン　本体","customer":"根本商会"},{"productCode":"ne5155-04（検査記録）","product":"脊椎用鋭匙鉗子","shape":"直","bladeWidth":"4mm","specLength":"180.0","material":"段付きケリソン　本体","customer":"根本商会"},{"productCode":"ne5156-08（検査記録）","product":"特大パンチ","shape":"直","bladeWidth":"8mm","specLength":"195.0","material":"","customer":"根本商会"},{"productCode":"ne5156-08（検査記録）","product":"特大パンチ","shape":"直","bladeWidth":"8mm","specLength":"195.0","material":"","customer":"根本商会"},{"productCode":"ze-3","product":"鋭匙鉗子","shape":"直","bladeWidth":"3mm","specLength":"","material":"ヘルニア　本体","customer":"ゾンネ医科"},{"productCode":"ze-3","product":"鋭匙鉗子","shape":"直","bladeWidth":"3mm","specLength":"","material":"ヘルニア　レバー","customer":"ゾンネ医科"},{"productCode":"ze-2","product":"鋭匙鉗子","shape":"直","bladeWidth":"2mm","specLength":"","material":"ヘルニア　本体","customer":"ゾンネ医科"},{"productCode":"ze-2","product":"鋭匙鉗子","shape":"直","bladeWidth":"2mm","specLength":"","material":"ヘルニア　レバー","customer":"ゾンネ医科"},{"productCode":"po053","product":"鋭匙鉗子","shape":"上開","bladeWidth":"4mm","specLength":"","material":"","customer":"ゾンネ医科"},{"productCode":"zk-2-165","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"2mm","specLength":"165.0","material":"","customer":"ゾンネ医科"},{"productCode":"zk-2-165","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"2mm","specLength":"165.0","material":"","customer":"ゾンネ医科"},{"productCode":"zk-2-180","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"2mm","specLength":"180.0","material":"ヘルニア　本体","customer":"ゾンネ医科"},{"productCode":"zk-2-180","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"2mm","specLength":"180.0","material":"ヘルニア　レバー","customer":"ゾンネ医科"},{"productCode":"zk-3-180","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"3mm","specLength":"180.0","material":"ヘルニア　本体","customer":"ゾンネ医科"},{"productCode":"zk-3-180","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"3mm","specLength":"180.0","material":"ヘルニア　レバー","customer":"ゾンネ医科"},{"productCode":"zk-4-180","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"4mm","specLength":"180.0","material":"","customer":"ゾンネ医科"},{"productCode":"zk-5-180","product":"ケリソンパンチ","shape":"斜刃","bladeWidth":"5mm","specLength":"180.0","material":"","customer":"ゾンネ医科"},{"productCode":"","product":"広南パンチ","shape":"ひねり","bladeWidth":"2mm","specLength":"155.0","material":"ヘルニア　本体","customer":"ゾンネ医科"},{"productCode":"zp-2-kounan","product":"広南パンチ","shape":"ひねり","bladeWidth":"","specLength":"155.0","material":"ヘルニア　レバー","customer":"ゾンネ医科"},{"productCode":"zp-1.8-kounan","product":"広南パンチ（マイクロ鋭匙鉗子のこと）","shape":"ひねり","bladeWidth":"1.8mm","specLength":"125.0","material":"","customer":"ゾンネ医科"},{"productCode":"ze09504S","product":"菊池鋭匙鉗子","shape":"直","bladeWidth":"4mm","specLength":"95","material":"ヘルニア　本体","customer":"ゾンネ医科"},{"productCode":"SW-15-S","product":"頭蓋底鋭匙鉗子","shape":"直","bladeWidth":"1.5mm","specLength":"","material":"コットマン　本体","customer":"欧和通商"},{"productCode":"SW-15-U","product":"頭蓋底鋭匙鉗子","shape":"上向","bladeWidth":"1.5mm","specLength":"","material":"コットマン　本体","customer":"欧和通商"},{"productCode":"SW-20-S","product":"頭蓋底鋭匙鉗子","shape":"直","bladeWidth":"2mm","specLength":"","material":"コットマン　本体","customer":"欧和通商"},{"productCode":"SW-20-U","product":"頭蓋底鋭匙鉗子","shape":"上向","bladeWidth":"2mm","specLength":"","material":"","customer":"欧和通商"},{"productCode":"SW-30-S","product":"頭蓋底鋭匙鉗子","shape":"直","bladeWidth":"3mm","specLength":"","material":"コットマン　本体","customer":"欧和通商"},{"productCode":"M-1820","product":"ヘラクレス　（ﾛｺﾞﾅｼ）","shape":"直","bladeWidth":"3.5mm","specLength":"200.0","material":"長レバー　本体","customer":"イナミ"},{"productCode":"M-1820","product":"ヘラクレス","shape":"直","bladeWidth":"3.5mm","specLength":"200.0","material":"長レバー　小","customer":"イナミ"},{"productCode":"SKO-n-4","product":"鋭匙鉗子　握り型　ｱﾘｼﾞ","shape":"直","bladeWidth":"4mm","specLength":"160.0","material":"","customer":"新興光機"},{"productCode":"SKO-３","product":"鋭匙鉗子　握り型　ｱﾘｼﾞ","shape":"直","bladeWidth":"3mm","specLength":"","material":"","customer":"新興光機"},{"productCode":"SKO-２","product":"鋭匙鉗子　握り型","shape":"直","bladeWidth":"2mm","specLength":"","material":"","customer":"新興光機"},{"productCode":"SKO-","product":"鋭匙鉗子　握り型","shape":"直","bladeWidth":"5mm","specLength":"","material":"","customer":"新興光機"},{"productCode":"SKO-f-4","product":"鋭匙鉗子　指かけ","shape":"直","bladeWidth":"4mm","specLength":"","material":"グリワルド 本体","customer":"新興光機"},{"productCode":"SKO-f-4","product":"鋭匙鉗子　指かけ","shape":"直","bladeWidth":"4mm","specLength":"","material":"グリワルド　レバー","customer":"新興光機"},{"productCode":"SKO-f-3","product":"鋭匙鉗子　指かけ","shape":"直","bladeWidth":"3mm","specLength":"","material":"グリワルド 本体","customer":"新興光機"},{"productCode":"SKO-f-4","product":"鋭匙鉗子　指かけ","shape":"直","bladeWidth":"3mm","specLength":"","material":"グリワルド　レバー","customer":"新興光機"},{"productCode":"SKO-f-2","product":"鋭匙鉗子指掛型（グリ）","shape":"直","bladeWidth":"2mm","specLength":"","material":"グリワルド 本体","customer":"新興光機"},{"productCode":"SKO-f-2","product":"鋭匙鉗子指掛型（グリ）","shape":"直","bladeWidth":"2mm","specLength":"","material":"グリワルド　レバー","customer":"新興光機"},{"productCode":"YDM-01","product":"骨パンチ　アップノーズ","shape":"","bladeWidth":"2mm","specLength":"210.0","material":"","customer":"YDM"},{"productCode":"TY882A3","product":"クロワード椎間板鋭匙","shape":"直","bladeWidth":"3mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY882A4","product":"クロワード椎間板鋭匙","shape":"直","bladeWidth":"4mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY882B3","product":"クロワード椎間板鋭匙","shape":"上向","bladeWidth":"3mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY882B4","product":"クロワード椎間板鋭匙","shape":"上向","bladeWidth":"4mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886C20","product":"ケリソン骨パンチ","shape":"上向","bladeWidth":"2mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886C30","product":"ケリソン骨パンチ","shape":"上向","bladeWidth":"3mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886A10","product":"ケリソン骨パンチ90°","shape":"直角刃　上向","bladeWidth":"1mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886A20","product":"ケリソン骨パンチ90°","shape":"直角刃　上向","bladeWidth":"2mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886A30","product":"ケリソン骨パンチ90°","shape":"直角刃　上向","bladeWidth":"3mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886A30","product":"ケリソン骨パンチ90°","shape":"直角刃　上向","bladeWidth":"3mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886A40","product":"ケリソン骨パンチ90°","shape":"直角刃　上向","bladeWidth":"4mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"TY886A40","product":"ケリソン骨パンチ90°","shape":"直角刃　上向","bladeWidth":"4mm","specLength":"180.0","material":"","customer":"大祐医科"},{"productCode":"BQM0001","product":"Tケリソンパンチ　弱弯2mm","shape":"弱弯","bladeWidth":"2mm","specLength":"","material":"","customer":"サージカルスパイン"},{"productCode":"BQM0002","product":"Tケリソンパンチ　強弯2mm","shape":"強弯","bladeWidth":"2mm","specLength":"","material":"","customer":"サージカルスパイン"},{"productCode":"BQM00011","product":"Tケリソンパンチ　弱弯3mm","shape":"弱弯","bladeWidth":"3mm","specLength":"","material":"","customer":"サージカルスパイン"},{"productCode":"BQM00012","product":"Tケリソンパンチ　強弯3mm","shape":"強弯","bladeWidth":"3mm","specLength":"","material":"","customer":"サージカルスパイン"},{"productCode":"BQM10020","product":"TTケリソンパンチレフト　3mm","shape":"左向","bladeWidth":"3mm","specLength":"","material":"","customer":"サージカルスパイン"},{"productCode":"BQM10040","product":"TTケリソンパンチライト　3mm","shape":"右向","bladeWidth":"3mm","specLength":"","material":"","customer":"サージカルスパイン"},{"productCode":"KR2020320","product":"ケリソン骨パンチ","shape":"斜刃・カーブ","bladeWidth":"2mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KR2020120","product":"ケリソン骨パンチ","shape":"斜刃","bladeWidth":"2mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KRS000000","product":"特注:色しっぽケリソン骨パンチ","shape":"斜刃","bladeWidth":"4mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2010120","product":"色しっぽケリソン　PL","shape":"斜刃","bladeWidth":"1mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2020120","product":"色しっぽケリソン RD　ｳｽｲ","shape":"斜刃","bladeWidth":"2mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2030120","product":"色しっぽケリソン　BL","shape":"斜刃","bladeWidth":"3mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2040120","product":"色しっぽケリソン　OR","shape":"斜刃","bladeWidth":"4mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2050120","product":"色しっぽケリソン　GR","shape":"斜刃","bladeWidth":"5mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2060120","product":"色しっぽケリソン　PL","shape":"斜刃","bladeWidth":"6mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2020320","product":"色しっぽカーブドケリソン　RD","shape":"斜刃","bladeWidth":"2mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2030320","product":"色しっぽカーブドケリソン　BL","shape":"斜刃","bladeWidth":"3mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2020100","product":"色しっぽ鋭匙鉗子　RD　ｱﾘｼﾞ","shape":"直","bladeWidth":"2mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2030100","product":"色しっぽ鋭匙鉗子　BL　ｱﾘｼﾞ","shape":"直","bladeWidth":"3mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2040100","product":"色しっぽ鋭匙鉗子　OR","shape":"直","bladeWidth":"4mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2050100","product":"色しっぽ鋭匙鉗子　GR","shape":"直","bladeWidth":"5mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2060100","product":"色しっぽ鋭匙鉗子　PL","shape":"直","bladeWidth":"6mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2020200","product":"色しっぽ鋭匙鉗子　RD　ｱﾘｼﾞ","shape":"上向","bladeWidth":"2mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2030200","product":"色しっぽ鋭匙鉗子　BL　ｱﾘｼﾞ","shape":"上向","bladeWidth":"3mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2040200","product":"色しっぽ鋭匙鉗子　OR","shape":"上向","bladeWidth":"4mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2050200","product":"色しっぽ鋭匙鉗子　GR","shape":"上向","bladeWidth":"5mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"PC2060200","product":"色しっぽ鋭匙鉗子　PL","shape":"上向","bladeWidth":"6mm","specLength":"200.0","material":"","customer":"マイステック"},{"productCode":"KC2020320","product":"","shape":"","bladeWidth":"","specLength":"","material":"","customer":""},{"productCode":"KC2030320","product":"","shape":"","bladeWidth":"","specLength":"","material":"","customer":""},{"productCode":"MO303","product":"内視鏡下用色しっぽ鋭匙鉗子","shape":"","bladeWidth":"3㎜","specLength":"320.0","material":"","customer":"マイステック"},{"productCode":"MO363","product":"内視鏡下用色しっぽ鋭匙鉗子","shape":"","bladeWidth":"3㎜","specLength":"260.0","material":"","customer":"マイステック"},{"productCode":"MO366","product":"内視鏡下用色しっぽ鋭匙鉗子","shape":"","bladeWidth":"4㎜","specLength":"260.0","material":"","customer":"マイステック"},{"productCode":"SO423","product":"特注：内視鏡下パンチ","shape":"","bladeWidth":"1.7㎜","specLength":"320.0","material":"","customer":"マイステック"},{"productCode":"SO403","product":"特注：内視鏡下ケリソンパンチ","shape":"","bladeWidth":"2.5㎜","specLength":"320.0","material":"","customer":"マイステック"},{"productCode":"SO465","product":"特注：内視鏡下ケリソンパンチ","shape":"","bladeWidth":"2㎜","specLength":"260.0","material":"","customer":"マイステック"},{"productCode":"SO446","product":"特注：横向ケリソンパンチ","shape":"左向","bladeWidth":"3㎜","specLength":"","material":"","customer":"マイステック"},{"productCode":"SO348","product":"内視鏡下用色しっぽケリソンパンチ BL","shape":"","bladeWidth":"3㎜","specLength":"320.0","material":"","customer":"マイステック"},{"productCode":"SO349","product":"内視鏡下用色しっぽケリソンパンチ OR","shape":"","bladeWidth":"4㎜","specLength":"320.0","material":"","customer":"マイステック"},{"productCode":"SO507","product":"特注:狭窄用TBﾓﾃﾞﾙﾀｲﾌﾟ ｹﾘｿﾝﾊﾟﾝﾁ","shape":"","bladeWidth":"3㎜","specLength":"230.0","material":"","customer":"マイステック"},{"productCode":"SO562","product":"特注:MED(UBE)ヘルニア鉗子","shape":"直","bladeWidth":"6㎜","specLength":"180.0","material":"","customer":"マイステック"},{"productCode":"SO563","product":"特注:MED(UBE)ヘルニア鉗子","shape":"上向","bladeWidth":"6㎜","specLength":"180.0","material":"","customer":"マイステック"},{"productCode":"SO589","product":"特注:細型ｹﾘｿﾝﾊﾟﾝﾁ","shape":"","bladeWidth":"2㎜","specLength":"180.0","material":"","customer":"マイステック"},{"productCode":"okinomiya-006","product":"持針器　在庫あり","shape":"直","bladeWidth":"","specLength":"180.0","material":"西ハター　レバー","customer":"西野医科"},{"productCode":"okinomiya-200","product":"ケリソンスタンチェ","shape":"上向","bladeWidth":"2㎜","specLength":"210.0","material":"","customer":"西野医科"},{"productCode":"okinomiya-112","product":"カーブドケリソン","shape":"弱弯上向","bladeWidth":"3㎜","specLength":"245.0","material":"","customer":"西野医科"},{"productCode":"okinomiya","product":"ダネック型鋭匙鉗子","shape":"上向30°","bladeWidth":"2㎜","specLength":"180.0","material":"","customer":"西野医科"},{"productCode":"BAIRI3","product":"倍力鋭匙鉗子　試作品","shape":"","bladeWidth":"3㎜","specLength":"","material":"","customer":"スイゼン"},{"productCode":"BAIRI8","product":"倍力鋭匙鉗子　試作品","shape":"","bladeWidth":"8㎜","specLength":"","material":"","customer":"スイゼン"},{"productCode":"1830-100","product":"倍力鋭匙鉗子","shape":"直","bladeWidth":"3㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1830-220","product":"倍力鋭匙鉗子　Aタイプ","shape":"直","bladeWidth":"3㎜","specLength":"220.0","material":"","customer":"スイゼン"},{"productCode":"1840-100","product":"倍力鋭匙鉗子","shape":"直","bladeWidth":"4㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1840-200","product":"倍力鋭匙鉗子　Bタイプ","shape":"直","bladeWidth":"4㎜","specLength":"200.0","material":"","customer":"スイゼン"},{"productCode":"1840-180","product":"倍力鋭匙鉗子　A・B共用","shape":"直","bladeWidth":"4㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1850-100","product":"倍力鋭匙鉗子","shape":"直","bladeWidth":"5㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1850-200","product":"倍力鋭匙鉗子　Bタイプ","shape":"直","bladeWidth":"5㎜","specLength":"200.0","material":"","customer":"スイゼン"},{"productCode":"1850-180","product":"倍力鋭匙鉗子　A・B共用","shape":"直","bladeWidth":"5㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1850-200","product":"倍力鋭匙鉗子","shape":"上向","bladeWidth":"5㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1860-100","product":"倍力鋭匙鉗子","shape":"直","bladeWidth":"6㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1860-200","product":"倍力鋭匙鉗子　Bタイプ","shape":"直","bladeWidth":"6㎜","specLength":"200.0","material":"","customer":"スイゼン"},{"productCode":"1860-180","product":"倍力鋭匙鉗子　A・B共用","shape":"直","bladeWidth":"6㎜","specLength":"180.0","material":"","customer":"スイゼン"},{"productCode":"1880-100","product":"倍力鋭匙鉗子","shape":"直","bladeWidth":"8㎜","specLength":"","material":"","customer":"スイゼン"},{"productCode":"G-K178-2¥","product":"ケリソンパンチ","shape":"斜刃上向","bladeWidth":"2㎜","specLength":"178.0","material":"","customer":"ユフ"},{"productCode":"G-K178-3¥","product":"ケリソンパンチ","shape":"斜刃上向","bladeWidth":"3㎜","specLength":"178.0","material":"","customer":"ユフ"},{"productCode":"G-R160-3","product":"椎間板剔出鉗子Ⅱ","shape":"直","bladeWidth":"3㎜","specLength":"160.0","material":"","customer":"ユフ"},{"productCode":"26001","product":"tezoeスタンツェ ｳｽｲ","shape":"直・上向","bladeWidth":"赤","specLength":"26001","material":"","customer":"ユフ"},{"productCode":"26002","product":"tezoeスタンツェ ｳｽｲ専","shape":"直・下向","bladeWidth":"青","specLength":"26002","material":"","customer":"ユフ"},{"productCode":"26011","product":"tezoeスタンツェ ｳｽｲ","shape":"弱弯・上向","bladeWidth":"赤","specLength":"26011","material":"","customer":"ユフ"},{"productCode":"26012","product":"tezoeスタンツェ ｱﾘｼﾞ","shape":"弱弯・下向","bladeWidth":"青","specLength":"26012","material":"","customer":"ユフ"},{"productCode":"26021","product":"tezoeスタンツェ ｳｽｲ","shape":"強弯・上向","bladeWidth":"赤","specLength":"26021","material":"","customer":"ユフ"},{"productCode":"26022","product":"tezoeスタンツェ ｳｽｲ専","shape":"強弯・下向","bladeWidth":"青","specLength":"26022","material":"","customer":"ユフ"},{"productCode":"35002","product":"tezoeケリソン","shape":"直・上向35°","bladeWidth":"紫","specLength":"35002","material":"","customer":"ユフ"},{"productCode":"TSKA2J01","product":"慈大式 細鋭匙鉗子","shape":"直･前開","bladeWidth":"","specLength":"KA2J01","material":"西ハタ　本体","customer":"ＴＳメディカル"},{"productCode":"TSKA2J01","product":"慈大式 細鋭匙鉗子","shape":"直･前開","bladeWidth":"","specLength":"KA2J01","material":"西ハター　レバー","customer":"ＴＳメディカル"},{"productCode":"TSKA2J02","product":"慈大式 細鋭匙鉗子","shape":"直･上開","bladeWidth":"","specLength":"KA2J02","material":"西ハタ　本体","customer":"ＴＳメディカル"},{"productCode":"TSKA2J02","product":"慈大式 細鋭匙鉗子","shape":"直･上開","bladeWidth":"","specLength":"KA2J02","material":"西ハター　レバー","customer":"ＴＳメディカル"},{"productCode":"","product":"截除鉗子 ｱﾘｼﾞ","shape":"直","bladeWidth":"","specLength":"","material":"","customer":"ＴＳメディカル"},{"productCode":"","product":"截除鉗子 ｱﾘｼﾞ","shape":"直上向","bladeWidth":"","specLength":"","material":"","customer":"ＴＳメディカル"},{"productCode":"","product":"截除鉗子 ｱﾘｼﾞ","shape":"弱弯","bladeWidth":"","specLength":"","material":"","customer":"ＴＳメディカル"},{"productCode":"","product":"截除鉗子 ｱﾘｼﾞ","shape":"弱弯・上向","bladeWidth":"","specLength":"","material":"","customer":"ＴＳメディカル"},{"productCode":"TSKA2N01","product":"西端 小 鋭匙鉗子 Ａ ｱﾘｼﾞ","shape":"強弯","bladeWidth":"","specLength":"KA2N01","material":"西ハタ　本体","customer":"ＴＳメディカル"},{"productCode":"TSKA2N02","product":"西端 小 鋭匙鉗子 Ｂ ｱﾘｼﾞ","shape":"弱弯","bladeWidth":"","specLength":"KA2N02","material":"西ハタ　本体","customer":"ＴＳメディカル"}];

function getProductMasterStatus_() {
  return { status: PRODUCT_MASTER_STATE_.status, warning: PRODUCT_MASTER_STATE_.warning || "", asOf: PRODUCT_MASTER_STATE_.asOf || "", count: Number(PRODUCT_MASTER_STATE_.count || 0) };
}

function loadProductMaster_(forceLive, deferCachePublication) {
  if (!forceLive && PRODUCT_MASTER_REQUEST_ROWS_) return PRODUCT_MASTER_REQUEST_ROWS_;
  var cache = null;
  try { if (typeof CacheService !== "undefined") cache = CacheService.getScriptCache(); } catch (error) {}
  if (!forceLive && cache) {
    try {
      var cached = readProductMasterCache_(cache);
      if (cached) {
        PRODUCT_MASTER_REQUEST_ROWS_ = cached.rows;
        PRODUCT_MASTER_STATE_ = { status: "cached", warning: cached.warning || "", asOf: cached.asOf || "", count: cached.rows.length };
        return cached.rows;
      }
    } catch (error) {}
  }
  try {
    var spreadsheet = SpreadsheetApp.openById(PRODUCT_MASTER_SPREADSHEET_ID_);
    var sheets = spreadsheet.getSheets();
    var target = null;
    for (var i = 0; i < sheets.length; i += 1) if (Number(sheets[i].getSheetId()) === PRODUCT_MASTER_SHEET_ID_) { target = sheets[i]; break; }
    if (!target) throw new Error("製品マスタの対象シートが見つかりません。");
    var lastRow = Number(target.getLastRow() || 0);
    if (lastRow < 4) throw new Error("製品マスタにデータ行がありません。");
    // Read only A:F and H. Column G and all price columns are intentionally excluded.
    var af = target.getRange(4, 1, lastRow - 3, 6).getDisplayValues();
    var h = target.getRange(4, 8, lastRow - 3, 1).getDisplayValues();
    var rows = [];
    for (var rowIndex = 0; rowIndex < af.length; rowIndex += 1) {
      var row = af[rowIndex], productCode = String(row[0] || "").trim(), product = String(row[1] || "").trim();
      if (!productCode && !product) continue;
      rows.push({ productCode: productCode, product: product, shape: String(row[2] || "").trim(), bladeWidth: String(row[3] || "").trim(), specLength: String(row[4] || "").trim(), material: String(row[5] || "").trim(), customer: String(h[rowIndex] && h[rowIndex][0] || "").trim() });
    }
    if (!rows.length) throw new Error("製品マスタに照合できる行がありません。");
    var asOf = new Date().toISOString();
    if (cache && !deferCachePublication) try { writeProductMasterCache_(cache, rows, asOf, "", "live"); } catch (error) {}
    PRODUCT_MASTER_REQUEST_ROWS_ = rows;
    PRODUCT_MASTER_STATE_ = { status: "live", warning: "", asOf: asOf, count: rows.length };
    return rows;
  } catch (error) {
    var previous = null;
    if (cache) try { previous = readProductMasterCache_(cache); } catch (cacheError) {}
    if (previous) {
      PRODUCT_MASTER_REQUEST_ROWS_ = previous.rows;
      PRODUCT_MASTER_STATE_ = { status: "cached", warning: "製品マスタのライブ読込に失敗しました。" + String(error && error.message || error) + " 保存済みキャッシュを使用しています。", asOf: previous.asOf || "", count: previous.rows.length };
      return previous.rows;
    }
    var snapshotWarning = "製品マスタのライブ読込に失敗しました。" + String(error && error.message || error) + " 2026-10-06時点の組込スナップショットを使用しています。";
    if (cache && !deferCachePublication) try { writeProductMasterCache_(cache, PRODUCT_MASTER_SNAPSHOT_, PRODUCT_MASTER_SNAPSHOT_AS_OF_, snapshotWarning, "snapshot"); } catch (cacheWriteError) {}
    PRODUCT_MASTER_REQUEST_ROWS_ = PRODUCT_MASTER_SNAPSHOT_;
    PRODUCT_MASTER_STATE_ = { status: "snapshot", warning: snapshotWarning, asOf: PRODUCT_MASTER_SNAPSHOT_AS_OF_, count: PRODUCT_MASTER_SNAPSHOT_.length };
    return PRODUCT_MASTER_SNAPSHOT_;
  }
}

function readProductMasterCache_(cache) {
  var raw = cache.get(PRODUCT_MASTER_CACHE_PREFIX_ + ":manifest");
  if (!raw) return null;
  var manifest = JSON.parse(raw);
  if (!manifest || !manifest.generation || !Number.isInteger(manifest.chunks) || manifest.chunks < 1 || manifest.chunks > 100) return null;
  var encoded = "";
  for (var i = 0; i < manifest.chunks; i += 1) {
    var chunk = cache.get(PRODUCT_MASTER_CACHE_PREFIX_ + ":" + manifest.generation + ":" + i);
    if (chunk === null || chunk === undefined) return null;
    encoded += chunk;
  }
  var payload = JSON.parse(encoded);
  if (!payload || !Array.isArray(payload.rows) || !payload.rows.length) return null;
  return { rows: payload.rows, asOf: manifest.asOf || payload.asOf || "", warning: manifest.warning || "", source: manifest.source || "live" };
}

function writeProductMasterCache_(cache, rows, asOf, warning, source) {
  var generation = String(Date.now()) + "-" + String(Math.floor(Math.random() * 1000000000));
  var encoded = JSON.stringify({ rows: rows, asOf: asOf });
  var chunks = [];
  for (var offset = 0; offset < encoded.length; offset += PRODUCT_MASTER_CACHE_CHUNK_CHARS_) chunks.push(encoded.slice(offset, offset + PRODUCT_MASTER_CACHE_CHUNK_CHARS_));
  for (var i = 0; i < chunks.length; i += 1) cache.put(PRODUCT_MASTER_CACHE_PREFIX_ + ":" + generation + ":" + i, chunks[i], PRODUCT_MASTER_CACHE_SECONDS_);
  // Publish only after all generation-specific chunks exist; readers never observe partial writes.
  cache.put(PRODUCT_MASTER_CACHE_PREFIX_ + ":manifest", JSON.stringify({ generation: generation, chunks: chunks.length, asOf: asOf, warning: warning || "", source: source || "live" }), PRODUCT_MASTER_CACHE_SECONDS_);
}

function refreshProductMaster() {
  requireAdminAccess_();
  ensureSystem_();
  PRODUCT_MASTER_REQUEST_ROWS_ = null;
  // Fetch outside the shared lock. Publish only after checking the current role.
  var rows = loadProductMaster_(true, true);
  var status = getProductMasterStatus_();
  if (status.status !== "live") throw new Error(status.warning || "製品マスタを更新できませんでした。");
  return withDocumentLock_(function() {
    requireAdminAccess_();
    if (typeof CacheService !== "undefined") {
      try { writeProductMasterCache_(CacheService.getScriptCache(), rows, status.asOf, "", "live"); } catch (cacheError) {}
    }
    var settings = readSettings_() || {};
    var mirrorWarning = typeof syncPolishingMirrorBestEffort_ === "function" ? syncPolishingMirrorBestEffort_() : "";
    return { jobs: decorateProductJobs_(readJobs_(), settings), productMasterStatus: getProductMasterStatus_(), mirrorWarning: mirrorWarning };
  });
}

function decorateProductJobs_(jobs, settings) {
  var master = loadProductMaster_(false), rules = parsePolishingProductRules_(settings && settings.polishingProductRules);
  var labelRules = parseProductLabelRules_(settings && settings.productLabelRules);
  return (jobs || []).map(function(job) {
    var cleanProduct = typeof cleanTanakaImportedProductName_ === "function" ? cleanTanakaImportedProductName_(job.product, job.customer) : job.product;
    var identityJob = Object.assign({}, job, { product: cleanProduct });
    var match = matchProductMaster_(identityJob, master);
    var direct = classifyDirectProductName_([cleanProduct, match.product].join(" "));
    if (direct.source === "rule") match = Object.assign({}, match, direct);
    var productMaster = match;
    var key = productMasterKey_(identityJob, match, master);
    var override = key && rules[key];
    productMaster = Object.assign({}, match, { key: key });
    if (override && Object.prototype.hasOwnProperty.call(override, "classCode")) {
      productMaster = Object.assign({}, productMaster, { classCode: normalizePolishingClassCode_(override.classCode) || "未分類", source: "manual", message: "手動設定" });
    }
    if (productMaster.classCode === "自由設定") productMaster.customRates = normalizePolishingCustomRates_(override && override.customRates);
    var productKeywords = extractProductLabelKeywords_(cleanProduct);
    var automaticKeywords = productKeywords.length ? productKeywords : match.labelKeywords;
    if (automaticKeywords.indexOf("ズレピン") < 0 && hasZurepinLabelDefault_(identityJob, match, key)) automaticKeywords = automaticKeywords.concat("ズレピン");
    var labelKey = productLabelRuleKey_(identityJob, match, key);
    var labelOverride = effectiveProductLabelRule_(labelRules, labelKey, key);
    productMaster.labelKey = labelKey;
    productMaster.displayProduct = String(cleanProduct || "");
    productMaster.automaticLabelKeywords = automaticKeywords;
    productMaster.labelKeywordAutoSource = productKeywords.length ? "product" : "master";
    productMaster.labelKeywordSource = labelOverride ? "manual" : productMaster.labelKeywordAutoSource;
    productMaster.labelKeywords = labelOverride ? normalizeProductLabelKeywords_(labelOverride.keywords) : automaticKeywords;
    job.productMaster = productMaster;
    return job;
  });
}

function hasZurepinLabelDefault_(job, match, key) {
  var matched = normalizeProductCode_(match.productCode) === "06-27-20" && normalizeProductName_(match.product) === "クロワードパンチ";
  // Also allow orders that retain the complete catalogue line in the name.
  var name = normalizeProductName_(job.product).replace(/[‐‑–−]/g, "-");
  var catalogueLine = !key.startsWith("code:") && /^06-27-20クロワードパンチ2mm(?:18cm|180mm)$/.test(name);
  if (!matched && !catalogueLine) return false;
  var customer = normalizeMasterCustomer_(job.customer);
  var width = normalizeWidth_(job.bladeWidth), length = normalizeLength_(job.specLength);
  return (!customer || customer === "田中") && (!width || width === "2") && (!length || length === "180");
}

function matchProductMaster_(job, rows) {
  job = job || {};
  var code = String(job.productCode || "").trim();
  if (!code && typeof legacyProductCodeFromNote_ === "function") code = String(legacyProductCodeFromNote_(job.note) || "").trim();
  var candidates = [];
  if (code) candidates = rows.filter(function(row) { return normalizeProductCode_(row.productCode) === normalizeProductCode_(code); });
  if (candidates.length) {
    var disambiguated = narrowMasterCandidates_(candidates, job, true);
    if (disambiguated.length > 1 && !sameMasterIdentity_(disambiguated)) return productMasterUnresolved_("ambiguous", "同じ製品番号に複数の製品・仕様があります。顧客と仕様を確認してください。", job.product);
    if (!disambiguated.length) return productMasterUnresolved_("ambiguous", "製品番号は一致しましたが、顧客または仕様が異なります。", job.product);
    return productMasterMatched_(disambiguated, code);
  }
  var jobName = normalizeProductName_(job.product || "");
  if (!jobName) return productMasterUnresolved_("unmatched", "製品番号と製品名がありません。", job.product);
  candidates = rows.filter(function(row) { return normalizeProductName_(row.product) === jobName; });
  candidates = narrowMasterCandidates_(candidates, job, false);
  if (!candidates.length) return productMasterUnresolved_("unmatched", "製品マスタに一致する製品がありません。", job.product);
  var identities = {};
  candidates.forEach(function(row) { identities[normalizeProductCode_(row.productCode) + "\u0000" + normalizeMasterCustomer_(row.customer) + "\u0000" + normalizeIdentityText_(row.product) + "\u0000" + masterSpecKey_(row)] = true; });
  if (Object.keys(identities).length > 1) return productMasterUnresolved_("ambiguous", "同名の製品が複数あります。製品番号と仕様を確認してください。", job.product);
  return productMasterMatched_(candidates, candidates[0].productCode);
}

function narrowMasterCandidates_(candidates, job, codeMatched) {
  var result = candidates.slice();
  var customer = normalizeMasterCustomer_(job.customer || "");
  if (customer) {
    if (result.some(function(row) { return normalizeMasterCustomer_(row.customer) === customer; })) result = result.filter(function(row) { return normalizeMasterCustomer_(row.customer) === customer; });
    else result = [];
  }
  var specs = [
    ["shape", normalizeIdentityText_(job.specShape || job.shape || "")],
    ["bladeWidth", normalizeWidth_(job.bladeWidth || "")],
    ["specLength", normalizeLength_(job.specLength || "")]
  ];
  specs.forEach(function(spec) {
    if (!spec[1]) return;
    var matched = result.filter(function(row) { return normalizeSpecField_(row, spec[0]) === spec[1]; });
    if (matched.length) result = matched;
    else if (!codeMatched) result = [];
  });
  return result;
}

function productMasterMatched_(rows, code) {
  var first = rows[0], materials = {};
  rows.forEach(function(row) { var material = String(row.material || "").trim(); if (material) materials[material] = true; });
  var materialList = Object.keys(materials), classResult = classifyProduct_(first.product, materialList);
  var keywords = extractProductLabelKeywords_(first.product);
  return { status: "matched", productCode: String(code || first.productCode || ""), product: first.product || "", material: materialList.join(" / "), labelKeywords: keywords, classCode: classResult.classCode, key: "", source: classResult.source, message: classResult.message,
    specShape: first.shape || "", specLength: first.specLength || "", bladeWidth: first.bladeWidth || "" };
}

function productMasterUnresolved_(status, message, product) {
  var direct = classifyDirectProductName_(product);
  return { status: status, productCode: "", product: "", material: "", labelKeywords: [], classCode: direct.classCode, key: "", source: direct.source, message: direct.source === "rule" ? direct.message : message };
}

function classifyProduct_(product, materials) {
  var direct = classifyDirectProductName_(product), material = normalizeIdentityText_((materials || []).join(" "));
  if (direct.source === "rule") return direct;
  // Product-name rules take precedence over material classes A, B, C.
  if (/グリワルド|西端/.test(material)) return { classCode: "A", source: "rule", message: "材料ルール: A" };
  if (/ヘルニア/.test(material)) return { classCode: "B", source: "rule", message: "材料ルール: B" };
  if (/コットマン|段付きケリソン|tmスタンツェ/.test(material)) return { classCode: "C", source: "rule", message: "材料ルール: C" };
  return { classCode: "未分類", source: "unclassified", message: "研磨区分を判定できません。確認してください。" };
}

function classifyDirectProductName_(product) {
  var name = normalizeIdentityText_(product);
  if (name.indexOf("倍力") >= 0) return { classCode: "特殊", source: "rule", message: "品名ルール: 倍力" };
  if (name.indexOf("メニスカス") >= 0) return { classCode: "B(メニスカス)", source: "rule", message: "品名ルール: メニスカス" };
  if (name.indexOf("慈大式") >= 0) return { classCode: "C", source: "rule", message: "品名ルール: 慈大式" };
  if (["yケリソン", "tケリソン", "色しっぽ", "tezoe"].some(function(term) { return name.indexOf(normalizeIdentityText_(term)) >= 0; })) return { classCode: "D", source: "rule", message: "品名ルール" };
  return { classCode: "未分類", source: "unclassified", message: "研磨区分を判定できません。確認してください。" };
}

function normalizeProductName_(value) {
  return normalizeIdentityText_(value).replace(PRODUCT_LABEL_KEYWORD_PATTERN_, "").replace(/[\s　]+/g, "").trim();
}
function normalizeIdentityText_(value) {
  var text = String(value || "");
  try { text = text.normalize("NFKC"); } catch (error) {}
  return text.toLowerCase().replace(/[\s　]+/g, "").replace(/[㎜]/g, "mm");
}
function normalizeProductCode_(value) { return normalizeIdentityText_(String(value || "").trim()).toUpperCase(); }
function normalizeMasterCustomer_(value) {
  var normalized = normalizeIdentityText_(value).replace(/株式会社|有限会社|合同会社/g, "");
  if (!normalized) return "";
  var aliases = [
    ["田中", "田中医科", "田中医科器械製作所"],
    ["松井", "tmマツイ"],
    ["フジタ", "フジタ医科"],
    ["サージカル", "サージカルスパイン"]
  ];
  for (var i = 0; i < aliases.length; i += 1) if (aliases[i].indexOf(normalized) >= 0) return aliases[i][0];
  return normalized;
}
function normalizeWidth_(value) {
  var text = normalizeIdentityText_(value).replace(/mm/g, "");
  if (!text) return "";
  var number = Number(text);
  return isFinite(number) ? normalizeNumeric_(number) : text;
}
function normalizeLength_(value) {
  if (value === undefined || value === null || String(value).trim() === "") return "";
  var text = normalizeIdentityText_(value), match = text.match(/^([+-]?\d+(?:\.\d+)?)\s*(mm|cm)?$/);
  if (!match) return text;
  var number = Number(match[1]);
  if (match[2] === "cm") number *= 10;
  return normalizeNumeric_(number);
}
function normalizeNumeric_(number) { return String(Math.round(number * 100) / 100); }
function normalizeSpecField_(row, field) {
  if (field === "shape") return normalizeIdentityText_(row.shape || "");
  if (field === "bladeWidth") return normalizeWidth_(row.bladeWidth || "");
  return normalizeLength_(row.specLength || "");
}
function masterSpecKey_(row) { return [normalizeIdentityText_(row.shape), normalizeWidth_(row.bladeWidth), normalizeLength_(row.specLength)].join("|"); }
function sameMasterIdentity_(rows) {
  if (rows.length < 2) return true;
  var first = rows[0], identity = normalizeMasterCustomer_(first.customer) + "|" + normalizeIdentityText_(first.product) + "|" + masterSpecKey_(first);
  return rows.every(function(row) { return normalizeMasterCustomer_(row.customer) + "|" + normalizeIdentityText_(row.product) + "|" + masterSpecKey_(row) === identity; });
}
function productMasterKey_(job, productMaster, rows) {
  job = job || {};
  var code = String(job.productCode || "").trim();
  if (!code && typeof legacyProductCodeFromNote_ === "function") code = String(legacyProductCodeFromNote_(job.note) || "").trim();
  if (productMaster && productMaster.status === "matched" && productMaster.productCode) code = String(productMaster.productCode).trim();
  var matchedRow = null;
  if (code && Array.isArray(rows)) matchedRow = rows.find(function(row) {
    if (normalizeProductCode_(row.productCode) !== normalizeProductCode_(code)) return false;
    if (productMaster && productMaster.status === "matched" && normalizeProductName_(row.product) !== normalizeProductName_(productMaster.product)) return false;
    return true;
  });
  var customer = normalizeMasterCustomer_(job.customer || matchedRow && matchedRow.customer || "");
  if (code) return "code:" + normalizeProductCode_(code) + "|customer:" + customer;
  var identity = "name:" + normalizeProductName_(job.product) + "|customer:" + customer + "|" + normalizeIdentityText_(job.specShape) + "|" + normalizeWidth_(job.bladeWidth) + "|" + normalizeLength_(job.specLength);
  return identity === "name:|customer:||||" ? "" : identity;
}
function parsePolishingProductRules_(value) {
  if (!value) return {};
  var parsed;
  try { parsed = typeof value === "string" ? JSON.parse(value) : value; } catch (error) { throw new Error("保存済みの手動研磨区分JSONが不正です。修正してから再試行してください。"); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("保存済みの手動研磨区分の形式が不正です。修正してから再試行してください。");
  return parsed;
}

function extractProductLabelKeywords_(value) {
  var text = normalizeIdentityText_(value);
  return PRODUCT_LABEL_KEYWORDS_.filter(function(keyword) {
    return text.indexOf(normalizeIdentityText_(keyword)) >= 0;
  });
}

function normalizeProductLabelKeywords_(value) {
  var errorMessage = "材料表示は" + PRODUCT_LABEL_KEYWORDS_.join("・") + "から指定してください。";
  if (!Array.isArray(value) || value.length > PRODUCT_LABEL_KEYWORDS_.length) throw new Error(errorMessage);
  var allowed = PRODUCT_LABEL_KEYWORDS_.map(normalizeIdentityText_);
  var normalized = value.map(normalizeIdentityText_);
  if (normalized.some(function(keyword) { return allowed.indexOf(keyword) < 0; })) throw new Error(errorMessage);
  return PRODUCT_LABEL_KEYWORDS_.filter(function(keyword, index) { return normalized.indexOf(allowed[index]) >= 0; });
}

function parseProductLabelRules_(value) {
  if (!value) return {};
  var rules;
  try { rules = typeof value === "string" ? JSON.parse(value) : value; } catch (error) { throw new Error("材料表示の保存内容が不正です。"); }
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) throw new Error("材料表示の保存内容が不正です。");
  return rules;
}

function productLabelRuleKey_(job, match, key) {
  if (!key || key.indexOf("code:") !== 0) return key;
  return key + "|label-spec:" + masterSpecKey_({ shape: job.specShape || match.specShape,
    specLength: job.specLength || match.specLength, bladeWidth: job.bladeWidth || match.bladeWidth });
}

function effectiveProductLabelRule_(rules, labelKey, legacyKey) {
  var rule = labelKey && (rules[labelKey] || rules[legacyKey]);
  return rule && !rule.automatic ? rule : null;
}

function productLabelSignature_(job) {
  var master = job.productMaster || {};
  var text = function(value) { return String(value || "").normalize("NFKC").replace(/\s+/g, " ").trim(); };
  var product = text(master.displayProduct == null ? job.product : master.displayProduct) || "品名未設定";
  if (master.labelKeywordSource === "manual") {
    var pattern = new RegExp(PRODUCT_LABEL_KEYWORDS_.join("|").normalize("NFKC"), "g");
    product = product.replace(pattern, "").replace(/\s*[・/]\s*$/g, "").replace(/\s+/g, " ").trim() || "品名未設定";
  }
  var keywords = (master.labelKeywords || []).filter(function(keyword) {
    return product.toLowerCase().indexOf(String(keyword).normalize("NFKC").toLowerCase()) < 0;
  });
  if (keywords.length) product += " " + keywords.join("・");
  var shape = text(job.specShape);
  var title = shape && text(product).indexOf(shape) < 0 ? product + " " + shape : product;
  return JSON.stringify([title, text(job.customer), text(job.specLength), shape, text(job.bladeWidth),
    text(job.serialNo), job.quantity === "" || job.quantity == null ? null : Number(job.quantity), text(job.dueDate)]);
}

function jobsNeedingLabelReprints_(jobs, beforeSettings, afterSettings) {
  var printed = jobs.filter(function(job) { return !job.archived && job.shippingStatus !== "shipped" && job.labelPrintStatus === "printed"; });
  if (!printed.length) return [];
  var before = decorateProductJobs_(printed.map(function(job) { return Object.assign({}, job); }), beforeSettings);
  var after = decorateProductJobs_(printed.map(function(job) { return Object.assign({}, job); }), afterSettings);
  return after.filter(function(job, index) { return productLabelSignature_(job) !== productLabelSignature_(before[index]); });
}

/** Validate the shared product correction before either the order or setting is written. */
function prepareProductLabelRule_(input, job, existing) {
  var requested = input.productLabelRule;
  var keywords = extractProductLabelKeywords_(job.product);
  var settings, rules;
  if (requested === undefined) {
    if (!keywords.length || existing && normalizeIdentityText_(job.product) === normalizeIdentityText_(existing.product)) return null;
    settings = readSettings_() || {};
    rules = parseProductLabelRules_(settings.productLabelRules);
  } else {
    if (!requested || typeof requested !== "object" || Array.isArray(requested) || ["auto", "manual"].indexOf(requested.mode) < 0) throw new Error("材料表示の指定が不正です。");
    keywords = requested.mode === "manual" ? normalizeProductLabelKeywords_(requested.keywords) : [];
    settings = readSettings_() || {};
    rules = parseProductLabelRules_(settings.productLabelRules);
  }
  var cleanProduct = typeof cleanTanakaImportedProductName_ === "function" ? cleanTanakaImportedProductName_(job.product, job.customer) : job.product;
  var identityJob = Object.assign({}, job, { product: cleanProduct });
  var master = loadProductMaster_(false), match = matchProductMaster_(identityJob, master), legacyKey = productMasterKey_(identityJob, match, master);
  var key = productLabelRuleKey_(identityJob, match, legacyKey);
  if (!key) throw new Error("材料表示を保存する製品情報がありません。");
  var currentRule = effectiveProductLabelRule_(rules, key, legacyKey);
  var current = currentRule ? normalizeProductLabelKeywords_(currentRule.keywords) : null;
  if (requested === undefined) {
    // Imported names can teach a missing rule, but cannot replace an editor's correction.
    if (current !== null) return null;
  } else {
    var expected = parseProductLabelRules_(requested.expectedRules);
    var expectedRule = effectiveProductLabelRule_(expected, key, legacyKey);
    var expectedKeywords = expectedRule ? normalizeProductLabelKeywords_(expectedRule.keywords) : null;
    if (JSON.stringify(current) !== JSON.stringify(expectedKeywords)) throw new Error("同じ製品の材料表示が別の端末で更新されています。画面を更新して確認してください。");
  }
  var next = requested && requested.mode === "auto" ? null : keywords;
  if (JSON.stringify(current) === JSON.stringify(next)) return { changed: false, value: JSON.stringify(rules), key: key };
  if (next === null && key !== legacyKey && rules[legacyKey]) rules[key] = { automatic: true };
  else if (next === null) delete rules[key];
  else rules[key] = { keywords: next, updatedAt: new Date().toISOString(), productCode: match.productCode || job.productCode || "", product: cleanProduct || "", customer: job.customer || "" };
  return { changed: true, value: JSON.stringify(rules), key: key, beforeSettings: settings };
}

function commitProductLabelRule_(prepared, job, rows) {
  if (!prepared || !prepared.changed) return [];
  var candidates = rows.filter(function(row) { return String(row.id) !== job.id && row.labelPrintStatus === "printed"; });
  var changed = jobsNeedingLabelReprints_(candidates.map(jobFromRow_), prepared.beforeSettings,
    Object.assign({}, prepared.beforeSettings, { productLabelRules: prepared.value }));
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.JOBS);
  var now = new Date().toISOString();
  var updates = changed.map(function(affected) {
    var row = candidates.find(function(record) { return String(record.id) === affected.id; });
    var raw = row._rawValues;
    var fields = { labelPrintStatus: "reprint", labelPrintedAt: "", updatedAt: now, version: affected.version + 1 };
    var values = APP.JOB_HEADERS.map(function(header, index) {
      return Object.prototype.hasOwnProperty.call(fields, header) ? fields[header] : raw[index];
    });
    sheet.getRange(row._rowNumber, 1, 1, APP.JOB_HEADERS.length).setValues(sheetValues_([values]));
    return Object.assign({ id: affected.id }, fields);
  });
  writeProductSetting_("productLabelRules", prepared.value, "一覧・ラベルの材料表示");
  appendLog_("settings.product-label-rule.update", "job", job.id, { key: prepared.key });
  return updates;
}

var EBE_POLISHING_CLASSES_ = Object.freeze(["江部電解", "江部磨きのみ", "江部磨き＋電解"]);
var POLISHING_RATE_DEFAULTS_ = Object.freeze({ "A": 2000, "B": 2500, "B(メニスカス)": 3300, "C": 3000, "D": 3500, "特殊": 4500, "江部": 840, "江部電解": 540, "江部磨きのみ": 2000, "江部磨き＋電解": 2800 });
var POLISHING_RATE_CODES_ = Object.freeze(["A", "B", "B(メニスカス)", "C", "D", "特殊", "江部"].concat(EBE_POLISHING_CLASSES_));

function normalizePolishingClassCode_(code) { return code === "江部磨き" ? "江部磨き＋電解" : code; }

function normalizePolishingRatesSetting_(value) {
  var parsed;
  try { parsed = typeof value === "string" ? JSON.parse(value) : value; } catch (error) { throw new Error("研磨単価の設定JSONが不正です。"); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("研磨単価の設定形式が不正です。");
  var normalized = {};
  Object.keys(parsed).forEach(function(month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("研磨単価の対象月が不正です。");
    var rates = parsed[month];
    if (!rates || typeof rates !== "object" || Array.isArray(rates)) throw new Error("研磨単価の形式が不正です。");
    normalized[month] = normalizeMonthlyPolishingRates_(rates);
  });
  return JSON.stringify(normalized);
}
function normalizePolishingRate_(value) {
  if (value === null || value === undefined || typeof value === "string" && value.trim() === "") return null;
  if (typeof value !== "number" && (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value.trim()))) throw new Error("研磨単価は0〜1000000円、小数2桁以内で入力してください。");
  var number = Number(value), decimal = String(value).trim();
  if (!isFinite(number) || number < 0 || number > 1000000 || !/^\d+(?:\.\d{1,2})?$/.test(decimal)) throw new Error("研磨単価は0〜1000000円、小数2桁以内で入力してください。");
  return number;
}
function normalizePolishingCustomRates_(value) {
  if (value === undefined) return { "江部": null, "嘉代": null };
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some(function(vendor) { return ["江部", "嘉代"].indexOf(vendor) < 0; })) throw new Error("自由設定の研磨単価は江部・嘉代ごとに指定してください。");
  return { "江部": normalizePolishingRate_(value["江部"]), "嘉代": normalizePolishingRate_(value["嘉代"]) };
}
function savePolishingRates(input) {
  var access = requireAdminAccess_();
  if (!input || !/^\d{4}-(0[1-9]|1[0-2])$/.test(String(input.month || ""))) throw new Error("研磨単価の対象月が不正です。");
  if (!Object.prototype.hasOwnProperty.call(input, "rates") || input.rates === null || input.rates === undefined) throw new Error("保存する研磨単価を指定してください。");
  var month = String(input.month), rates = normalizeMonthlyPolishingRates_(input.rates), expected = normalizeMonthlyPolishingRates_(input.expectedRates);
  ensureSystem_();
  return withDocumentLock_(function() {
    access = requireAdminAccess_();
    var settings = readSettings_() || {}, all;
    try { all = settings.polishingRates ? JSON.parse(settings.polishingRates) : {}; } catch (error) { throw new Error("保存済み研磨単価のJSONが不正です。修正してから再試行してください。"); }
    if (!all || typeof all !== "object" || Array.isArray(all)) throw new Error("保存済み研磨単価の形式が不正です。");
    var current = Object.prototype.hasOwnProperty.call(all, month) ? normalizeMonthlyPolishingRates_(all[month]) : null;
    if (polishingSettingFingerprint_(current) !== polishingSettingFingerprint_(expected)) throw new Error("研磨単価が別の端末で更新されています。画面を更新して再試行してください。");
    all[month] = rates;
    writeProductSetting_("polishingRates", JSON.stringify(all), "月別研磨単価");
    appendLog_("settings.polishing-rates.update", "settings", month, { month: month });
    return settingsForAccess_(readSettings_(), access);
  });
}
function normalizeMonthlyPolishingRates_(rates) {
  if (rates === null || rates === undefined) return null;
  if (!rates || typeof rates !== "object" || Array.isArray(rates)) throw new Error("研磨単価の形式が不正です。");
  var result = {};
  POLISHING_RATE_CODES_.forEach(function(code) {
    if (Object.prototype.hasOwnProperty.call(rates, code)) result[code] = normalizePolishingRate_(rates[code]);
  });
  if (!Object.prototype.hasOwnProperty.call(rates, "江部磨き＋電解") && Object.prototype.hasOwnProperty.call(rates, "江部磨き")) result["江部磨き＋電解"] = normalizePolishingRate_(rates["江部磨き"]);
  return result;
}
function effectiveMonthlyPolishingRates_(rates) {
  var result = Object.assign({}, POLISHING_RATE_DEFAULTS_), overrides = normalizeMonthlyPolishingRates_(rates) || {};
  Object.keys(overrides).forEach(function(code) { result[code] = overrides[code]; });
  return result;
}
function polishingSettingFingerprint_(value) {
  if (value === null || value === undefined) return "null";
  if (Array.isArray(value)) return "[" + value.map(polishingSettingFingerprint_).join(",") + "]";
  if (typeof value === "object") return "{" + Object.keys(value).sort().filter(function(key) { return value[key] !== undefined; }).map(function(key) { return JSON.stringify(key) + ":" + polishingSettingFingerprint_(value[key]); }).join(",") + "}";
  return JSON.stringify(value);
}
function writeProductSetting_(key, value, description) {
  var sheet = getSpreadsheet_().getSheetByName(APP.SHEETS.SETTINGS);
  if (!sheet) throw new Error("設定シートを特定できません。");
  var lastRow = Number(sheet.getLastRow() || 0), found = [];
  if (lastRow >= 2) {
    var rows = sheet.getRange(2, 1, lastRow - 1, 3).getDisplayValues();
    rows.forEach(function(row, index) { if (String(row[0]) === key) found.push(index + 2); });
  }
  if (found.length > 1) throw new Error("設定シートで " + key + " が重複しています。");
  if (found.length) sheet.getRange(found[0], 2).setValue(sheetCellValue_(value));
  else sheet.appendRow(sheetValues_([[key, value, description || ""]])[0]);
}

function savePolishingProductRule(input) {
  var access = requireEditorAccess_();
  if (!input || typeof input !== "object" || !input.id || !Number.isInteger(input.version)) throw new Error("案件情報が不正です。");
  if (!Object.prototype.hasOwnProperty.call(input, "classCode")) throw new Error("保存する研磨区分を指定してください。");
  var classCode = normalizePolishingClassCode_(input.classCode);
  if (["", "A", "B", "B(メニスカス)", "C", "D", "特殊", "未分類", "自由設定"].concat(EBE_POLISHING_CLASSES_).indexOf(classCode) < 0) throw new Error("研磨区分が不正です。");
  if (Object.prototype.hasOwnProperty.call(input, "expectedRule") && input.expectedRule !== null && (typeof input.expectedRule !== "object" || Array.isArray(input.expectedRule))) throw new Error("保存前の研磨設定が不正です。");
  var hasCustomRates = Object.prototype.hasOwnProperty.call(input, "customRates");
  if (hasCustomRates && input.customRates === undefined) throw new Error("自由設定の研磨単価は江部・嘉代ごとに指定してください。");
  var customRates = hasCustomRates ? normalizePolishingCustomRates_(input.customRates) : null;
  ensureSystem_();
  return withDocumentLock_(function() {
    access = requireEditorAccess_();
    var jobs = readJobs_(), job = jobs.find(function(item) { return String(item.id) === String(input.id); });
    if (!job) throw new Error("案件が見つかりません。画面を更新してください。");
    if (Number(job.version || 0) !== input.version) throw new Error("案件が別の端末で更新されています。画面を更新して再試行してください。");
    var cleanProduct = typeof cleanTanakaImportedProductName_ === "function" ? cleanTanakaImportedProductName_(job.product, job.customer) : job.product;
    var identityJob = Object.assign({}, job, { product: cleanProduct });
    var settings = readSettings_() || {}, rules = parsePolishingProductRules_(settings.polishingProductRules), master = loadProductMaster_(false), match = matchProductMaster_(identityJob, master), key = productMasterKey_(identityJob, match, master);
    if (!key) throw new Error("手動研磨区分を保存する識別情報がありません。");
    var existing = rules[key] || null, existingClass = existing && existing.classCode || "";
    if (Object.prototype.hasOwnProperty.call(input, "expectedRule")) {
      if (polishingSettingFingerprint_(existing) !== polishingSettingFingerprint_(input.expectedRule)) throw new Error("同じ製品の研磨設定が別の端末で更新されています。画面を更新して再試行してください。");
    } else if (String(input.expectedClassCode || "") !== existingClass) throw new Error("手動研磨区分が別の端末で更新されています。画面を更新して再試行してください。");
    var next = Object.assign({}, existing || {});
    delete next.wheelLever;
    delete next.meniscus;
    if (hasCustomRates) next.customRates = customRates;
    else if (input.classCode === "自由設定") next.customRates = normalizePolishingCustomRates_(next.customRates);
    if (input.classCode === "") delete next.classCode;
    else next.classCode = classCode;
    if (!Object.prototype.hasOwnProperty.call(next, "classCode")) delete rules[key];
    else rules[key] = Object.assign(next, { updatedAt: new Date().toISOString(), productCode: match.productCode || job.productCode || "", product: cleanProduct || "", customer: job.customer || "" });
    writeProductSetting_("polishingProductRules", JSON.stringify(rules), "研磨区分の手動設定");
    appendLog_("settings.polishing-product-rule.update", "job", job.id, { classCode: input.classCode, key: key });
    settings = readSettings_();
    var mirrorWarning = typeof syncPolishingMirrorBestEffort_ === "function" ? syncPolishingMirrorBestEffort_(jobs, settings) : "";
    return { jobs: decorateProductJobs_(jobs, settings), settings: settingsForAccess_(settings, access), productMasterStatus: getProductMasterStatus_(), mirrorWarning: mirrorWarning };
  });
}

function monthlyPolishingSummary_(jobs, settings, month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month || ""))) throw new Error("集計月が不正です。");
  var allRates = {};
  try { allRates = settings && settings.polishingRates ? JSON.parse(settings.polishingRates) : {}; } catch (error) { throw new Error("研磨単価の設定JSONが不正です。"); }
  if (!allRates || typeof allRates !== "object" || Array.isArray(allRates)) throw new Error("研磨単価の設定形式が不正です。");
  var rates = effectiveMonthlyPolishingRates_(allRates[month]), codes = ["A", "B", "B(メニスカス)", "C", "D", "特殊"];
  var lines = ["江部"].concat(EBE_POLISHING_CLASSES_).map(function(code) { return { vendor: "江部", classCode: code }; })
    .concat(codes.concat(["未分類"]).map(function(code) { return { vendor: "嘉代", classCode: code }; }));
  var byKey = {};
  lines.forEach(function(line) { line.quantity = 0; byKey[line.vendor + ":" + line.classCode] = line; });
  var totalReturned = 0, missingQuantity = 0;
  (jobs || []).forEach(function(job) {
    var events = polishingActiveReturns_(job.polishing);
    events.forEach(function(event) {
      if (!event.at) return;
      var date = new Date(event.at);
      if (!isFinite(date.getTime()) || Utilities.formatDate(date, "Asia/Tokyo", "yyyy-MM") !== month) return;
      var metadata = job.productMaster || {}, code = normalizePolishingClassCode_(metadata.classCode), quantity = Number(event.quantity || 0);
      if (code === "自由設定") {
        var customRates = normalizePolishingCustomRates_(metadata.customRates);
        totalReturned += quantity;
        ["江部", "嘉代"].forEach(function(vendor) {
          var unitPrice = customRates[vendor], key = vendor + ":自由設定:" + (unitPrice === null ? "unknown" : unitPrice);
          if (!byKey[key]) {
            byKey[key] = { vendor: vendor, classCode: "自由設定", unitPrice: unitPrice, quantity: 0, productNames: [] };
            lines.push(byKey[key]);
          }
          byKey[key].quantity += quantity;
          var productName = String(job.product || metadata.product || "");
          if (productName && byKey[key].productNames.indexOf(productName) < 0) byKey[key].productNames.push(productName);
        });
        if (customRates["江部"] === null || customRates["嘉代"] === null) missingQuantity += quantity;
        return;
      }
      var exceptional = EBE_POLISHING_CLASSES_.indexOf(code) >= 0, ebeCode = exceptional ? code : "江部", kCode = codes.indexOf(code) >= 0 ? code : "未分類";
      totalReturned += quantity;
      byKey["江部:" + ebeCode].quantity += quantity;
      if (!exceptional) {
        var kLine = byKey["嘉代:" + kCode];
        kLine.quantity += quantity;
      }
      if (rates[ebeCode] === null || !exceptional && (kCode === "未分類" || rates[kCode] === null)) missingQuantity += quantity;
    });
  });
  var knownAmount = 0;
  lines.forEach(function(line) {
    if (line.classCode !== "自由設定") line.unitPrice = line.classCode === "未分類" ? null : rates[line.classCode];
    line.baseAmount = line.unitPrice === null && line.quantity ? null : Math.round(line.quantity * (line.unitPrice || 0) * 100) / 100;
    line.missingQuantity = line.baseAmount === null ? line.quantity : 0;
    line.knownAmount = line.baseAmount || 0;
    line.amount = line.missingQuantity ? null : line.knownAmount;
    knownAmount += line.knownAmount;
  });
  var vendorTotals = ["江部", "嘉代"].map(function(vendor) {
    var matching = lines.filter(function(line) { return line.vendor === vendor; });
    var quantity = 0, missing = 0, known = 0;
    matching.forEach(function(line) { quantity += line.quantity; missing += line.missingQuantity; known += line.knownAmount; });
    known = Math.round(known * 100) / 100;
    return { vendor: vendor, quantity: quantity, missingQuantity: missing, knownAmount: known, totalAmount: missing ? null : known };
  });
  return { month: month, classes: lines, vendorTotals: vendorTotals, totalQuantity: totalReturned, missingQuantity: missingQuantity, knownAmount: Math.round(knownAmount * 100) / 100, totalAmount: missingQuantity ? null : Math.round(knownAmount * 100) / 100 };
}
