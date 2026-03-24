/**
 * 返金（全額／部分）リクエストを送信
 * @param {string} strCuptureId  Amazon Pay の Capture ID
 * @param {number|string} ReturnAmount  返金額（JPY）
 * @return {number}  成功=0 / 失敗=-1
 */
// 本番環境
// const privateKeyPem = `
// -----BEGIN PRIVATE KEY-----
// MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQD6z7L4yQfYGKcc
// efO1VtJG3tse3FQKc49EEo86J15I70+gdXKbA0/B9bKtYAE3HQ98MPFyxN7QCubs
// Cu3nWd5akMCGYvK2FYCfLNhv5lPPPfHY0x9iMxvKSO9TezpQn2JsgWvEjN+uJVAF
// XFOYiDy2R+zjzUytW+2ux6OOiDoUzK2y8quM7DYh5cIVXcuHj8zrIiQbP9a6FnQW
// eP/lOc1YpHwlH6bojwckRElabpeSSgJ6kdUjkXJnfYvtgcbNKVjI0Avjzz/sSng1
// UAUV5t//67SKcJcRCyAVBLaiKgI8kdAm43Oj8Q5jn7oHiooaIxvDs9J8PiX1wvSe
// KU8vZynrAgMBAAECggEADgBLOuUqCW+y4H2UU8KxgWBOdiYRkPXLgR7SHQp2kna9
// iLUVvT6NlMPNAi2yU6vNIf8vc1s3HwEEzBd+GWSka4TaIoZiizSfFgOwX2rJse+A
// 0TxT66zzt7KjnZLq+fYzzd/ZrsK4d+XAVlRFnGW6keho+nyK88CGf7PIVxwWtfNs
// 0m+I9ov+7v5zArlgaiPULYAPQUaMtoRVsbTGOLmg1EGf8dmePUEZfmEJJMGyvXbJ
// LQH4rIPSE/GEfuUTtGGnwVVSE/Iqfv9yKd0zyTj5u5RjTcNrDU1K3AUhC2RITQ8O
// pcTCx6dOiTPA8/PzuSKZtVy7s0T+KFHR5wbZdCD/iQKBgQD9tSteG7dZT+HcJOgm
// 4J60NHGDU2RZl99LeqKriHIOsLVTRu55jQuKiYRclljYovLzxW/hEXoLaN/fmF0f
// YjvullzlUbR01WSXlY2O2jQNZDm0C9mlBJwmdYxI46jE01fUMVNdhypo8McNDTXZ
// Sr47Qp1ITiiVuFuO8trvd4RYcwKBgQD9E9SR1gq9VTCTiGGNCONt60JC2iJfkKGT
// CVBVlkZBBpPLYmdUsRpnQ49cfnjLWA3sv+X5EyQzeaiX6AN6tQoqIvrxBZ1ecXvA
// ImkYMX++qWbbpIABxv7Cq+RBEHTgQHEKEjk+xfeUcb3UbcJ3tIlPNK40QHBcH1EP
// VPm93rCiqQKBgGIxfXB1/7eUgFEpA6UQaLxMU+bFHuDCNA1NkKodLC/dWsC5glEP
// MvlSkiUXl5l5L9kDgHK2xeqmk4dBvEEKTzHfhmLHBbX2ZXF504kHkP/h26eAsqL4
// rsr/0eTgIBDVz3d0A9T+HH7zOccmZsIL+KaM+LzkazbPXLht7CiktFdbAoGBAPek
// 6gNzEbtHm2sir2KU6gfriEFmtvAQ1SrOmF/H1yNWTlVdC4QicZXO1IBL+ePxXF7p
// QR7EDk6Yo9NR4+W1NicZZ7lmJyH9pnzSr0hPV5O4rMANbn1Ovoi8L3VDpzqxlGuo
// fX/htGz8CCfQ59S/QwXQpQ7YZ5qdwnJgUqnrOalRAoGASCKQqeya20M33KS6p/+w
// iyDNJbdHF57iKRN1990MnVeKJY+I9scgouPJm8X7TSZcLlHiM92Am8den7i9E0zt
// DshgwIlqS6uqTboeHWv0pa7GZMiasHpshfAM6NJyfIBUuPX5mosNYiLm/BrJWS0b
// +Pemrou9EWafG7+Wy+hu/14=
// -----END PRIVATE KEY-----
// `;


// dev環境
const privateKeyPem = `
-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQCmUeUmwgXO4MRy
4Ag/w+9G546tYL+rkRH1AkhdrlLW1JUvWbMAXLhmuGDVMidLQngOLp6aXPH8aRZG
A0HDCFp5noZxKv8B1ag7WBF21REZEcMe2CFpxpZFtv8K74e5H9fthtwgbCWDDYnU
qUSs0FMpoA1PHN50AmUpVKiFtYtHMqUGV8yMd6e0kE8TbeFI6Jc6cAUzvYZ5AjgE
4IiAIYQQFx9g0dADZIL9Oxte52Xu038AqtRJ8bD+OMmLgh4x4ad4csfh85BnvODC
PopS8Dk19zCoV/78nFgH/TJoob5oapJPHzzELSKLmySDl5gunGILxT1DcS7IQ8p1
8atFraEhAgMBAAECggEABaRDD/RdtlfQfEiEtO7V1k8zHi+jXd9vBQBaxoJdac9O
e6LVVkF9c6BdkCUN4HBAcdPM6kosvBXSd15TjMeo5Ucgi7NcWYSJPcJzxwVcv24t
IW7CZTYXaL+GH0y0RWJxdH0Jd6ygiUy5ZqqHCfei5XARR95l9YQTdwXw/mB4PyAx
EiaoX3zdh8mD/3Q69EU+jmV3AV2PBl1fTYbaQfbxtLI6THpO0nmDhEKA/Iqubr/p
AH2xT7UtMTxGsnIxSx2VDjKObdDKwSSbOrGXpd3qHQ2TpuphaKzq3xAg7KaxLnVo
7P+1SNs8xDeJa7TP7yHQGYr1fj8ewDSLYy3c6+LICwKBgQDOq5WuHFSyP2QArqAV
7WN/LGlCPBrkug2zc9/aK/ZAjqVqRCewrQNnvDI2TdKHBLPDWcOY0q5uBaCfaxX5
jEtf/byVw/YXx6fJ8yStogHxI5VX+AgkuoeG7lkPzkp8BaUG/zkpT4zu1eZEdjHe
66kCMijs9+H5j8lFY78hA/TOQwKBgQDOBLxPqAHtcSMjqyzmEuv3Enp9hqtFUe2/
AopVowX26OuyQajeRbtX/S200NdOcSCdZd0zIOFjrj+Ns6Hk4IJyfWOqbe+roGbp
ofwwzsvkxJ5ekgrwzovQ6KLwHF8ZTJaOvvUyb5kkbjdr7hbwnIvKNDjhsbuYmxZa
iVyWSx2GywKBgEepvdRK5J+OVZna843G7BpcBv+9ocGwNjIEuxmG5vPJwtgPXAfq
ZmThIDQuVhMVcVQK20UxwORLtT+yPUNz/2sArBTuh3YFeEwRsKU4qR25rf579i7u
MzJ5kY5mhPNubaP4ehS2DfN/XkJdDbvz0X3+cKyC4+vKjQsvpEXJfmjLAoGARNzM
XQvZaRaSGlATN+xHN1TT4LVs9kTGZTxiJPHTAo8kiXbtDS7dyjF0X6YW8b9amYH9
CCQLcphB4gmTKb/pmn9TGxqYLBP3kkx00ZOuD4+xKAdE5O0FSxUXsY6qMviospod
t3gaBlVY7RiuTkrlZvdBtB8Gh6H/PNABRLNi8TUCgYBiuQvVufINf0YVUjG36I7K
R9KfuK/cV7STTqoe/ra6RbqHzwW/3N3RjAlnw5LOJnQGwaCvcFMj4iFRhqG229NJ
ZGbhKHv5DjeaouPBUrHgElubk+U53saE4qPAWXptBFXpUIVBtYMigSHIz864RZLY
EYKf9nGgYJ9e0SxGbY4tDQ==
-----END PRIVATE KEY-----
`;

function ExecRefund(strCuptureId, ReturnAmount) {
  // --- ① Amazon Pay クライアント ---
  // 本番環境
  // const publicKeyId = 'LIVE-AHJY6IFQJKW2PPHSKGVOEXDD'; 

  // const client = new AmazonPayClient({
  //   publicKeyId: publicKeyId,
  //   privateKey: getPrivateKeyFromSheet(),
  //   region     : 'jp',
  //   sandbox    : false
  // });



  // sandbox環境
  const publicKeyId = 'SANDBOX-AHKLI5ZDFMVLQPH5YVJ4FORO'; 

  const client = new AmazonPayClient({
    publicKeyId: publicKeyId,
    privateKey: privateKeyPem,
    region     : 'jp',
    sandbox    : true
  });

  // --- ② リクエストボディ ---
  const body = {
    chargeId: strCuptureId,
    refundAmount: {
      amount      : ReturnAmount,
      currencyCode: 'JPY'
    }
  };


  Logger.log('送信ボディ（body）:\n' + JSON.stringify(body, null, 2));
 
  const response   = client.create_refund(body);
  const statusCode = response.getResponseCode();
  const respText   = response.getContentText();

  Logger.log('HTTPステータス: ' + statusCode);
  Logger.log('レスポンスボディ: ' + respText);

  if (statusCode === 201) {
    Logger.log(JSON.parse(respText));
    return 0;
  } else {
    Logger.log('Status Code: ' + statusCode + '\nContent: ' + respText);
    return -1;
  }
}
/**
 * 結合セル A1:I34 から秘密鍵(.pem)を取得しつつ詳細ログを出力
 * ＜ポイント＞
 *  1. Spreadsheet を openById
 *  2. シート "認証key" を getSheetByName
 *  3. A1 値を取得
 */
function getPrivateKeyFromSheet() {
  // 本番環境
  // const SHEET_ID   = '1HX6DHZkHOPG4QETRiwMUs4FtbGODwcV4Xj2icFwovXY';
  // const SHEET_NAME = '認証key';   // ← 固定でシート名指定

  // dev環境　sandbox
  // const SHEET_ID   = 'SANDBOX-AHKLI5ZDFMVLQPH5YVJ4FORO';
  const SHEET_ID   = '1Wn0nyljlDfE6QGqG8HABNeDk5bTI4S1JjFGqdzdN9Ak';
  const SHEET_NAME = '認証key_sandbox';   // ← 固定でシート名指定

  // ① スプレッドシートを開く
  const ss = SpreadsheetApp.openById(SHEET_ID);
  Logger.log('📗 Opened spreadsheet: ' + ss.getName());

  // ② 対象シート取得
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    Logger.log('❌ シート "' + SHEET_NAME + '" が見つかりません');
    throw new Error('シート "' + SHEET_NAME + '" が見つかりません');
  }
  Logger.log('✅ Found sheet: ' + sheet.getName());

  // ③ A1(結合セル) を読む
  const pemKey = sheet.getRange('A1').getValue();
  if (!pemKey) {
    Logger.log('⚠️ A1 が空です');
    throw new Error('A1 に値がありません');
  }

  // ④ 取得内容の概要をログ（全文ログは危険なので先頭60文字だけ）
  const preview = String(pemKey).substring(0, 60).replace(/\n/g, '\\n');
  Logger.log('🔑 Read PEM length: ' + String(pemKey).length);
  Logger.log('🔑 Preview (first 60 chars): ' + preview + '...');

  // ⑤ 返却
  return String(pemKey).trim();
}

/**
 * 署名 (AMZN-PAY-RSASSA-PSS) を生成してヘッダーを返す
 * ここが Python SDK の “中身” を肩代わりする部分
 */
/**
 * ──────────────────────────────────────────────
 * AmazonPayClient  -- Python SDK の流れを踏襲
 * ──────────────────────────────────────────────
 * 使い方:
 *   const client = new AmazonPayClient({
 *     publicKeyId: 'LIVE-AHJY…',
 *     privateKey : getPrivateKeyFromSheet(),   // .pem 文字列
 *     region     : 'jp',
 *     sandbox    : false
 *   });
 *
 *   const res = client.request('POST', '/refunds', {
 *     chargeId: 'P01-1234-5678-…',
 *     refundAmount: { amount: 100, currencyCode: 'JPY' }
 *   });
 *   Logger.log(res.getResponseCode());
 *   Logger.log(res.getContentText());
 */
function AmazonPayClient(cfg) {
  const host   = 'pay-api.amazon.jp';
  // const stage  = cfg.sandbox ? '/sandbox' : '';
  const stage  = cfg.sandbox ? '/sandbox' : '/live';  
  const region = (cfg.region || 'jp').toLowerCase();
  const AMAZON_SIGNATURE_ALGORITHM  = 'AMZN-PAY-RSASSA-PSS-V2';

  /** =====================  Public メソッド  ===================== */

  //request
 this.request = function (method, api, body = {}, query = {}) {
    let payload = '';

    if (body !== null && body !== undefined) {
        if (typeof body === 'string') {
          payload = body;
        } else {
          payload = JSON.stringify(body);
        }
      }

      // 🧪 デバッグログ: JSON構造を確認
      try {
        Logger.log('📦 payload(JSON文字列):\n' + payload);
        const parsed = JSON.parse(payload);
        Logger.log('📊 payload(JSON解析後):\n' + JSON.stringify(parsed, null, 2));
      } catch (e) {
        Logger.log('❌ payloadのJSONパースに失敗: ' + e.message);
}

      // ① API パス　
      Logger.log('📦 Payload:\n' + payload);
      const apiPath = this.buildApi(api, cfg.sandbox);
      Logger.log(`APIパス: ${apiPath}`);
      // ② ヘッダー　　ここまでOK
      const headers = buildHeaders(method, apiPath, query, payload, cfg);
      Logger.log(`headers`,headers);
      // ③ URL
      const url = buildUrl(apiPath, query, host);
      Logger.log('📡 実際に送信するURL: ' + url);
      

      // ④ 送信
      return UrlFetchApp.fetch(url, {
        method         : method,
        payload        : payload,
        contentType    : 'application/json',
        headers        : headers,
        muteHttpExceptions: true
      });
  };


  // create_refund　1ここOK
  this.create_refund = function (body) {
    // Python SDK と同じ動き：POST /refunds へボディを送る
    return this.request('POST', '/refunds', body);
  };

  // ① API パス
  /**
   * Python の __build_api と同じ役割
   * @param {string} api  例: '/refunds' もしくは 'refunds'
   * @returns {string}   例: '/live/v2/refunds'  or  '/sandbox/v2/refunds'
  */


  this.buildApi = function(api, sandbox = false) {
    const path = api.startsWith('/') ? api : '/' + api; // 例: '/refunds'

    const stagePrefix = sandbox ? '/sandbox' : '';
    const fullPath = stagePrefix + '/v2' + path;

    Logger.log(`[buildApi] sandbox=${sandbox} → fullPath=${fullPath}`);
    return fullPath;
  };




  // ② ヘッダー
/**
 * Python __build_headers と同等
 * @param {string} method      'GET' / 'POST' / ...
 * @param {string} apiPath     '/live/v2/refunds' など
 * @param {Object} query       連想オブジェクト（空可）
 * @param {string} payload     '' または JSON.stringify() した文字列
 * @return {Object}            送信用ヘッダー
 */
  function buildHeaders(method, apiPath, query, payload, cfg) {

    const timestamp = Utilities.formatDate(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'");
    const queryString = buildQueryString(query);

    Logger.log('🕒 Timestamp: ' + timestamp);
    Logger.log('🔍 Query String: ' + queryString);

    const headers = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'X-Amz-Pay-Region': region,  // ← 外部定数
      'X-Amz-Pay-Date': timestamp,
      'X-Amz-Pay-Host': host       // ← 外部定数
    };

    if (method.toLowerCase() === 'post') {
      headers['X-Amz-Pay-Idempotency-Key'] = Utilities.getUuid();
    }

    Logger.log('🧾 初期ヘッダー（X-Amz系）:\n' + JSON.stringify(headers, null, 2));

    // Canonical Request
    let canonicalRequest = method.toUpperCase() + '\n';
    canonicalRequest += apiPath + '\n';
    canonicalRequest += queryString + '\n';

    const signedHeaderList = [];
    Object.keys(headers).sort().forEach(function (k) {
      const v = headers[k];
      if (v === '' || v === null || v === undefined) return;
      canonicalRequest += k.toLowerCase() + ':' + v + '\n';
      signedHeaderList.push(k.toLowerCase());
    });

    canonicalRequest += '\n';
    canonicalRequest += signedHeaderList.join(';') + '\n';
    canonicalRequest += sha256Hex(payload);

    Logger.log('📦 Canonical Request:\n' + canonicalRequest);

    // String to Sign
    const algorithm = AMAZON_SIGNATURE_ALGORITHM; // 'AMZN-PAY-RSASSA-PSS-V2'
    const stringToSign = algorithm + '\n' + sha256Hex(canonicalRequest);

    
    Logger.log('📦 Canonical Request:\n>' + canonicalRequest + '<');
    Logger.log('📏 CanonicalRequest SHA256: ' + sha256Hex(canonicalRequest));


    Logger.log('📝 StringToSign:\n' + stringToSign);

    const privateKeyPem = cfg.privateKey;
   
    Logger.log('🛠 signSignature に渡す StringToSign:\n' + stringToSign);
    Logger.log('🔐 使用する秘密鍵の先頭: ' + privateKeyPem.substring(0, 40));

    const signature = signSignature(stringToSign, privateKeyPem); // ✅ これで完結

    Logger.log("Payload SHA256(GAS): " + sha256Hex(payload));
    Logger.log("JSON.stringify(payload): " + payload);


    Logger.log('🔏 署名 Signature（Base64）:\n' + signature);

    // Authorization ヘッダー
    const publicKeyId = 'SANDBOX-AHKLI5ZDFMVLQPH5YVJ4FORO';
    headers['Authorization'] =
      algorithm + ' ' +  // ✅ ←ここにスペース1つだけ
      'PublicKeyId=' + publicKeyId +
      ', SignedHeaders=' + signedHeaderList.join(';') +
      ', Signature=' + signature;

    // ログのためここ消してOK
    const authorizationHeader = algorithm + ' ' +  // ← 🔧 ここで定義
      'PublicKeyId=' + publicKeyId +
      ', SignedHeaders=' + signedHeaderList.join(';') +
      ', Signature=' + signature;

    headers['Authorization'] = authorizationHeader; 

    Logger.log("📄 署名前 stringToSign:\n" + stringToSign);
    Logger.log("📦 Base64 Signature:\n" + signature);
    Logger.log("🧾 Authorizationヘッダー:\n" + authorizationHeader);

      // ここまで
    Logger.log('✅ Authorizationヘッダー:\n' + headers['Authorization']);
    Logger.log('📤 完成ヘッダー全体:\n' + JSON.stringify(headers, null, 2));


    return headers;
  }


// /**
//  * RSASSA-PSS(SHA-256, saltLen=20) で署名して Base64 を返す
//  * @param {string} stringToSign   署名対象文字列
//  * @param {string} privateKeyPem  PEM 形式の RSA 秘密鍵
//  * @return {string} Base64 エンコード済み署名
//  */
// function signSignature(stringToSign, privateKeyPem) {
//   const sig = new KJUR.crypto.Signature({
//     alg: 'SHA256withRSAandMGF1',
//     saltlen: 20
//   });
//   sig.init(privateKeyPem);
//   sig.updateString(stringToSign);
//   const sigHex = sig.sign();
//   return hextob64(sigHex);
// }





/**
 * Amazon Pay 用 Canonical Query String
 * 例: { chargeId: 'XYZ', limit: 10 } → 'chargeId=XYZ&limit=10'
 *
 * @param {Object} query  キー:値 の連想オブジェクト
 * @return {string}       ソート済み・URL エンコード済みクエリ
 */
function buildQueryString(query) {
  Logger.log('🔍 buildQueryString() 呼び出し');
  Logger.log('📥 入力クエリ: ' + JSON.stringify(query, null, 2));

  if (!query || Object.keys(query).length === 0) {
    Logger.log('📭 クエリは空、空文字列を返します');
    return '';
  }

  const parts = [];
  const keys = Object.keys(query).sort(); // 昇順ソート

  Logger.log('📌 ソート済みキー: ' + JSON.stringify(keys));

  keys.forEach(function (k) {
    const v = query[k];
    if (v === '' || v === null || v === undefined) {
      Logger.log(`⏭ スキップ: ${k}=${v}`);
      return;
    }

    const name = encodeURIComponent(k);
    const value = encodeURIComponent(String(v));
    const encoded = name + '=' + value;

    Logger.log(`✅ 追加: ${encoded}`);

    parts.push(encoded);
  });

  const result = parts.join('&');
  Logger.log('📤 最終QueryString: "' + result + '"');

  return result;
}


function buildUrl(apiPath, query, host) {
  const queryString = buildQueryString(query);  // 例: "key1=val1&key2=val2"
  let url = 'https://' + host + apiPath;
  if (queryString !== '') {
    url += '?' + queryString;
  }
  return url;
}



 
  /** SHA-256 → 16 進文字列 */
  function sha256Hex(str) {
    return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, str)
      .map(b => ('0' + (b & 0xFF).toString(16)).slice(-2))
      .join('');
  }
}


function ExecCheckStatus() {
  const client = new AmazonPayClient({
    publicKeyId: 'LIVE-AHJY6IFQJKW2PPHSKGVOEXDD',
    privateKey : getPrivateKeyFromSheet(),
    region     : 'jp',
    sandbox    : false      // true なら sandbox へ
  });

  // /status に GET
  const res = client.request('GET', '/status');

  const code = res.getResponseCode();
  const text = res.getContentText();

  Logger.log('✅ ステータスコード: ' + code);
  Logger.log('📄 レスポンス: ' + text);

  if (code === 200) {
    Logger.log('🟢 接続確認成功！Amazon Pay API にアクセスできました。');
  } else {
    Logger.log('🔴 接続確認失敗。署名や鍵、IDをご確認ください。');
  }
}



