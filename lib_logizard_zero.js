
// 本番環境

// const strLogizardURL = "https://api002.logizard.net/zeroapi026";
// const strAppKey = "911eb2666b65463383ba";
// const strAuthKey = "acd3643f-5a21-47d6-84e8-337746bd2b72";
// //    "AUTH_KEY": "ea06292b-1cdb-4317-8ba5-0fccde8234a0" ,
// const strOwnerID = "1"
// const strAreaID = "1"


// ステージング環境
const strLogizardURL = "https://api001-partner.logizard.net/zeroapi004"
const strAppKey = "11b869285e424b95a5ab"
const strAuthKey = "468346bb-bfd0-4ffd-a7dc-03a400ed3be2"
const strOwnerID = "41"
const strAreaID = "80"

//ログイン
const strLoginURL = "/login/login/keylogin";
//入荷予定登録
const strArrivalOrderURL="/arrival/arrival/addplan";
//出荷予定登録(通販)
const strShipOrderURL = "/ship/mailorder/addorder";
// 出荷予定登録(卸)
const strShipOrderWholesaleURL = "/ship/wholesale/addorder";

const strGetTodayURL = "/common/common/gettoday";
const strGetShipURL = "/ship/mailordersearch/getshiplist";


/**
//ログイン
const strLoginURL  = "https://api002.logizard.net/zeroapi026/login/login/keylogin"
//在庫状況取得
const strGetStockURL = "https://api002.logizard.net/zeroapi026/stock/common/getstock"
//在庫取得
const strGetStocksURL = "https://api002.logizard.net/zeroapi026/stock/common/getlocstock"
//入荷状況取得
const strGetArvURL = "https://api002.logizard.net/zeroapi026/arrival/search/getarvlist"
//入荷明細取得
const strGetArvDetailURL = "https://api002.logizard.net/zeroapi026/arrival/search/getarvdata"
//出荷状況取得
const strGetShipURL = "https://api002.logizard.net/zeroapi026/ship/mailordersearch/getshiplist"
//データエクスポート(商品マスタ)
const strExportURL = "https://api002.logizard.net/zeroapi026/common/export/export"
//入荷予定登録
const strArrivalOrderURL = "https://api002.logizard.net/zeroapi026/arrival/arrival/addplan"
//出荷予定登録(通販)
const strShipOrderURL = "https://api002.logizard.net/zeroapi026/ship/mailorder/addorder"
//出荷予定登録(卸)
const strShipWholeOrderURL = "https://api002.logizard.net/zeroapi026/ship/wholesale/addorder"
//商品マスタ登録
const strAddItemURL = "https://api002.logizard.net/zeroapi026/common/master/additem"

req_headers = {
    'Content-Type' : 'application/json'
}
*/
/**
 * ロジザードログイン
 */
function loginLogizard(){
  Logger.log('StartLoginLogizard: ' + strLoginURL);

  const body = {
    "APP_KEY" : strAppKey,
    "AUTH_KEY": strAuthKey ,
    "OWNER_ID" : strOwnerID,
    "AREA_ID" : strAreaID
  };
  const options = {
    "method" : "POST",
    "headers" : {
    "Content-Type": "application/json"
    },
    "payload" : JSON.stringify(body),
  };
  var cookies;

  const response = UrlFetchApp.fetch(strLogizardURL + strLoginURL, options);
  const responseCode = response.getResponseCode();

  if (responseCode >= 200 && responseCode < 300) {

    const content = response.getContentText();
    const json = JSON.parse(content);
    if( json["ERROR_CODE"] == 0){
      cookies = response.getHeaders()["Set-Cookie"];
    } else {
      throw new Error('ログイン失敗: ' + json["ERROR_CODE"]);
    }
  } else {
    throw new Error('APIリクエスト失敗: ' + responseCode);
  }

  Logger.log('EndLoginLogizard: ' + strLoginURL);

  return cookies;
}
/**
 * 出荷予定登録(通)
 */
function SendShipOrder_Bulk(postData, cookieStr) {
  const url = strArrivalOrderURL;

  const headers = {
    "Content-Type": "application/json",
    "Cookie": cookieStr  
  };

  const options = {
    "method": "POST",
    "headers": headers,
    "payload": JSON.stringify(postData),
    "muteHttpExceptions": true 
  };

  try {
    const response = UrlFetchApp.fetch(strLogizardURL + strShipOrderURL, options);
    // const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();
    const responseBody = response.getContentText();

    Logger.log("ステータスコード: " + responseCode);
    Logger.log("レスポンス: " + responseBody);

    return JSON.parse(responseBody);

  } catch (e) {
    Logger.log("エラーが発生しました: " + e.message);
    return { error: true, message: e.message };
  }
}


/**
 * ロジザードAPIコール
 */
function callLZAPI(strCallAPI, cookies, body){
  Logger.log('StartCallLZAPI: ' + strCallAPI);

  var json;
  const options = {
    "method" : "POST",
    "headers" : {
    "Content-Type": "application/json",
    "Cookie": cookies,
    },
    "payload" : JSON.stringify(body),
  };

  const response = UrlFetchApp.fetch(strLogizardURL + strCallAPI, options);
  const responseCode = response.getResponseCode();

  if (responseCode >= 200 && responseCode < 300) {
    const content = response.getContentText();
    json = JSON.parse(content);
  } else {
    throw new Error('APIリクエスト失敗: ' + responseCode);
  }
  Logger.log('EndCallLZAPI: ' + strCallAPI);

  return json;
}

/**
 * 当日取得
 */
function GetLZToday(){
  var res = Browser.msgBox("処理を実行しますか？", Browser.Buttons.OK_CANCEL);
  if(res != "ok"){
    Browser.msgBox("キャンセルしました。");
    return;
  }

  const cookies = loginLogizard()
  const json = callLZAPI(strGetTodayURL, cookies)
  Logger.log('gettoday: ' + json["DATA"]["DATE"][0]["TODAY"]);
  const sheet = SpreadsheetApp.getActiveSheet();
  sheet.getRange('当日取得').setValue(json["DATA"]["DATE"][0]["TODAY"])

  Browser.msgBox("処理が完了しました。");
}



/**
 * 出荷状況取得(通販)
 */
function GetTrackingShipment() {

  var res = Browser.msgBox("処理を実行しますか？", Browser.Buttons.OK_CANCEL);
  if(res != "ok"){
    Browser.msgBox("キャンセルしました。");
    return;
  }

  const sheet = SpreadsheetApp.getActiveSheet();
  sheet.getRange('出荷状況').setValue("");

  const body = {
    "OWNER_ID" : strOwnerID,
    "AREA_ID" : strAreaID,
    "ORDER_FLG":"1",
    "DIRECTION_FLG":"0",
    "PICKING_FLG":"0",
    "ADDUP_FLG": "0",
    "SHIP_STOP_STATUS_FLG":"",
    "PRIORITY_FLG":"",
    "SHIP_DATE": "20240520" ,
    "SHIP_WORK_DATE":"",
    "SHIP_DEFINE_DATE": "" ,
    "ADDUP_DATE":"",
    "DUTIES_TYP_ID": "7",
    "CUST_ID":"",
    "TRSP_NAME":"",
    "ORDER_SHIP_SLIP": String(sheet.getRange('荷主出荷NO').getValue()),
    "SET_TYP":"",
    "SET_BREAKDOWN":"",
    "ITEM_ID":"",
    "LOT":"",
    "EFFECTIVE_TERM":"",
    "SEARCH_NAME":"",
    "SEARCH_NAME2":"",
    "RECEIPT_FLG":"",
    "GIFT_FLG":"",
    "CSGR_APP_TYP":"",
    "TRSP_SFTW_ID":"",
    "RESULT_TYP_ID": "",
    "DELIVERY_DATE":"",
    "DELIVERY_TIME_ZONE_ID":"",
    "SEND_PAY_FLG":"",
    "TRSP_WAY_ID":"",
    "TRSP_COUNTRY_CODE":""
  };

  var result;
  var json;

  try {

    const cookies = loginLogizard()
    json = callLZAPI(strGetShipURL, cookies, body)

  } catch (error) {
    Logger.log('エラーが発生しました: ' + error);
    Browser.msgBox('エラーが発生しました: ' + error);    
    return;
  }

  Logger.log('GetTrackingShipment: ' + json);
  if( json["ERROR_CODE"] == "0" ){
    result = "出荷予定"
  } else {
    result = "出荷予定以外"
  }
  sheet.getRange('出荷状況').setValue(result);

  Browser.msgBox("処理が完了しました。");
}

/**
 * 入荷予定登録
 */
function SendArrivalOrder_Bulk(postData, cookie) {

  const options = {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(postData),
    headers: {
      "Cookie": cookie 
    },
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(strLogizardURL + strArrivalOrderURL, options);

  Logger.log("Status: " + response.getResponseCode());
  Logger.log("Body: " + response.getContentText());

  return JSON.parse(response.getContentText());
}

// #出荷予定登録(通)
function SendShipOrderBulk(postData, cookies) {
  // const url = strLogizardURL.replace(/\/$/, "") + strShipOrderURL;
  const url = strLogizardURL.replace(/\/$/, "") + strShipOrderWholesaleURL;
  // ★ここに入れる！！
  Logger.log("■■■ 出荷登録（卸） ■■■");
  Logger.log("URL: " + url);
  Logger.log("BODY: " + JSON.stringify(postData, null, 2));
  Logger.log("送信先URL: " + url);

  // クッキー（オプション）をヘッダーに追加（通常は認証ヘッダーを使う）
  const headers = {
    "Content-Type": "application/json",
    "Cookie": cookies || "",  // 必要ならクッキー文字列（例: "JSESSIONID=abc123"）
    // 必要に応じて Authorization ヘッダーなどもここに追加
  };

  const options = {
    method: "post",
    contentType: "application/json",
    headers: headers,
    payload: JSON.stringify(postData),
    muteHttpExceptions: true  // レスポンスが400や500でも処理を継続
  };

  try {
    const response = UrlFetchApp.fetch(url, options);
    Logger.log("ステータスコード: " + response.getResponseCode());
    const responseText = response.getContentText();
    const data = JSON.parse(responseText);
    return data;
  } catch (e) {
    Logger.log("送信エラー: " + e);
    throw e;
  }
}

// #出荷状況取得(予定/指示/引当確定など全ステータス取得)
function GetShiplistAll(WarehouseId, TargetDate, objCookies) {
  const postData = {
    OWNER_ID: "1",
    AREA_ID: String(WarehouseId),
    ORDER_FLG: "1",
    DIRECTION_FLG: "1",
    PICKING_FLG: "1",
    ADDUP_FLG: "1",
    SHIP_STOP_STATUS_FLG: "",
    PRIORITY_FLG: "",
    SHIP_DATE: TargetDate,
    SHIP_WORK_DATE: "",
    SHIP_DEFINE_DATE: "",
    ADDUP_DATE: "",
    DUTIES_TYP_ID: "7",
    CUST_ID: "",
    TRSP_NAME: "",
    ORDER_SHIP_SLIP: "",
    SET_TYP: "",
    SET_BREAKDOWN: "",
    ITEM_ID: "",
    LOT: "",
    EFFECTIVE_TERM: "",
    SEARCH_NAME: "",
    SEARCH_NAME2: "",
    RECEIPT_FLG: "",
    GIFT_FLG: "",
    CSGR_APP_TYP: "",
    TRSP_SFTW_ID: "",
    RESULT_TYP_ID: "",
    DELIVERY_DATE: "",
    DELIVERY_TIME_ZONE_ID: "",
    SEND_PAY_FLG: "",
    TRSP_WAY_ID: "",
    TRSP_COUNTRY_CODE: ""
  };

  const headers = {
    "Content-Type": "application/json",
    "APP_KEY": "911eb2666b65463383ba",
    "AUTH_KEY": "acd3643f-5a21-47d6-84e8-337746bd2b72"
  };

  // Cookieが必要なら追加
  if (objCookies) {
    headers["Cookie"] = objCookies;
  }

  const options = {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(postData),
    headers: headers,
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch("https://api002.logizard.net/zeroapi026/ship/mailordersearch/getshiplist", options);
    Logger.log("HTTP status: " + response.getResponseCode());
    const data = JSON.parse(response.getContentText());
    return data;
  } catch (e) {
    Logger.log("リクエストまたはパース失敗: " + e);
    return -1;
  }
}



