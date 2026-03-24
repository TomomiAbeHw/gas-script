//クレジットカードキャンセル
function clasicFractaCancelGmopgTradeNew() {
  
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;
  
  //期間の配列
  const LstDate = []
  //入荷確定明細
  const LstCommitShip = []

  //Slackチャンネル
  // strChannel = """//bat-admin"""
  const strChannel = "#bat-admin";


  let strGmoAccessId = ""
  let strGmoAccessPass = ""

  // 対象の [注文書] の内部ID
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const sheetName = sheet.getName();
  Logger.log(`その範囲のシート名は: ${sheetName}`);

  // ここで実際に名前付き範囲を取得
  const namedRange = ss.getRangeByName(`注文書番号_${sheetName}`);
  if (!namedRange) {
    throw new Error(`名前付き範囲『注文書番号_${sheetName}』が見つかりません`);
  }

  let strGmoOrderId = namedRange.getValue();
  Logger.log("取得した注文番号_: " + strGmoOrderId);

  // 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24*60*60*1000);
  const timezone = Session.getScriptTimeZone();
  const strToday = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strYesterday = Utilities.formatDate(yesterday, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strNow = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const strNP = Utilities.formatDate(today, timezone, 'yyyyMMddHHmm');
  const strTN = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyMMddHHmm');
  

  //該当のオーダーIDにまつわるアクセスID,アクセスPASSを取得する
  RetGetOrder = GetOrderDetail(strGmoOrderId)
  Logger.log(RetGetOrder)

  if (RetGetOrder !== -1) {
    strGmoAccessId = RetGetOrder["accessID"];
    strGmoAccessPass = RetGetOrder["accessPass"];
    Logger.log(strGmoAccessId);
    Logger.log(strGmoAccessPass);
  

    //  GMOキャンセル実行
    const RetOrderCancel = CancelTrade(strGmoAccessId, strGmoAccessPass);
    Logger.log("キャンセル結果: " + RetOrderCancel);

    // Slack通知
    let RetSend = "";

    if (RetOrderCancel === 0) {
      RetSend = send_message(strChannel, "`個別注文キャンセル(返金)" + strToday + "`\n下記のGMOPGカード決済キャンセル処理が正常に完了しました。\n" + strGmoOrderId);
      Logger.log(RetSend);
      
    } else {
      RetSend = send_message(strChannel, "`個別注文キャンセル(返金)" + strToday + "`\n下記のGMOPGカード決済キャンセル処理に失敗しました。\n" + strGmoOrderId);
      Logger.log(RetSend);
  
    }
  } else {
    const RetSend = send_message(strChannel, "`個別注文キャンセル(返金)" + strToday + "`\n下記のGMOPGカード決済情報の取得に失敗しました。\n" + strGmoOrderId);
    Logger.log(RetSend);

  }

  
}
