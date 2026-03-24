//仕入先返品
function clasicLzTriggerVendauthHmkOndemand() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;

  // --- 固定設定 ---
  strBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"
  // strChannel = """#notify_ns_vendauth"""
  // strMessageBody = ""
  // strLogFilePath = "./logs/"
  // strOutputBaseFileName = 'vendauth_list_hmk_'
  

  LimitCount = 1000
  LstURL = []

  //バッチDB のスキーマ名
  strTargetDB = "clasic_bat"

  // 対象の [仕入先返品] 番号の一覧 内部ID
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const sheetName = sheet.getName();
  Logger.log(`その範囲のシート名は: ${sheetName}`);

  // ここで実際に名前付き範囲を取得
  const namedRange = ss.getRangeByName(`内部ID_${sheetName}`);
  let LstNSVendAuth = namedRange.getValues().flat(); 
   Logger.log("取得した内部ID1: " + LstNSVendAuth);
  // ② 文字列化・トリム・空要素除去
  LstNSVendAuth = LstNSVendAuth
    .map(String)          // 文字列化
    .map(s => s.trim())   // 余計な空白除去
    .filter(s => s);   
  Logger.log("取得した内部ID2: " + LstNSVendAuth);


  //非別途対応注文であるか
  AdditionalFlg = false

  strSlipPrefix = "bat_addodr_"

  let strTargetVendAuth = ''
  let LstVendAuth= []
  let LstNSVendAuthSum = []


  //出荷 API を叩くための POST データを格納する配列
  let LstShippingOrder = []

  //出荷予定登録の結果を格納する配列
  let LstRetShippingOrder = []
  //出荷予定登録結果 Slack 通知用文字列
  let strLstRetShippingOrder = ""

  //ポインタ関連
  let ShipPointer = 0
  let SumPointer = 0

  // 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24*60*60*1000);
  const strToday = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strYesterday = Utilities.formatDate(yesterday, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strNow = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const strTN = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyMMddHHmm');

  //返品先ロケーションを取得　セル
  const ObjShippingAddress = getReturnLocationObject("返品先ロケーション");
  Logger.log(ObjShippingAddress["TRSPNAME"]);
  Logger.log(ObjShippingAddress["COMPANY"]);
  Logger.log(ObjShippingAddress["ZIP"]);
  Logger.log(ObjShippingAddress["ADDR1"]);
  Logger.log(ObjShippingAddress["ADDR2"]);
  Logger.log(ObjShippingAddress["ADDR3"]);
  Logger.log(ObjShippingAddress["PHONE"]);

  
  //出荷予定json
  ObjTransBase = {
      "OWNER_ID":"1",
      "AREA_ID":"1",
      "ORDER_SHIP_SLIP":"移動番号",
      "CUST_ID":"0",
      "SHIP_DATE":"",
      "ORDER_DATE":"",
      "TRSP_SFTW_ID":"1",
      "DELIVERY_DATE":"",
      "DELIVERY_TIME_ZONE_ID":"",
      "RESULT_TYP_ID":"",
      "PAYMENT_ID":"",
      "TRSP_WAY_ID":"",
      "TRSP_NAME":"",
      "TRSP_COUNTRY_CODE":"JPN",
      "TRSP_POSTCODE":"",
      "TRSP_PREFECT":"",
      "TRSP_ADDR1":"",
      "TRSP_ADDR2":"",
      "TRSP_ADDR3":"",
      "TRSP_PHONE_NUM":"",
      "TRSP_FAX_NUM":"",
      "TRSP_E_MAIL":"",
      "TRSP_COPNY_NAME":"",
      "TRSP_POST":"",
      "BOX_QTY":"1",
      "TRSP_PRINT1":"",
      "TRSP_PRINT2":"",
      "TRSP_PRINT3":"",
      "SHIP_STOP_STATUS":"",
      "SITE_ORDER_SLIP":"",
      "PRIORITY_FLG":"",
      "REQUEST_DATE":"",
      "REQUEST_TIME":"",
      "CLIENT_ID":"",
      "POSTAGE":"",
      "HANDED_FEE":"",
      "TAX":"",
      "POINT_USE_PRICE":"",
      "POINT_STATUS":"",
      "ACQ_POINT":"",
      "USE_POINT":"",
      "TOTAL_POINT":"",
      "COUPON_PRICE":"",
      "BUY_PRICE_TOTAL":"0",
      "PAYMENT_WAY":"",
      "CSGR_APP_TYP":"",
      "BUYER_NAME":"",
      "BUYER_COUNTRY_CODE":"",
      "BUYER_POSTAL_CODE":"",
      "BUYER_PREFECT":"",
      "BUYER_ADDR1":"",
      "BUYER_ADDR2":"",
      "BUYER_ADDR3":"",
      "BUYER_COPNY_NAME":"",
      "BUYER_PHONE_NUM":"",
      "BUYER_E_MAIL":"",
      "CLIENT_COMMENT":"",
      "RECEIPT_FLG":"",
      "RECEIPT_NAME":"",
      "GIFT_FLG":"",
      "GIFT_MSG":"",
      "TDL_PAPER":"",
      "DLV_HEAD_COMMENT":"",
      "DLV_FOOT_COMMENT":"",
      "DLV_PRT_HEAD1":"",
      "DLV_PRT_HEAD2":"",
      "AREA_REMARKS":"",
      "PICK_PRT_HEAD1":"",
      "PICK_PRT_HEAD2":"",
      "HEAD_RSV_COL001":"",
      "HEAD_RSV_COL002":"",
      "HEAD_RSV_COL003":"",
      "HEAD_RSV_COL004":"",
      "HEAD_RSV_COL005":"",
      "HEAD_RSV_COL006":"",
      "HEAD_RSV_COL007":"",
      "HEAD_RSV_COL008":"",
      "HEAD_RSV_COL009":"",
      "HEAD_RSV_COL010":"",
      "ACTION":"1",
      "DATA": {
          "INPUTS": []
      }
  }

  // 出荷予定(明細)json
  ObjTransDetails = {
    "ITEM_ID": "" ,
    "PRT_ITEM_ID":"",
    "PRT_ITEM_NAME":"",
    "STOCK_KEY1":"",
    "PRT_STOCK_KEY1":"",
    "PRT_STOCK_KEY1_NAME":"",
    "STOCK_KEY2":"",
    "PRT_STOCK_KEY2":"",
    "PRT_STOCK_KEY2_NAME":"",
    "STOCK_KEY3":"",
    "PRT_STOCK_KEY3":"",
    "PRT_STOCK_KEY3_NAME":"",
    "STOCK_KEY4":"",
    "PRT_STOCK_KEY4":"",
    "PRT_STOCK_KEY4_NAME":"",
    "PRT_ITEM_ID2":"",
    "GOOD_TYP_ID":"",
    "LOT":"",
    "ORDER_QTY": "" ,
    "PRT_ORDER_QTY":"",
    "PRICE": "" ,
    "DLV_LINE_REMARKS":"",
    "DLV_PRT_DTL1":"",
    "DLV_PRT_DTL2":"",
    "AREA_LINE_REMARKS":"",
    "PICK_PRT_DTL1":"",
    "PICK_PRT_DTL2":"",
    "ASSIGN_GROUP1":"",
    "ASSIGN_GROUP2":"",
    "ASSIGN_GROUP3":"",
    "PACK_PRICE1":"",
    "PACK_PRICE2":"",
    "PACKING1":"",
    "PACKING2":"",
    "SITE_SALE_CHG":"",
    "ROW_DOWN_PRICE":"",
    "ROW_DOWN_DISP":"",
    "DTL_RSV_COL001":"",
    "DTL_RSV_COL002":"",
    "DTL_RSV_COL003":"",
    "DTL_RSV_COL004":"",
    "DTL_RSV_COL005":"",
    "DTL_RSV_COL006":"",
    "DTL_RSV_COL007":"",
    "DTL_RSV_COL008":"",
    "DTL_RSV_COL009":"",
    "DTL_RSV_COL010":""
}

  //NetSuite から HMK 発の [仕入先返品] 書の明細を取得するクエリ
    strSQLBase = `
    SELECT
        Transaction.id AS tid,
        Transaction.Tranid AS docid ,
        Transaction.Trandate AS tdate ,
        InventoryNumber.Id AS invid ,
      TransactionLine.location AS locid ,
      BUILTIN.DF(TransactionLine.location) AS location,
      Item.fullname AS sku ,
      InventoryNumber.InventoryNumber AS lot ,
      Item.displayname ,
      Item.costestimate ,
      InventoryAssignment.quantity
    FROM InventoryAssignment
    INNER JOIN TransactionLine ON InventoryAssignment.Transaction = TransactionLine.Transaction AND InventoryAssignment.Transactionline = TransactionLine.Id
    INNER JOIN Transaction ON TransactionLine.Transaction = Transaction.Id
    INNER JOIN InventoryNumber ON InventoryAssignment.InventoryNumber = InventoryNumber.Id
    INNER JOIN Item ON InventoryNumber.Item = Item.Id
    WHERE Transaction.Id IN (
    `

    //TransactionLine.location = 105 AND

    
  //バッチの実行結果を反映するクエリ
  strBaseInsSQL = "INSERT INTO invtrnfr_histories(create_time,update_time,del_flg,invtrnfr_id,invtrnfr_tranid,invtrnfr_trandate) VALUES(NOW(),NOW(),0,"

  // 対象の [仕入先返品] 書の文字列を連結（HMK発）
  strTargetVendAuth = String(LstNSVendAuth);
  Logger.log(strTargetVendAuth);


  // 処理対象の [仕入先返品] 書の明細を取得するクエリを生成
  const strSQL = strSQLBase + strTargetVendAuth + ")";
  Logger.log(strSQL);


  //処理対象の [仕入先返品] 書の明細を取得
  let RetVal = ExecuteSuiteQL(strSQL,0)
  let text = RetVal.getContentText(); 
  let data = JSON.parse(text);
  Logger.log("data : " + JSON.stringify(data, null, 2));
  let ObjectCount = parseInt(data['totalResults']);
  Logger.log("ObjectCount: " + ObjectCount);

  // スプリットした URL の一覧を取得
  // ｋ
  // URL 一覧を作成
for (let i1 = 0; i1 < Math.ceil(ObjectCount / LimitCount); i1++) {
  const url = `${strBaseURL}?limit=${LimitCount}&offset=${i1 * LimitCount}`;
  LstURL.push(url);
}

Logger.log("strSQL : \n" + strSQL);

// ループでページごとに取得
for (const url of LstURL) {
  Logger.log("▼ 呼び出し URL: " + url);

  // ① クエリ実行
  const RetVal = ExecuteSuiteQLWithPagination(strSQL, url);

  // ② ステータス／レスポンスをログ
  Logger.log("HTTP code : " + RetVal.getResponseCode());
  Logger.log("Response   : " + RetVal.getContentText());

  // ③ JSON 解析
  const data = JSON.parse(RetVal.getContentText());

  // ④ items 存在チェック
  if (!data.items || !Array.isArray(data.items)) {
    Logger.log("⚠️ items が配列ではありません → スキップ");
    continue;
  }

  // ⑤ 明細ループ
  for (const i of data.items) {
    const Temp = [];
    Temp.push(i.tid);                                                   // 0
    Temp.push(i.docid);                                                 // 1
    Temp.push(Utilities.formatDate(new Date(i.tdate), Session.getScriptTimeZone(), 'yyyy-MM-dd')); // 2
    Temp.push(i.sku + i.lot);                                           // 3
    Temp.push(i.displayname);                                           // 4
    Temp.push(i.costestimate);                                          // 5
    Temp.push(i.location);                                              // 6
    Temp.push(i.hasOwnProperty('quantity') ? i.quantity : '-');         // 7
    Temp.push(i.locid);                                                 // 8
    LstVendAuth.push(Temp);
  }
}

  // Transaction.Idに注目してソート
  LstVendAuth.sort((a, b) => {
    if (a[0] < b[0]) return 1;
    if (a[0] > b[0]) return -1;
    return 0;
  });

  //結果から重複を排除
  //LstVendAuth= list(map(list, set(map(tuple,LstVendAuth))))

  if (LstVendAuth.length === 0) {
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd-HH');
  const message = "`仕入先返品 HMK 発(オンデマンド)" + today + "`\n処理対象の [仕入先返品] は確認できませんでした。";

  const RetSend = send_message(strChannel, message);
  Logger.log(RetSend);

  return; 
  }
  //Slack 通知用に [仕入先返品] 書の概要一覧を生成
  SumPointer = null;

  for (let fs of LstVendAuth) {
    if (parseInt(fs[0]) !== SumPointer) {
      LstNSVendAuthSum.push(fs);
    }
    SumPointer = parseInt(fs[0]);
  }
// HMK へ出荷予定データを生成して送信(Zero API)
for (let fx of LstVendAuth) {
  // 初期化（参照切り離し）
  const InsShip = JSON.parse(JSON.stringify(ObjTransBase));
  const InsShipDetails = JSON.parse(JSON.stringify(ObjTransDetails));

  // “非別途対応分” の判定
  InsShipDetails['ASSIGN_GROUP3'] = AdditionalFlg ? "" : "非別途対応分";

  if (ShipPointer !== parseInt(fx[0])) {
    // GOOD_TYP_ID の判定
    switch (String(fx[8])) {
      case "105": InsShipDetails['GOOD_TYP_ID'] = 1; break;
      case "402": InsShipDetails['GOOD_TYP_ID'] = 2; break;
      case "510": InsShipDetails['GOOD_TYP_ID'] = 3; break;
      case "535": InsShipDetails['GOOD_TYP_ID'] = 4; break;
      default:    InsShipDetails['GOOD_TYP_ID'] = 4;
    }

    InsShipDetails['ITEM_ID'] = fx[3];
    InsShipDetails['ORDER_QTY'] = String(Math.abs(parseInt(fx[7])));
    InsShipDetails['PRICE'] = fx[5];

    InsShip['ORDER_SHIP_SLIP'] = strSlipPrefix + String(fx[1]);
    InsShip['SHIP_DATE'] = strToday;
    InsShip['ORDER_DATE'] = strToday;

    InsShip['TRSP_NAME'] = ObjShippingAddress['TRSPNAME'];
    InsShip['TRSP_POSTCODE'] = ObjShippingAddress['ZIP'];
    InsShip['TRSP_PREFECT'] = ObjShippingAddress['ADDR1'];
    InsShip['TRSP_ADDR1'] = ObjShippingAddress['ADDR2'];
    InsShip['TRSP_ADDR2'] = ObjShippingAddress['ADDR3'];
    InsShip['TRSP_PHONE_NUM'] = ObjShippingAddress['PHONE'];
    InsShip['TRSP_COPNY_NAME'] = ObjShippingAddress['COMPANY'];

    InsShip['DATA']['INPUTS'].push(InsShipDetails);
    LstShippingOrder.push(InsShip);
    // Logger.log("新規");
  } else {
    const Temp = JSON.parse(JSON.stringify(LstShippingOrder[LstShippingOrder.length - 1]));

    switch (String(fx[8])) {
      case "105": InsShipDetails['GOOD_TYP_ID'] = 1; break;
      case "402": InsShipDetails['GOOD_TYP_ID'] = 2; break;
      case "510": InsShipDetails['GOOD_TYP_ID'] = 3; break;
      case "535": InsShipDetails['GOOD_TYP_ID'] = 4; break;
      default:    InsShipDetails['GOOD_TYP_ID'] = 4;
    }

    InsShipDetails['ITEM_ID'] = fx[3];
    InsShipDetails['ORDER_QTY'] = String(Math.abs(parseInt(fx[7])));
    InsShipDetails['PRICE'] = fx[5];

    Temp['DATA']['INPUTS'].push(InsShipDetails);
    LstShippingOrder[LstShippingOrder.length - 1] = JSON.parse(JSON.stringify(Temp));
    // Logger.log("追加");
  }

  ShipPointer = parseInt(fx[0]);
}

// 出荷予定データをデバッグ用にログ出力
for (const w of LstShippingOrder) {
  Logger.log(JSON.stringify(w, null, 2));
}

strLstRetShippingOrder = "";
LstRetShippingOrder = [];

if (LstShippingOrder.length > 0) {
  const RetCke = LzLogin(); 

  for (const z of LstShippingOrder) {
    const Temp = [];

    const RetVal = SendShipOrder_Bulk(z, RetCke); // 出荷予定送信
    Logger.log(RetVal);

    Temp.push(z['ORDER_SHIP_SLIP']);
    Temp.push(RetVal['ERROR_CODE']);
    LstRetShippingOrder.push(Temp);

    strLstRetShippingOrder += `・${Temp[0]}: ${Temp[1]}\n`;
  }
}

// Slack通知用メッセージ生成
let strMessageBody = "";
for (const rx of LstNSVendAuthSum) {
  // 本来はDBに処理記録を保存する想定
  // const query = `${strBaseInsSQL}${rx[0]},"${rx[1]}","${rx[2]}");`;
  // Logger.log(query);
  strMessageBody += `・${rx[1]} FROM ${rx[6]}\n`;
}

// Slack通知送信
today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd-HH');
const fullMessage = `\`仕入先返品 HMK発(オンデマンド)${today}\`\n下記の [仕入先返品] に関して出荷手配を実行しました。\n${strMessageBody}\n<Logizard Zero API 結果明細>\n${strLstRetShippingOrder}`;
const RetSend = send_message(strChannel, fullMessage);
Logger.log(RetSend);

// 明細CSVを出力（Google Driveにファイル作成）
LstVendAuth.unshift(['トランザクションID','ドキュメント番号','仕入先返品日','SKU+LOT','表示名','標準原価','移動元ロケーション','数量']);

const csvContent = LstVendAuth.map(row => row.join(',')).join('\n');
const filename = `${strOutputBaseFileName}${strNow}.csv`;
DriveApp.createFile(filename, csvContent, MimeType.CSV);

      

}
//返品先ロケーションを取得する　セルから取得する
function getReturnLocationObject(rangeName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const fullName = `${rangeName}_${sheet.getName()}`;
  const namedRange = ss.getRangeByName(fullName);
  if (!namedRange) throw new Error(`名前付き範囲『${fullName}』が見つかりません`);

  const raw = namedRange.getValue().trim();
  const jsonLike = raw.startsWith("{") ? raw : `{${raw}}`;

  try {
    return JSON.parse(jsonLike);
  } catch (e) {
    throw new Error(`『${fullName}』のJSONが不正です: ${e.message}`);
  }
}

