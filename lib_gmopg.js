const strShopId = "9000497013682"
const strShopPwd = "e8fbyykm"

const strGetOrderDetailURL = "https://p01.mul-pay.jp/payment/SearchTrade.json"
const strAlterTradeURL = "https://p01.mul-pay.jp/payment/AlterTran.json"
const strChangeTradeURL = "https://p01.mul-pay.jp/payment/ChangeTran.json"
const strCreateChargeLinkURL = "https://p01.mul-pay.jp/payment/GetLinkplusUrlPayment.json"
const strRejectChargeLinkURL = "https://p01.mul-pay.jp/payment/RejectLinkplusUrlPayment.json"

const strSearchTradeMultiURL = "https://p01.mul-pay.jp/payment/SearchTradeMulti.idPass"

// #決済ステータスを確認
function GetOrderDetail(strOrderId) {
  const req_body = {
    shopID: strShopId,
    shopPass: strShopPwd,
    orderID: strOrderId
  };

  const options = {
    method: "post",
    contentType: "application/json; charset=UTF-8",
    payload: JSON.stringify(req_body),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(strGetOrderDetailURL, options);
  const statusCode = response.getResponseCode();
  const body = response.getContentText();

  Logger.log("Status: " + statusCode);
  Logger.log("Response: " + body);

  if (statusCode === 200) {
    return JSON.parse(body);
  } else {
    return -1;
  }
}

function CancelTrade(strAccessId, strAccessPass) {

  const req_body = {
    shopID: strShopId,
    shopPass: strShopPwd,
    accessID: strAccessId,
    accessPass: strAccessPass,
    jobCd: "CANCEL"
  };

  const options = {
    method: "post",
    contentType: "application/json; charset=UTF-8",
    payload: JSON.stringify(req_body),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(strAlterTradeURL, options);
  const status = response.getResponseCode();
  const body = response.getContentText();

  Logger.log("Status: " + status);
  Logger.log("Response: " + body);

  if (status === 200) {
    return 0; // 成功
  } else {
    return JSON.parse(body); // エラー詳細を返す
  }
}