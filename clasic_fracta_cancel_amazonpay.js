//amazon　キャンセル
function clasicFractaCancelAmazonpay() {

    
  //Slackチャンネル　本番環境の時にこれを変える
  // strChannel = """//bat-admin"""
  const strChannel = "#api-test";
  //strChannel = """//api-test"""

  // strTDB = "classico_db"
  strTDB = "fracta_a"

  // 対象の注文書番号の取得
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const sheetName = sheet.getName();
  Logger.log(`その範囲のシート名は: ${sheetName}`);

  // ここで実際に名前付き範囲を取得
  const namedRange = ss.getRangeByName(`注文書の番号_${sheetName}`);
  if (!namedRange) {
    throw new Error(`名前付き範囲『注文書の番号__${sheetName}』が見つかりません`);
  }

  const strAmazonOrderId = namedRange.getValue();
  Logger.log("取得した注文番号_: " + strAmazonOrderId);

  // 日付関連
  const now = new Date();

  const strToday = Utilities.formatDate(now, "Asia/Tokyo", "yyyyMMdd");
  const strTodayX = Utilities.formatDate(now, "Asia/Tokyo", "yyyy-MM-dd");
  const strTodayH = Utilities.formatDate(now, "Asia/Tokyo", "yyyyMMddHH");
  const strTodayHx = Utilities.formatDate(now, "Asia/Tokyo", "yyyy-MM-dd-HH");
  const strTodayHM = Utilities.formatDate(now, "Asia/Tokyo", "yyyyMMddHHmm");
  const strTodayHMx = Utilities.formatDate(now, "Asia/Tokyo", "yyyy-MM-dd-HH-mm");
  const strNow = Utilities.formatDate(now, "Asia/Tokyo", "yyyyMMddHHmmss");

  strSelectSQL = `SELECT payment_total , amazon_capture_id FROM dtb_order WHERE del_flg = 0 AND order_id = `

  // 返金対象の注文を抽出
  const RetSQL = GetTableRow(strTDB,strSelectSQL + strAmazonOrderId + ";");
  // const RetSQL = lib_mysql_aws_stg.GetTableRow(strTDB,strSelectSQL + strAmazonOrderId + ";");
   Logger.log(RetSQL);

Logger.log("ここまで1");
  // // Amazon Pay 返金を実行
  // const RetVal = ExecRefund(String(RetSQL.amazon_capture_id),parseInt(RetSQL.payment_total, 10));

  // Logger.log("ここまで2");

  // // // Slack 通知
  // let RetSend;
  // if (RetVal === 0) {
  //   RetSend = send_message(strChannel,"`個別注文キャンセル(返金)" + strTodayX +"`\n下記のAmazonPay決済キャンセル処理が正常に完了しました。\n" + strAmazonOrderId);
  //   Logger.log(RetSend);
  // } else {
  //   RetSend = send_message(strChannel,"`個別注文キャンセル(返金)" + strTodayX + "`\n下記のAmazonPay決済キャンセル処理に失敗しました。\n" + strAmazonOrderId );
  //   Logger.log(RetSend);
  // }

  
}
