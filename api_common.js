function callPhpApi(endpointUrl, payload) {
  //const baseUrl = "https://ns-relay.clasic-stg.jp";
  //const apiUrl = baseUrl + endpointUrl;
  //const token = "3|GObadChhC3Y9gIsyvmE6DPzCKGDlX2og672Q6vxj";
  //const token = "NMMQDnZlaTQGGi7oHLeb6VtJ6qwEdvVxWJF6QzJw";

  const tunnelUrl = "https://watched-tokyo-rack-postings.trycloudflare.com";
  const apiUrl = tunnelUrl + endpointUrl;
  const token = "3|GObadChhC3Y9gIsyvmE6DPzCKGDlX2og672Q6vxj";


  // 本番環境のベースURL
  //const baseUrl = "https://ns-relay.clasic.jp";
  //const apiUrl = baseUrl + endpointUrl;
  //const token = "1|0kJPIHCxuyf1EfsSF2YSU4bEUkb2gkTmTTI3FSml";

  Logger.log("API呼び出し開始 [" + endpointUrl + "]");
  Logger.log("payload: " + JSON.stringify(payload));

  const options = {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/json",
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  };

  try {
    const response = UrlFetchApp.fetch(apiUrl, options);
    const statusCode = response.getResponseCode();
    const resText = response.getContentText();

    let resJson;
    try {
      resJson = JSON.parse(resText);
    } catch (e) {
      throw new Error("APIレスポンスが不正です: " + resText);
    }

    if (statusCode >= 400 || resJson.status === 'error') {
      let message = resJson.message || resJson.error || (statusCode >= 400 ? "HTTP " + statusCode : "");
      if (resJson.errors) {
        message += " - 詳細: " + JSON.stringify(resJson.errors);
      }

      // デバッグ情報
      if (resJson.debug) {
        Logger.log("DEBUG: " + resJson.debug);
      }

      throw new Error(message);
    }
    return resJson;

  } catch (e) {
    Logger.log("❌ API通信失敗: " + e.message);
    throw e;
  }
}