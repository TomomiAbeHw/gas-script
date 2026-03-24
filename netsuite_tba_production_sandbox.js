// NSの本番環境
// const realm = "6234719"
// const tokenKey = "3785a10e8d6b46085a6b5fad4ed83cec4e76ad4b33572ac8288e3220c750113a"
// const tokenSecret ="dce7f166cec06742bd947e215c66413f7191b4fe7b26eb7fb4908ed9835cf18f"
// const consumerKey = "82a24062b8ef091cae3ead7167c91d11935bf7f293ead9bc92d87f6b41cabf4b"
// const consumerSecret = "7c63318afc6805bee975b9e7873f61d78597bc1c983eb5e0775c02867ea5e5a2"

// function getNetSuiteCredentials() {
//   return {
//     realm: "6234719",
//     tokenKey: "3785a10e8d6b46085a6b5fad4ed83cec4e76ad4b33572ac8288e3220c750113a",
//     tokenSecret: "dce7f166cec06742bd947e215c66413f7191b4fe7b26eb7fb4908ed9835cf18f",
//     consumerKey: "82a24062b8ef091cae3ead7167c91d11935bf7f293ead9bc92d87f6b41cabf4b",
//     consumerSecret: "7c63318afc6805bee975b9e7873f61d78597bc1c983eb5e0775c02867ea5e5a2"
//   };
// }

//stg環境
const realm = "6234719_SB1"
const tokenKey = "cf196a31605fd3ba20a3794fac9063acdfedae7844b3d5bb9def23c74a8bff89"
const tokenSecret ="44ebd234d76d5161293a32f0adf8b6b41bc492a5f11843102a77f2b158249da9"
const consumerKey = "b5b48923f27c16ca11c7a11336fa050a2ccc1053be3729803ea733bf10e558ae"
const consumerSecret = "e3b9414c0c08ddfdbdf03fb569f273d13702689f3daa22661f50056ee6d717f4"

function getNetSuiteCredentials() {
  return {
    realm: "6234719_SB1",
    tokenKey: "cf196a31605fd3ba20a3794fac9063acdfedae7844b3d5bb9def23c74a8bff89",
    tokenSecret: "44ebd234d76d5161293a32f0adf8b6b41bc492a5f11843102a77f2b158249da9",
    consumerKey: "b5b48923f27c16ca11c7a11336fa050a2ccc1053be3729803ea733bf10e558ae",
    consumerSecret: "e3b9414c0c08ddfdbdf03fb569f273d13702689f3daa22661f50056ee6d717f4"
  };
}

// Get
function ExecuteGetNS(endpointUrl) {
  const cred = getNetSuiteCredentials();
  const method = "GET";
  const timestamp = Math.floor(new Date().getTime() / 1000);
  const nonce = Utilities.getUuid().replace(/-/g, "");

  const baseParams = {
    oauth_consumer_key: cred.consumerKey,
    oauth_token: cred.tokenKey,
    oauth_signature_method: "HMAC-SHA256",
    oauth_timestamp: timestamp,
    oauth_nonce: nonce,
    oauth_version: "1.0",
  };

  const baseString = createBaseString(method, endpointUrl, baseParams);
  const signingKey = encodeURIComponent(cred.consumerSecret) + '&' + encodeURIComponent(cred.tokenSecret);
  const signature = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(baseString, signingKey)
  );
  baseParams.oauth_signature = signature;

  const authHeader = 'OAuth realm="' + cred.realm + '",' +
    Object.keys(baseParams).sort().map(function (key) {
      return key + '="' + encodeURIComponent(baseParams[key]) + '"';
    }).join(',');

  const options = {
    method: "get",
    headers: {
      "Authorization": authHeader,
      "Content-Type": "application/json",
      "Prefer": "transient"
    },
    muteHttpExceptions: true,
  };

  const response = UrlFetchApp.fetch(endpointUrl, options);
  Logger.log(response.getResponseCode());
  Logger.log(response.getContentText());
  return response;
}


function createBaseString(method, url, params) {
  const baseUrl = url.split('?')[0];
  const sortedParams = Object.keys(params).sort().map(function (key) {
    return encodeURIComponent(key) + '=' + encodeURIComponent(params[key]);
  }).join('&');

  return [
    method.toUpperCase(),
    encodeURIComponent(baseUrl),
    encodeURIComponent(sortedParams)
  ].join('&');
}

function testGetShippingAddress() {
  const internalId = '817'; // ← NetSuiteの注文書Internal IDに差し替え
  const endpointUrl = `https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/salesOrder/${internalId}/shippingAddress`;
  const response = ExecuteGetNS(endpointUrl);
  const json = JSON.parse(response.getContentText());
  Logger.log(JSON.stringify(json, null, 2));
}

function getInternalIdByTranId(tranid) {
  const query = `
    SELECT id FROM Transaction 
    WHERE tranid = '${tranid}' 
    AND recordType = 'salesorder'
  `;
  const response = ExecuteSuiteQL(query);
  const data = JSON.parse(response.getContentText());
  Logger.log(data);

  if (data.totalResults === 0) {
    throw new Error("指定されたtranidに一致するSalesOrderが見つかりませんでした");
  }

  return data.items[0].id;
}

//Post
function ExecutePostNS(endpointUrl, payload) {
  const cred = getNetSuiteCredentials();
  const method = "POST";
  const timestamp = Math.floor(new Date().getTime() / 1000);
  const nonce = Utilities.getUuid().replace(/-/g, "");

  const baseParams = {
    oauth_consumer_key: cred.consumerKey,
    oauth_token: cred.tokenKey,
    oauth_signature_method: "HMAC-SHA256",
    oauth_timestamp: timestamp,
    oauth_nonce: nonce,
    oauth_version: "1.0",
  };

  const baseString = createBaseString(method, endpointUrl, baseParams);
  const signingKey = encodeURIComponent(cred.consumerSecret) + '&' + encodeURIComponent(cred.tokenSecret);
  const signature = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(baseString, signingKey)
  );
  baseParams.oauth_signature = signature;

  const authHeader = 'OAuth realm="' + cred.realm + '",' +
    Object.keys(baseParams).sort().map(function (key) {
      return key + '="' + encodeURIComponent(baseParams[key]) + '"';
    }).join(',');

  const options = {
    method: "post",
    headers: {
      "Authorization": authHeader,
      "Content-Type": "application/json",
      "Prefer": "transient"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(endpointUrl, options);
  Logger.log(response.getResponseCode());
  Logger.log(response.getContentText());
  return response;
}

//Patch 
function ExecutePatchNS(endpointUrl, payload) {
  const cred = getNetSuiteCredentials();
  const method = "PATCH";
  const timestamp = Math.floor(new Date().getTime() / 1000);
  const nonce = Utilities.getUuid().replace(/-/g, "");

  const baseParams = {
    oauth_consumer_key: cred.consumerKey,
    oauth_token: cred.tokenKey,
    oauth_signature_method: "HMAC-SHA256",
    oauth_timestamp: timestamp,
    oauth_nonce: nonce,
    oauth_version: "1.0",
  };

  const baseString = createBaseString(method, endpointUrl, baseParams);
  const signingKey = encodeURIComponent(cred.consumerSecret) + '&' + encodeURIComponent(cred.tokenSecret);
  const signature = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(baseString, signingKey)
  );
  baseParams.oauth_signature = signature;

  const authHeader = 'OAuth realm="' + cred.realm + '",' +
    Object.keys(baseParams).sort().map(function (key) {
      return key + '="' + encodeURIComponent(baseParams[key]) + '"';
    }).join(',');

  const options = {
    method: "patch",
    headers: {
      "Authorization": authHeader,
      "Content-Type": "application/json",
      "Prefer": "transient"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(endpointUrl, options);
  Logger.log(response.getResponseCode());
  Logger.log(response.getContentText());
  return response;
}

//DELETE
function ExecuteDeleteNS(endpointUrl) {
  const cred = getNetSuiteCredentials();
  const method = "DELETE";
  const timestamp = Math.floor(new Date().getTime() / 1000);
  const nonce = Utilities.getUuid().replace(/-/g, "");

  const baseParams = {
    oauth_consumer_key: cred.consumerKey,
    oauth_token: cred.tokenKey,
    oauth_signature_method: "HMAC-SHA256",
    oauth_timestamp: timestamp,
    oauth_nonce: nonce,
    oauth_version: "1.0",
  };

  const baseString = createBaseString(method, endpointUrl, baseParams);
  const signingKey = encodeURIComponent(cred.consumerSecret) + '&' + encodeURIComponent(cred.tokenSecret);
  const signature = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(baseString, signingKey)
  );
  baseParams.oauth_signature = signature;

  const authHeader = 'OAuth realm="' + cred.realm + '",' +
    Object.keys(baseParams).sort().map(function (key) {
      return key + '="' + encodeURIComponent(baseParams[key]) + '"';
    }).join(',');

  const options = {
    method: "delete",
    headers: {
      "Authorization": authHeader,
      "Content-Type": "application/json",
      "Prefer": "transient"
    },
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(endpointUrl, options);
  Logger.log(response.getResponseCode());
  Logger.log(response.getContentText());
  return response;
}

//SuiteQL
function ExecuteSuiteQL(sql, endpointUrl) {
  const cred = getNetSuiteCredentials();
   Logger.log('cred: ' + JSON.stringify(cred)); 
  const method = "POST";
  // エンドポイントURLが未指定 or 0 の場合、デフォルト（本番 or サンドボックス）を指定
  if (!endpointUrl || endpointUrl === "0") {
     endpointUrl = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"; // 本番用
    // endpointUrl = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"; // ←サンドボックス用
  }

  const timestamp = Math.floor(new Date().getTime() / 1000);
  const nonce = Utilities.getUuid().replace(/-/g, "");

  const baseParams = {
    oauth_consumer_key: cred.consumerKey,
    oauth_token: cred.tokenKey,
    oauth_signature_method: "HMAC-SHA256",
    oauth_timestamp: timestamp,
    oauth_nonce: nonce,
    oauth_version: "1.0",
  };

  const payload = {
    q: sql
  };

  const baseString = createBaseString(method, endpointUrl, baseParams);
  const signingKey = encodeURIComponent(cred.consumerSecret) + '&' + encodeURIComponent(cred.tokenSecret);
  const signature = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(baseString, signingKey)
  );
  baseParams.oauth_signature = signature;

  const authHeader = 'OAuth realm="' + cred.realm + '",' +
    Object.keys(baseParams).sort().map(function (key) {
      return key + '="' + encodeURIComponent(baseParams[key]) + '"';
    }).join(',');

  //  ログ追加ここから
  Logger.log("📝 endpointUrl: " + endpointUrl);
  Logger.log("🔐 baseString:\n" + baseString);
  Logger.log("🔑 signingKey: " + signingKey);
  Logger.log("📌 OAuth Params:\n" + JSON.stringify(baseParams, null, 2));
  Logger.log("📡 Authorization ヘッダー:\n" + authHeader);

  //  ログ追加ここまで

  const options = {
    method: "post",
    headers: {
      "Authorization": authHeader,
      "Content-Type": "application/json",
      "Prefer": "transient"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(endpointUrl, options);

// if (statusCode !== 200) {
//   const msg = "⚠️ NetSuiteとの通信に失敗しました。\n" +
//               "ステータスコード: " + statusCode + "\n" +
//               "詳細: " + responseBody;

//   SpreadsheetApp.getUi().alert(msg);  // 対話的であれば
//   throw new Error("❌ SuiteQLリクエスト失敗: " + msg);
// }
  Logger.log(response.getResponseCode());
  Logger.log(response.getContentText());
  return response;
}

function parseQueryParams(queryString) {
  const params = {};
  if (!queryString) return params;

  const pairs = queryString.split("&");
  for (const pair of pairs) {
    const [key, value] = pair.split("=");
    if (key) {
      params[decodeURIComponent(key)] = decodeURIComponent(value || "");
    }
  }
  return params;
}

//仕入先返品用　offsetを追加したversion
function ExecuteSuiteQLWithPagination(sql, endpointUrl) {
  const cred = getNetSuiteCredentials();
  const method = "POST";

  if (!endpointUrl) {
    endpointUrl = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql";
  }

  // 1. OAuth パラメータ
  const baseParams = {
    oauth_consumer_key: cred.consumerKey,
    oauth_token: cred.tokenKey,
    oauth_signature_method: "HMAC-SHA256",
    oauth_timestamp: Math.floor(Date.now() / 1000),
    oauth_nonce: Utilities.getUuid().replace(/-/g, ""),
    oauth_version: "1.0"
  };

  // 2. クエリパラメータも抽出してマージする
  const urlParts = endpointUrl.split('?');
  const baseUrl = urlParts[0];
  const queryParams = parseQueryParams(urlParts[1]);

  const fullParams = Object.assign({}, baseParams, queryParams);

  // 3. baseString を作成（クエリ込み）
  const baseString = createBaseString(method, baseUrl, fullParams);
  const signingKey = encodeURIComponent(cred.consumerSecret) + '&' +
                     encodeURIComponent(cred.tokenSecret);

  baseParams.oauth_signature = Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(baseString, signingKey));

  // 4. Authorization ヘッダー
  const authHeader = 'OAuth realm="' + cred.realm + '",' +
    Object.keys(baseParams).sort().map(k =>
      k + '="' + encodeURIComponent(baseParams[k]) + '"'
    ).join(',');

  Logger.log("📝 endpointUrl: " + endpointUrl);
  Logger.log("🔐 baseString:\n" + baseString);
  Logger.log("📌 OAuth Params:\n" + JSON.stringify(baseParams, null, 2));
  Logger.log("📡 Authorization ヘッダー:\n" + authHeader);

  // 5. リクエスト
  const options = {
    method: "post",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
      Prefer: "transient"
    },
    payload: JSON.stringify({ q: sql }),
    muteHttpExceptions: true
  };

  Logger.log("🚀 リクエスト送信先: " + endpointUrl);
  Logger.log("📦 payload: " + JSON.stringify({ q: sql }));

  const response = UrlFetchApp.fetch(endpointUrl, options);

  Logger.log("📥 responseCode: " + response.getResponseCode());
  Logger.log("📨 responseBody: " + response.getContentText());

  return response;
}



