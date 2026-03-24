//追加加工入荷　店舗在庫
function clasicLzTriggerArrivalHmkOndemandD2cShop() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;
  
  strBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"
  strMessageBody = ""
  LimitCount = 1000
  LstURL = []

  // 対象の [注文書] の内部ID

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const sheetName = sheet.getName();
  Logger.log(`その範囲のシート名は: ${sheetName}`);

  // ここで実際に名前付き範囲を取得
  const namedRange = ss.getRangeByName(`内部ID_${sheetName}`);
  if (!namedRange) {
    throw new Error(`名前付き範囲『内部ID_${sheetName}』が見つかりません`);
  }

  let TargetNSorder = namedRange.getValue();
  Logger.log("取得した内部ID: " + TargetNSorder);


  // 荷主IDのプレフィックス
  let strSlipPrefix = "bat_addplan_"

  // 入荷予定アイテム明細
  LstSOItemLine = []

  //ロジザード　備考
  strRemarks = "加工品出荷依頼"
  
  // 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24*60*60*1000);
  const strToday = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strYesterday = Utilities.formatDate(yesterday, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strNow = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const strTN = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyMMddHHmm');


//入荷予定json
  const ObjArrivalBase = {
      "OWNER_ID": "1",
      "AREA_ID": "1",
      "OTHER_SLIP_NUM": "移動番号",
      "DUTIES_TYP_ID": "12",
      "ARV_PLNDATE": "入荷予定日",
      // "CUST_ID": "0",
      "CUST_ID": "1",
      "BRANCH_ID": "0",
      // "BRANCH_ID": "1",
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
  // 入荷予定(明細)json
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
  }

// NetSuite から [注文書] のアイテムライン明細(在庫)を取得するクエリ
const strGetSOItemLineSQL = `
  SELECT 
      Transaction.TranId AS tname ,
    CONCAT(BUILTIN.DF(InventoryNumber.Item),InventoryNumber.InventoryNumber) AS skulot ,
    BUILTIN.DF(InventoryNumber.Item) AS sku, 
    TransactionLine.rate AS price ,
    TransactionLine.location AS locid ,
    BUILTIN.DF(TransactionLine.location) AS locname ,
    InventoryNumber.InventoryNumber ,
    InventoryAssignment.Quantity ,
    TransactionLine.custcol_fb_name_color1 ,
    TransactionLine.custcol_fb_name_color2 ,
    TransactionLine.custcol_fb_name_color3 ,
    TransactionLine.custcol_fb_name_font1 ,
    TransactionLine.custcol_fb_name_font2 ,
    TransactionLine.custcol_fb_name_font3 ,
    TransactionLine.custcol_fb_name_logo1 ,
    TransactionLine.custcol_fb_name_logo2 ,
    TransactionLine.custcol_fb_name_logo3 ,
    TransactionLine.custcol_fb_name_text1_1 ,
    TransactionLine.custcol_fb_name_text1_2 ,
    TransactionLine.custcol_fb_name_text1_3 ,
    TransactionLine.custcol_fb_name_text2_1 ,
    TransactionLine.custcol_fb_name_text2_2 ,
    TransactionLine.custcol_fb_name_text2_3 ,
    TransactionLine.custcol_fb_name_text3_1 ,
    TransactionLine.custcol_fb_name_text3_2 ,
    TransactionLine.custcol_fb_name_text3_3 ,
    TransactionLine.custcol_fb_length_up ,
    TransactionLine.custcol_fb_gift_wrapping AS wrap,
    TransactionLine.id AS transaction_line_id

  FROM InventoryAssignment 
  INNER JOIN TransactionLine ON InventoryAssignment.Transaction = TransactionLine.transaction AND inventoryAssignment.Transactionline = TransactionLine.Id 
  INNER JOIN InventoryNumber ON InventoryAssignment.InventoryNumber = InventoryNumber.Id 
  INNER JOIN Transaction ON Transactionline.Transaction = Transaction.id 
  WHERE Transaction.Id = `

  function ExecuteArrivalOrder(soid){
      
      // 処理対象の [注文書] のアイテムライン明細(在庫)を取得
      let RetVal = ExecuteSuiteQL(strGetSOItemLineSQL + String(soid), 0);
      Logger.log("RetVal: " + RetVal);
      let text = RetVal.getContentText(); // ←ここで正しく取得
      Logger.log("RetVal.getContentText(): " + text);
      let data = JSON.parse(text);
      Logger.log(data);
      let ObjectCount = parseInt(data['totalResults']);

      // i1
      for (let i1 = 0; i1 < Math.ceil(ObjectCount / LimitCount); i1++) {
        const url = strBaseURL + "?limit=" + LimitCount + "&offset=" + (i1 * LimitCount);
        Logger.log(url);
        LstURL.push(url);
      }
      // i2
      for (let i2 = 0; i2 < LstURL.length; i2++) {
        const url = LstURL[i2];
        Logger.log(url);
        const RetVal = ExecuteSuiteQL(strGetSOItemLineSQL + soid, url); 
        const data = JSON.parse(RetVal.getContentText());

        Logger.log(JSON.stringify(data, null, 2)); 
      }
      // x
      let LstSOItemLine = [];

      for (const x of data.items) {
        const InsArrivalDetails = JSON.parse(JSON.stringify(ObjArrivalDetails)); 
        Logger.log(x.skulot);

        InsArrivalDetails["ITEM_ID"] = x.skulot;
        InsArrivalDetails["ARV_PLN_QTY"] = Math.abs(parseInt(x.quantity)).toString();

        LstSOItemLine.push(InsArrivalDetails);
      }

      const InsArrival = JSON.parse(JSON.stringify(ObjArrivalBase)); 
      InsArrival["OTHER_SLIP_NUM"] = strSlipPrefix + data.items[0].tname;
      InsArrival["ARV_PLNDATE"] = strToday;
      InsArrival["DATA"]["INPUTS"] = LstSOItemLine;

      // 最終的な入荷予定JSONを返す
      return {InsArrival, data};    
      
  }
        
  const result = ExecuteArrivalOrder(TargetNSorder); 
  const data = result.data;
  const SendData = result.InsArrival;
  Logger.log(JSON.stringify(SendData, null, 2)); 


try {
  const RetCke = loginLogizard();
  const response = SendArrivalOrder_Bulk(SendData, RetCke);

  // 正しい成功判定に修正
  if (!response || String(response.ERROR_CODE) !== "0") {
    throw new Error("Logizardへの送信に失敗しました。サーバーからの応答: " + JSON.stringify(response));
  }

} catch (e) {
  Logger.log("Logizard送信エラー: " + e.message);
  SpreadsheetApp.getUi().alert("エラー: Logizardへの送信に失敗しました。\n" + e.message);
  throw new Error("処理を中断しました: " + e.message);
}


  //荷主入荷NOの書き込み
  const activeSheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const activeSheetName = activeSheet.getName();
  Logger.log(`その範囲のシート名は: ${activeSheetName}`);
  const namedRangeName = `荷主入荷NO_${activeSheetName}`;
  const targetRange = ss.getRangeByName(namedRangeName);
  Logger.log(JSON.stringify(data, null, 2));
  if (!targetRange) throw new Error(`名前付き範囲『${namedRangeName}』が見つかりません`);
  const value = strSlipPrefix + data.items[0].tname;;
  Logger.log(value);
  targetRange.setValue(value);
 

}
