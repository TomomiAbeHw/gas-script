//国内注文キャンセル対応　注文書の削除（NSの削除）
function clasicNsDeleteSalesorderCancel() {

  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;

  // 本番環境
  const strBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"
  const strSalesOrderURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/salesorder/"
  const strItemShipURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/itemFulfillment/"

  // stg環境
  // #strBaseURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"
  // #strSalesOrderURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/record/v1/salesorder/"
  // #strItemShipURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/record/v1/itemFulfillment/"

  // #Slackチャンネル
  const strChannel = "#bat-admin";
  // #strChannel = """#api-test""


  // 対象の注文書番号の取得
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const sheetName = sheet.getName();
  Logger.log(`その範囲のシート名は: ${sheetName}`);

  // ここで実際に名前付き範囲を取得
  const namedRange = ss.getRangeByName(`注文書番号_${sheetName}`);
  if (!namedRange) {
    throw new Error(`名前付き範囲『注文書の番号__${sheetName}』が見つかりません`);
  }

  let strSalesOrderTranId = namedRange.getValue();
  Logger.log("取得した注文番号_: " + strSalesOrderTranId);

  let SalesOrderId = 0
  let ItemShipId = 0

  let target = '_'
  let idx = strSalesOrderTranId.indexOf(target);
  // #フタクタ注文ID
  let strFractaOrderId = strSalesOrderTranId.substring(idx + 1); 

  // #フラクタ顧客ID
  let FractaCustomerId = 0
  // #注文使用ポイント数
  let OrderPoint = 0
  // #現在の顧客保持ポイント数
  let PresentPoint = 0
  // #返還ポイント数
  let ReturnPoint = 0
    
  // #期間の配列
  let LstDate = []
  // #入荷確定明細
  let LstCommitShip = []

  // === 最優先で DB 接続確認（VPN確認） ===
  const strSQL = `SELECT status FROM dtb_order WHERE order_id = ${strFractaOrderId} LIMIT 1;`;
  const db = 'classico_db'; 

  try {
    const row = GetTableRow(db, strSQL);
    if (row) {
      Logger.log(`✅ [DB接続OK] order_id=${strFractaOrderId} の現在ステータス = ${row.status}`);
    } else {
      Logger.log(`ℹ️ [DB接続OK] order_id=${strFractaOrderId} が dtb_order に存在しません`);
    }
  } catch (e) {
    Logger.log(`❌ [DB接続失敗] ${e}`);
    throw e;
  }

  strTDB = "classico_db"
  // strTDB = "fracta_a"
  strSQL1 = "UPDATE dtb_order SET status = 3 , cancel_date = NOW() , update_date = NOW() "
  strSQL2 = "UPDATE dtb_order_detail SET status = 3 "

  strSQL3 = "SELECT customer_id , use_point FROM dtb_order WHERE del_flg = 0 AND order_id = "
  strSQL4 = "SELECT point FROM dtb_customer WHERE customer_id = "
  strSQL5 = "UPDATE dtb_customer SET point = "
  strSQL6 = "INSERT INTO dtb_point_history(order_id,del_flg,type_id,create_date,update_date,customer_id,point) VALUES(0,0,8,NOW(),NOW(),"

  // 日付関連
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const bygoneday = new Date(today);
  bygoneday.setDate(bygoneday.getDate() - 10);

  const pad = n => String(n).padStart(2, '0');

  const strToday = today.getFullYear().toString() + pad(today.getMonth() + 1) + pad(today.getDate());
  const strTodayX = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const strTodayH = strToday + pad(today.getHours());
  const strTodayHx = `${strTodayX}-${pad(today.getHours())}`;
  const strTodayHM = strToday + pad(today.getHours()) + pad(today.getMinutes());
  const strTodayHMx = `${strTodayX}-${pad(today.getHours())}-${pad(today.getMinutes())}`;
  const strYesterday = yesterday.getFullYear().toString() + pad(yesterday.getMonth() + 1) + pad(yesterday.getDate());
  const strNow = strToday + pad(today.getHours()) + pad(today.getMinutes()) + pad(today.getSeconds());


  
  //該当の注文書から生成された配送書IDを解決するクエリ
  strShipSQL = `
  SELECT DISTINCT nextdoc FROM NextTransactionLink 
  INNER JOIN Transaction ON NextTransactionLink.nextdoc = Transaction.Id 
  WHERE Transaction.Type = 'ItemShip' AND NextTransactionLink.previousdoc = (SELECT id FROM Transaction WHERE tranid = `

  //該当の注文書から生成された請求書IDを解決するクエリ
  strInvcSQL = `
  SELECT DISTINCT nextdoc FROM NextTransactionLink 
  INNER JOIN Transaction ON NextTransactionLink.nextdoc = Transaction.Id 
  WHERE Transaction.Type = 'CustInvc' AND NextTransactionLink.previousdoc = (SELECT id FROM Transaction WHERE tranid = `

  //該当の注文書から生成された返品書IDを解決するクエリ
  strReturnSQL = `
  SELECT DISTINCT nextdoc FROM NextTransactionLink 
  INNER JOIN Transaction ON NextTransactionLink.nextdoc = Transaction.Id 
  WHERE Transaction.Type = 'RtnAuth' AND NextTransactionLink.previousdoc = (SELECT id FROM Transaction WHERE tranid = `

  //該当の配送書のステータスを取得するクエリ
  strShipStatusSQL = `
  SELECT id , status FROM Transaction WHERE id = `

  //該当の注文書の内部IDを取得するクエリ
  strSalesOrderIdSQL = `
  SELECT id FROM Transaction WHERE tranid = `

  // 該当の注文書に "ポイント割引"

  // ロジザードにログイン
  RetCke = loginLogizard()

  for (let i = 0; i <= 10; i++) {
    const date = new Date(bygoneday);
    date.setDate(bygoneday.getDate() + i);
    const formatted = Utilities.formatDate(date, "Asia/Tokyo", "yyyyMMdd");
    LstDate.push(formatted);
  }

  // #ロジザードゼロに出荷データが登録されているかどうかをチェックする
  // LstDate.append(strToday)
  Logger.log(LstDate)

  for (let i = 0; i < LstDate.length; i++) {
    const dateStr = LstDate[i];
    Logger.log(dateStr);

    const RetData = GetShiplistAll(1, dateStr, RetCke);
    // Logger.log(JSON.stringify(RetData, null, 2));

    if (RetData === -1) {
      continue;
    }

    if (parseInt(RetData['ERROR_CODE'], 10) === 4) {
      continue;
    }

    try {
      const ships = RetData['DATA']['SHIPS'];
      for (let j = 0; j < ships.length; j++) {
        const x = ships[j];
        const shipSlip = String(x['ORDER_SHIP_SLIP']);

        if (shipSlip.includes(strFractaOrderId)) {
          const Temp = [shipSlip];  // GASでは配列でOK
          LstCommitShip.push(Temp);
        }
      }
    } catch (e) {
      // KeyError相当の処理
    }
  }

  // 重複排除（2次元配列）
  const seen = {};
  LstCommitShip = LstCommitShip.filter(item => {
    const key = item.join(',');
    return seen[key] ? false : (seen[key] = true);
  });

  Logger.log(LstCommitShip);

  // 既存のロジザード出荷伝票があれば処理を中断する
  if (LstCommitShip.length > 0) {
    Logger.log("Exceute Error. : Logizard Shipment Exists.");
    throw new Error("Exceute Error. : Logizard Shipment Exists.");
  } else {
    // pass（何もしない）
  }

  // 該当の注文書から生成された請求書IDを求める strInvcSQL
  let query = strInvcSQL + "'" + strSalesOrderTranId + "')";
  let RetVal = ExecuteSuiteQL(query, 0); 
  let data = JSON.parse(RetVal.getContentText());
  Logger.log(data);

  // 該当の注文書から生成された請求書IDが存在すれば処理を中断する strInvcSQL
  if (data.totalResults > 0) {
  Logger.log("Exceute Error. : Invoice Exists");
  throw new Error("Exceute Error. : Invoice Exists");
  } else {
    // 何もしない
  }

  // 該当の注文書から生成された返品書IDを求める strReturnSQL
  query = strReturnSQL + "'" + strSalesOrderTranId + "')";
  RetVal = ExecuteSuiteQL(query, 0); 
  data = JSON.parse(RetVal.getContentText());
  Logger.log(data);

  // 該当の注文書から生成された返品書IDが存在すれば処理を中断する strReturnSQL
   if (data.totalResults > 0) {
  Logger.log("Exceute Error. : RtnAuth Exists");
  throw new Error("Exceute Error. : RtnAuth Exists");
  } else {
    // 何もしない
  }

  // 該当の注文書から生成された配送書IDを求める strShipSQL
  query = strShipSQL + "'" + strSalesOrderTranId + "')";
  RetVal = ExecuteSuiteQL(query, 0); // 定義済関数の想定
  data = JSON.parse(RetVal.getContentText());
  Logger.log(data);

  if (data.totalResults === 0) {
    // 何もしない
  } else {
    // 該当の注文書から生成された配送書の内部IDを取得
    const ItemShipId = parseInt(data.items[0].nextdoc, 10);

    // 該当の配送書のステータスを取得
    const statusQuery = strShipStatusSQL + ItemShipId;
    const RetValStatus =ExecuteSuiteQL(statusQuery, 0); 
    const statusData = JSON.parse(RetValStatus.getContentText());
    Logger.log(statusData);

    const status = String(statusData.items[0].status);
    if (status === 'C') {
      Logger.log("Execute Error: Already Commit ShipStatus");
      throw new Error("Execute Error: Already Commit ShipStatus");
    } else {
      // 出荷完了でなければ配送書を削除
      const deleteUrl = strItemShipURL + ItemShipId;
      const RetVal =ExecuteDeleteNS(deleteUrl); // ← 定義済み前提

      // 成功レスポンスは Response Code 204 と想定（ステータスで確認）
      if (RetVal.getResponseCode() === 204) {
        Logger.log("配送書削除成功");
      } else {
        Logger.log("配送書削除失敗");
        Logger.log(RetVal);
        throw new Error("配送書削除失敗");
      }
    }
  }

  // 該当の注文書の内部IDを求める strSalesOrderIdSQL
  query = strSalesOrderIdSQL + "'" + strSalesOrderTranId + "'";
  RetVal = ExecuteSuiteQL(query, 0);
  data = JSON.parse(RetVal.getContentText());
  Logger.log(data);

  // 内部IDを取得
  SalesOrderId = parseInt(data.items[0].id, 10);

  // 該当の注文書を削除する strSalesOrderURL
  deleteUrl = strSalesOrderURL + String(SalesOrderId);
  RetVal = ExecuteDeleteNS(deleteUrl);

  // 必要であればログ出力
  Logger.log(RetVal.getResponseCode());
  Logger.log("該当の注文書の内部IDを求める: " + RetVal.getContentText());

  if (RetVal.getResponseCode() === 204) {
    Logger.log("注文書削除成功");
  } else {
    Logger.log("注文書削除失敗");
    Logger.log(RetVal.getContentText());
    throw new Error("注文書削除に失敗しました");
  }

  // フラクタの注文書をキャンセル処理する
  const query1 = strSQL1 + "WHERE order_id = " + String(strFractaOrderId) + ";";
  Logger.log(query1);
  const RetVal1 = ExecuteUpdateQuery(strTDB, query1); // 定義済の関数がある前提

  const query2 = strSQL2 + "WHERE order_id = " + String(strFractaOrderId) + ";";
  Logger.log(query2);
  const RetVal2 = ExecuteUpdateQuery(strTDB, query2); // 同上

  Logger.log(RetVal2);

  // 注文でのポイント利用可否を確認する
  query = strSQL3 + String(strFractaOrderId) + ";";
  Logger.log(query); // デバッグ用に表示するなら
  RetData = GetTableRow(strTDB, query); 
  Logger.log(RetData.use_point);

  // 顧客IDと注文使用ポイントを取得
  FractaCustomerId = parseInt(RetData.customer_id, 10);
  OrderPoint = parseInt(RetData.use_point, 10);

// ポイント利用実績があればポイントを顧客に返還
if (OrderPoint > 0) {
  const queryGetPoint = strSQL4 + String(FractaCustomerId) + ";";
  const RetData = GetTableRow(strTDB, queryGetPoint);
  Logger.log(RetData);
  // #現在の顧客持ちポイントを取得
  const PresentPoint = parseInt(RetData.point, 10);
  Logger.log(PresentPoint);

  //  #返還ポイントを計算
  const ReturnPoint = PresentPoint + OrderPoint;

  const queryUpdateCustomerPoint = strSQL5 + String(ReturnPoint) + " WHERE customer_id = " + String(FractaCustomerId) + ";";
  Logger.log(queryUpdateCustomerPoint);
  const RetVal3 = ExecuteUpdateQuery(strTDB, queryUpdateCustomerPoint);

  const queryInsertPointHistory = strSQL6 + String(FractaCustomerId) + "," + String(ReturnPoint) + ");";
  Logger.log(queryInsertPointHistory);
  const RetVal4 = ExecuteUpdateQuery(strTDB, queryInsertPointHistory);

  // #フラクタの注文キャンセルおよびポイント返還に成功したらメッセージを送信して処理を終了
  if (RetVal1 === 0 && RetVal2 === 0 && RetVal3 === 0 && RetVal4 === 0) {
    const message = "`個別注文キャンセル(ツール)" + strTodayX + "`\n" +
                    "下記の注文のキャンセル処理が正常に完了しました。\n" +
                    strSalesOrderTranId + "\n返還ポイント：" + String(ReturnPoint);
    // #Slack で結果をメッセージ送信
    const RetSend = send_message(strChannel, message);
  } else {
    // 何もしない（pass）
  }
// #フラクタの注文キャンセルに成功したらメッセージを送信して処理を終了
} else {
  if (RetVal1 === 0 && RetVal2 === 0) {
    const message = "`個別注文キャンセル(ツール)" + strTodayX + "`\n" +
                    "下記の注文のキャンセル処理が正常に完了しました。\n" +
                    strSalesOrderTranId + "\n返還ポイント：なし";
    // Slack で結果をメッセージ送信
    const RetSend = send_message(strChannel, message);
  } else {
    // 何もしない（pass）
  }
}


}
