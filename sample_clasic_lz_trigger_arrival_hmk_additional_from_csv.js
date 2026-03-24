//サンプル倉庫返品入荷データの作成
function sampleClasicLzTriggerArrivalHmkAdditionalFromCsv() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;
  
  // CSV
  const strInputFilePath = "input_sample_cs2";
  // 荷主IDのプレフィックス
  const strSlipPrefix = "bat_addplan_noreply_";

  // CSV読み込み結果
  let LstArrivalOrderDetail = []

  // 入荷予定アイテム明細
  const LstInsOrderLine = []
  
  //備考　シートに入荷管理番号があれば備考を変更する
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const remarksSheet = ss.getActiveSheet();
  const sheetName = remarksSheet.getName();
  let strRemarks = "";


  Logger.log("備考内容: " + strRemarks);

  // 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24*60*60*1000);
  const strToday = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strYesterday = Utilities.formatDate(yesterday, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strNow = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const strTN = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyMMddHHmm');

  const ObjArrivalBase = {
    "OWNER_ID": "1",
    //  倉庫名:サンプル品倉庫
    "AREA_ID": "2",
    "OTHER_SLIP_NUM": "移動番号",
    // #無連携入荷
    "DUTIES_TYP_ID": "12",
    "ARV_PLNDATE": "入荷予定日",
    // #"CUST_ID": "0",
    "CUST_ID": "1",
    "BRANCH_ID": "0",
    // #"BRANCH_ID": "1",
    "REMARKS": strRemarks ,
    "ARV_HEAD_RSV_COL001": "",
    "ARV_HEAD_RSV_COL002": "",
    "ARV_HEAD_RSV_COL003": "",
    "ARV_HEAD_RSV_COL004": "",
    "ARV_HEAD_RSV_COL005": "",
    "ARV_HEAD_RSV_COL006": "",
    "ARV_HEAD_RSV_COL007": "",
    "ARV_HEAD_RSV_COL008": "",
    "ARV_HEAD_RSV_COL009": "",
    "ARV_HEAD_RSV_COL010": "",
    "REG_TYP": "1",
    "STS_TYP": "01",
    "DATA": {
        "INPUTS": []
    }
}

  const ObjArrivalDetails = {
     "ITEM_ID": "",
    "STOCK_KEY1": "***",
    "STOCK_KEY2": "***",
    "STOCK_KEY3": "***",
    "STOCK_KEY4": "***",
    "GOOD_TYP_ID": "1",
    "BLOCK_SHORT_NAME": "",
    "LOC": "",
    "LOT": "",
    "EFFECTIVE_TERM": "",
    "ARV_DATE": "",
    "ARV_PLN_QTY": "1",
    "ARV_CHK_QTY": "",
    "BUYER_PRICE": "0",
    "BAD_STATE_ID": "",
    "BAD_REASON_ID": "",
    "ARV_DTL_RSV_COL001": "",
    "ARV_DTL_RSV_COL002": "",
    "ARV_DTL_RSV_COL003": "",
    "ARV_DTL_RSV_COL004": "",
    "ARV_DTL_RSV_COL005": "",
    "ARV_DTL_RSV_COL006": "",
    "ARV_DTL_RSV_COL007": "",
    "ARV_DTL_RSV_COL008": "",
    "ARV_DTL_RSV_COL009": "",
    "ARV_DTL_RSV_COL010": ""
  };

  // CSVファイルインポート
  const sheet = ss.getSheetByName(strInputFilePath);

  if (!sheet) {
    throw new Error("シートが見つかりません: " + strInputFilePath);
  }

  const data = sheet.getDataRange().getValues();
  const csvString = data.map(row => row.map(field => {
    const str = String(field);
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  }).join(',')).join('\n');

  
  const rows = Utilities.parseCsv(csvString);
  LstArrivalOrderDetail = rows;
  Logger.log("CSV読み込み結果:");
  Logger.log(JSON.stringify(rows, null, 2));


  for (let i = 0; i < LstArrivalOrderDetail.length; i++) {
    const x = LstArrivalOrderDetail[i];
    const InsArrivalDetails = JSON.parse(JSON.stringify(ObjArrivalDetails));
    InsArrivalDetails["ITEM_ID"] = x[1];
    InsArrivalDetails["ARV_PLN_QTY"] = x[2];
    LstInsOrderLine.push(InsArrivalDetails);
  }

  const InsArrival = JSON.parse(JSON.stringify(ObjArrivalBase));
  InsArrival["OTHER_SLIP_NUM"] = strSlipPrefix + strNow;
  InsArrival["ARV_PLNDATE"] = strToday;
  InsArrival["DATA"]["INPUTS"] = LstInsOrderLine;

  // JSONデータをログ出力
  Logger.log(JSON.stringify(InsArrival, null, 2));

  // Logizardへ送信
  const token = loginLogizard();
  Logger.log("取得したトークン:");
  Logger.log(token);
  const response = SendArrivalOrder_Bulk(InsArrival, token); 
  Logger.log("送信結果: " + response);

//   const response = {
//   "ERROR_CODE": "0",
//   "MESSAGE": "テスト送信成功（ダミーデータ）"
// };

  const ui = SpreadsheetApp.getUi();

  // エラーチェック
  if (response["ERROR_CODE"] !== "0") {
  const msg = `❌ Logizard登録エラー\nERROR_CODE: ${response["ERROR_CODE"]}\nMESSAGE: ${response["MESSAGE"] || '（詳細なし）'}`;
  ui.alert(msg);
  Logger.log("❌ " + msg);
  return;
} else {
  // 入力明細から ITEM_ID 一覧を作成
  const itemIds = InsArrival.DATA.INPUTS.map(item => item.ITEM_ID).join("\n");

  const msg = `✅ 登録成功\nERROR_CODE: 0\n登録番号: ${InsArrival["OTHER_SLIP_NUM"]}\n\n送信ITEM_ID一覧:\n${itemIds}`;
  Logger.log(msg);
  ui.alert(msg);  // ユーザーに通知
}


  // 値を書き込む
  const activeSheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const activeSheetName = activeSheet.getName();
  Logger.log(`その範囲のシート名は: ${activeSheetName}`);
  const namedRangeName = `荷主入荷NO_${activeSheetName}`;
  const targetRange = ss.getRangeByName(namedRangeName);
  Logger.log(JSON.stringify(data, null, 2));
  if (!targetRange) throw new Error(`名前付き範囲『${namedRangeName}』が見つかりません`);
  const value = InsArrival["OTHER_SLIP_NUM"];
  Logger.log(value);
  targetRange.setValue(value);



}
