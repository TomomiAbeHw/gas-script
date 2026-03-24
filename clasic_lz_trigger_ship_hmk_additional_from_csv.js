//店舗非在庫　jp_ rshop_　再発送 出荷データ作成　
function clasicLzTriggerShipHmkAdditionlFromCsv() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;
    
  // --- 固定設定 ---
  const strBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql";
  const strShippingAddressBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/salesOrder/";
  const strLogizardBaseURL = "https://api001-partner.logizard.net/zeroapi004";
  const strChannel = "#api-test";
  const strMessageBody = "";
  const strInputFilePath = "input_sample_cs2";

  LimitCount = 1000
  LstURL = []

  // 荷主IDのプレフィックス
  // const strSlipPrefix = "bat_addodr_";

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

  // CSV読み込み結果
  let LstShipOrderDetail = []

  // 出荷予定アイテム明細
  let LstSOItemLine = []

  // 会計総額(税込)
  let ForeignTotal = 0

  // 会計総額(税抜)
  let SalesTotal = 0

  // 消費税額
  let TaxTotal = 0

  // 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24*60*60*1000);
  const strToday = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strYesterday = Utilities.formatDate(yesterday, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strNow = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const strTN = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyMMddHHmm');


  // 出荷予定json
  const ObjShipBase = {
    "OWNER_ID":"1",
    "AREA_ID":"1",
    "ORDER_SHIP_SLIP":"移動番号",
    "CUST_ID":"1",
    "SHIP_DATE":"",
    "ORDER_DATE":"",
    "TRSP_SFTW_ID":"1",
    "DELIVERY_DATE":"",
    "DELIVERY_TIME_ZONE_ID":"",
    "RESULT_TYP_ID":"",
    "PAYMENT_ID":"",
    "TRSP_WAY_ID":"",
    "TRSP_NAME":"",
    "TRSP_COUNTRY_CODE":"JPN",
    "TRSP_POSTCODE":"",
    "TRSP_PREFECT":"",
    "TRSP_ADDR1":"",
    "TRSP_ADDR2":"",
    "TRSP_ADDR3":"",
    "TRSP_PHONE_NUM":"",
    "TRSP_FAX_NUM":"",
    "TRSP_E_MAIL":"",
    "TRSP_COPNY_NAME":"",
    "TRSP_POST":"",
    "BOX_QTY":"",
    "TRSP_PRINT1":"",
    "TRSP_PRINT2":"",
    "TRSP_PRINT3":"",
    "SHIP_STOP_STATUS":"",
    "SITE_ORDER_SLIP":"",
    "PRIORITY_FLG":"",
    "REQUEST_DATE":"",
    "REQUEST_TIME":"",
    "CLIENT_ID":"",
    "POSTAGE":"",
    "HANDED_FEE":"",
    "TAX":"",
    "POINT_USE_PRICE":"",
    "POINT_STATUS":"",
    "ACQ_POINT":"",
    "USE_POINT":"",
    "TOTAL_POINT":"",
    "COUPON_PRICE":"",
    "BUY_PRICE_TOTAL":"",
    "PAYMENT_WAY":"",
    "CSGR_APP_TYP":"",
    "BUYER_NAME":"",
    "BUYER_COUNTRY_CODE":"",
    "BUYER_POSTAL_CODE":"",
    "BUYER_PREFECT":"",
    "BUYER_ADDR1":"",
    "BUYER_ADDR2":"",
    "BUYER_ADDR3":"",
    "BUYER_COPNY_NAME":"",
    "BUYER_PHONE_NUM":"",
    "BUYER_E_MAIL":"",
    "CLIENT_COMMENT":"",
    "RECEIPT_FLG":"",
    "RECEIPT_NAME":"",
    "GIFT_FLG":"",
    "GIFT_MSG":"",
    "TDL_PAPER":"",
    "DLV_HEAD_COMMENT":"",
    "DLV_FOOT_COMMENT":"",
    "DLV_PRT_HEAD1":"",
    "DLV_PRT_HEAD2":"",
    "AREA_REMARKS":"",
    "PICK_PRT_HEAD1":"",
    "PICK_PRT_HEAD2":"",
    "HEAD_RSV_COL001":"",
    "HEAD_RSV_COL002":"",
    "HEAD_RSV_COL003":"",
    "HEAD_RSV_COL004":"",
    "HEAD_RSV_COL005":"",
    "HEAD_RSV_COL006":"",
    "HEAD_RSV_COL007":"",
    "HEAD_RSV_COL008":"",
    "HEAD_RSV_COL009":"",
    "HEAD_RSV_COL010":"",
    "ACTION":"1",
    "DATA": {
        "INPUTS": []
    }
  }

  // 出荷予定(明細)json
  const ObjShipDetails = {
    "ITEM_ID": "" ,
    "PRT_ITEM_ID":"",
    "PRT_ITEM_NAME":"",
    "STOCK_KEY1":"",
    "PRT_STOCK_KEY1":"",
    "PRT_STOCK_KEY1_NAME":"",
    "STOCK_KEY2":"",
    "PRT_STOCK_KEY2":"",
    "PRT_STOCK_KEY2_NAME":"",
    "STOCK_KEY3":"",
    "PRT_STOCK_KEY3":"",
    "PRT_STOCK_KEY3_NAME":"",
    "STOCK_KEY4":"",
    "PRT_STOCK_KEY4":"",
    "PRT_STOCK_KEY4_NAME":"",
    "PRT_ITEM_ID2":"",
    "GOOD_TYP_ID":"",
    "LOT":"",
    "ORDER_QTY":"" ,
    "PRT_ORDER_QTY":"",
    "PRICE": "0" ,
    "DLV_LINE_REMARKS":"",
    "DLV_PRT_DTL1":"",
    "DLV_PRT_DTL2":"",
    "AREA_LINE_REMARKS":"",
    "PICK_PRT_DTL1":"",
    "PICK_PRT_DTL2":"",
    "ASSIGN_GROUP1":"",
    //ASSIGN_GROUP2 D2C出荷のみ
    "ASSIGN_GROUP2":"1.国内BtoC", 
    "ASSIGN_GROUP3":"別途対応分",
    "PACK_PRICE1":"",
    "PACK_PRICE2":"",
    "PACKING1":"",
    "PACKING2":"",
    "SITE_SALE_CHG":"",
    "ROW_DOWN_PRICE":"",
    "ROW_DOWN_DISP":"",
    "DTL_RSV_COL001":"",
    "DTL_RSV_COL002":"",
    "DTL_RSV_COL003":"",
    "DTL_RSV_COL004":"",
    "DTL_RSV_COL005":"",
    "DTL_RSV_COL006":"",
    "DTL_RSV_COL007":"",
    "DTL_RSV_COL008":"",
    "DTL_RSV_COL009":"",
    "DTL_RSV_COL010":""
  }

  // NetSuite から [注文書] 概要を取得するクエリ
  const strGetOrderSQL = `
  SELECT 
    Transaction.Id AS tid ,
    Transaction.TranId AS tname ,
    Transaction.Trandate AS tdate ,
    Transaction.ForeignTotal AS salestotal ,
    CUSTOMRECORD_FB_ORDER_PAYMENTS.name AS pway ,
    Transaction.custbody_fb_shipper_id AS shipper ,
    Transaction.custbody_fb_ship_date AS sdate , 
    Transaction.custbody_fb_shiptime_id AS stime ,
    Transaction.custbody_ship_consignor_type AS ct ,
    Transaction.custbody_fb_disp_price AS dp , 
    Transaction.custbody_fb_org_customer_name AS bname , 
    Transaction.custbody_fb_org_customer_phone AS bphone ,
    Transaction.custbody_fb_org_customer_email AS bmail ,
    Transaction.custbody_fb_org_customer_address AS baddress 
  FROM Transaction 
  INNER JOIN CUSTOMRECORD_FB_ORDER_PAYMENTS ON Transaction.Entity = CUSTOMRECORD_FB_ORDER_PAYMENTS.custrecord_fb_ns_customer 
  WHERE Transaction.id = `;

  // #該当の注文書の内部IDを解決するクエリ
  const strOrderIdSQL = `SELECT id FROM Transaction WHERE tranid = '`;

  // NetSuite から "刺繍代" 等二次加工料金のアイテムライン詳細(非在庫)を取得するクエリ
  // 5511XXXX	(別途対応)アイコン刺繍代		非在庫アイテム	1500
  // 5521XXXX	(別途対応)パーツ購入代		非在庫アイテム	500
  // 5551XXXX	(別途対応)ロゴ刺繍代		非在庫アイテム	1500
  // 5561XXXX	(別途対応)ネーム刺繍代		非在庫アイテム	1200
  // 5601XXXX	(別途対応)ワッペン付け代		非在庫アイテム	1000
  // 5881XXXX	(別途対応)背中刺繍代		非在庫アイテム	2500
  // 5891XXXX	(別途対応)聴診器修理代		非在庫アイテム	2000
  // 5911XXXX	(別途対応)袖付け替え代(片袖)		非在庫アイテム	3000
  // 5921XXXX	(別途対応)袖付け替え代(両袖)		非在庫アイテム	6000
  // 5931XXXX	(別途対応)背中刺繍追加代		非在庫アイテム	1000
  // 5941XXXX	(別途対応)ロゴ版デザイン変更代		非在庫アイテム	700
  // 5951XXXX	(別途対応)ロゴ刺繍版代		非在庫アイテム	10000
  // 5961XXXX	(別途対応)修繕代		非在庫アイテム	1000

  const  strGetSOEmbroiderySQL = `
  SELECT
      BUILTIN.DF(TransactionLine.Item) AS sku , 
    TransactionLine.rate AS price ,
    TransactionLine.location AS locid ,
    BUILTIN.DF(TransactionLine.location) AS locname ,
    TransactionLine.quantity 
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE TransactionLine.Item IN (16913,16917,16916,16913,31727,31726,31720,31721,31722,31723,31724,31725,31726,31828,31829) AND Transaction.Tranid = '`;

  // NetSuite から "丈上代" のアイテムライン詳細(非在庫)を取得するクエリ
  // 5901XXXX	(別途対応)丈上代		非在庫アイテム	900
  const strGetSOLengthUpSQL = `
  SELECT
    BUILTIN.DF(TransactionLine.Item) AS sku, 
    TransactionLine.rate AS price ,
    TransactionLine.location AS locid ,
    BUILTIN.DF(TransactionLine.location) AS locname ,
    TransactionLine.quantity 
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE TransactionLine.Item = 31719 AND Transaction.Tranid = '`;

  // NetSuite から "クーポン割引" のアイテムライン明細を取得するクエリ
  const strGetSOCouponSQL = `
  SELECT 
      foreignamount AS coupon
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE accountinglinetype = 'DISCOUNT' AND custcol_fb_item_id = 'クーポン割引' AND Transaction.Tranid = '`;

  // NetSuite から "ポイント割引" のアイテムライン明細を取得するクエリ
  const strGetSOPointSQL = `
  SELECT
      foreignamount AS point
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE accountinglinetype = 'DISCOUNT' AND custcol_fb_item_id = 'ポイント割引' AND Transaction.Tranid = '`;

  // NetSuite から "送料" のアイテムライン明細を取得するクエリ
  const strGetSOPostageSQL = `
  SELECT
      foreignamount AS postage
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE TransactionLine.Item IN (16923,16924,29915) AND Transaction.Tranid = '`;

  //CSVファイルインポート
  const files = ss.getSheetByName(strInputFilePath);  // ← これはシート名（例："input_sample_cs2"）

  if (!files) {
    throw new Error("CSVシートが見つかりません: " + strInputFilePath);
  }

  // シートの全データを2次元配列として取得
  LstShipOrderDetail = files.getDataRange().getValues();
  Logger.log('LstShipOrderDetail: ' + JSON.stringify(LstShipOrderDetail))

  const tranid = LstShipOrderDetail[0][0];
  Logger.log("取得したtranid: " + tranid);

  // SuiteQL エンドポイント（0指定 → サンドボックス）
  const suiteQLBaseUrl = "0";

  // クエリ文字列を構築
  const query = `
    SELECT id 
    FROM Transaction 
    WHERE tranid = '` + tranid + `'`;

  Logger.log("実行クエリ: " + query);

  // クエリ実行
  let RetVal = ExecuteSuiteQL(query, suiteQLBaseUrl);
  Logger.log('HTTPコード: ' + RetVal.getResponseCode());
  Logger.log('レスポンス本文: ' + RetVal.getContentText());


  // 結果パース
  let data = JSON.parse(RetVal.getContentText());
  Logger.log('data: ' + JSON.stringify(data, null, 2));

  // 件数チェック & 内部ID取得
  if (data.totalResults === 0) {
    throw new Error("注文書が見つかりません");
  }

  TargetNSorder = String(data.items[0].id);
  Logger.log("取得した内部ID: " + TargetNSorder);

  //インスタンス生成
  const InsShip = JSON.parse(JSON.stringify(ObjShipBase));

  // 配送先住所取得
  const RetAddr = ExecuteGetNS(strShippingAddressBaseURL + TargetNSorder + '/shippingAddress');
  const AddrData = JSON.parse(RetAddr.getContentText());
  Logger.log(AddrData);
  Logger.log(JSON.stringify(AddrData, null, 2));

  Logger.log(AddrData.zip);
  Logger.log(AddrData.state);
  Logger.log(AddrData.city);
  // Logger.log(AddrData.addr1);
  Logger.log(AddrData.addrPhone);
  Logger.log(AddrData.addressee);

  // 処理対象の [注文書] の概要を取得
  RetVal = ExecuteSuiteQL(strGetOrderSQL + TargetNSorder,0);
  data = JSON.parse(RetVal.getContentText());
  Logger.log(data);

  const ord = data.items[0];

  // 配達日の指定
  InsShip.DELIVERY_DATE = ord.sdate ? ord.sdate.replace(/\//g, '') : '';
  InsShip.DELIVERY_TIME_ZONE_ID = ord.stime ? String(ord.stime) : '';

  // 配送業者
  const shipper = String(ord.shipper);
  InsShip.TRSP_SFTW_ID = (shipper === '8') ? '12' : '1';

  // 配送時間帯
  const stime = String(ord.stime);
  let dtz = '1';
  if (shipper === '1') {
    const map1 = {'1':'2','4':'3','5':'4','6':'5','7':'6','8':'8'};
    dtz = map1[stime] || '1';
  } else if (shipper === '8') {
    const map8 = {'110':'2','112':'3','114':'4','116':'5','118':'6'};
    dtz = map8[stime] || '1';
  }

  // 納品書金額表示オプションを見て金額表示の有無を分岐
  let giftFlg = '0';  // デフォルトは金額表示あり（T→0）
  if (String(ord.dp) === 'F') {
    giftFlg = '1';    // 金額非表示（F→1）
  }
  InsShip.GIFT_FLG = giftFlg;

  // 荷送人指定オプションを見て送り状の荷送人名を分岐
  let ctVal = Number(ord.ct);
  let csgr = '01';
  if (ctVal === 3) {
    csgr = '03';
  }
  InsShip.CSGR_APP_TYP = csgr;

  // 購入者住所の指定
  const rawBaddr = ord.baddress || '';
  const baddrStr = rawBaddr.replace(/ /g, '\n').replace(/\r\n/g, '\n');
  const LstBAddr = baddrStr.split('\n');
  Logger.log(LstBAddr);

  InsShip.BUYER_POSTAL_CODE = String(LstBAddr[1] || '');
  InsShip.BUYER_PREFECT     = String(LstBAddr[2] || '');
  InsShip.BUYER_ADDR1       = String(LstBAddr[3] || '');
  InsShip.BUYER_ADDR2       = String(LstBAddr[4] || '');
  InsShip.BUYER_ADDR3       = String(LstBAddr[5] || '');

  Logger.log(baddrStr);
  Logger.log(LstBAddr);

  // 購入者電話番号の指定
  InsShip.BUYER_PHONE_NUM = (ord.bphone || '').replace('+81', '0');
  // 購入者メールアドレスの指定
  InsShip.BUYER_E_MAIL    = ord.bmail || '';

  // 注文概要の指定
  InsShip.ORDER_SHIP_SLIP   = strSlipPrefix + String(LstShipOrderDetail[0][0]);
  InsShip.HEAD_RSV_COL001   = String(LstShipOrderDetail[0][0]);
  InsShip.BUYER_NAME        = String(ord.bname || '');
  InsShip.SHIP_DATE         = strToday;
  InsShip.ORDER_DATE        = String((ord.tdate || '').replace(/\//g, ''));
  InsShip.REQUEST_DATE      = String((ord.tdate || '').replace(/\//g, ''));
  InsShip.BUY_PRICE_TOTAL   = String(ord.salestotal || '');

  // #会計総額(税込)を計算
  ForeignTotal = Number(ord.salestotal || 0);
  InsShip.PAYMENT_WAY = String(ord.pway || '');

  // 出荷先住所の指定
  InsShip.TRSP_NAME      = AddrData.addressee || '';
  InsShip.TRSP_POSTCODE  = AddrData.zip || '';
  InsShip.TRSP_PREFECT   = AddrData.state || '';
  InsShip.TRSP_ADDR1     = AddrData.city || '';
  InsShip.TRSP_ADDR2     = AddrData.addr1 || '';
  InsShip.TRSP_PHONE_NUM = (AddrData.addrPhone || '').replace('+81', '0');
  InsShip.TRSP_E_MAIL    = String(ord.bmail || '');


  // クーポン割引取得
  RetVal = ExecuteSuiteQL(strGetSOCouponSQL + LstShipOrderDetail[0][0] + "'");
  data = JSON.parse(RetVal.getContentText());

  if (data.totalResults === 0) {
    InsShip.COUPON_PRICE = '0';
  } else {
    const coupon = Math.abs(Number(data.items[0].coupon || 0));
    InsShip.COUPON_PRICE = String(coupon);
    SalesTotal -= coupon;
  }

  // 処理対象の "ポイント割引" の概要を取得してセット
  RetVal = ExecuteSuiteQL(strGetSOPointSQL + LstShipOrderDetail[0][0] + "'");
  data = JSON.parse(RetVal.getContentText());

  if (data.totalResults === 0) {
    InsShip.POINT_USE_PRICE = '0';
  } else {
    const point = Math.abs(Number(data.items[0].point || 0));
    InsShip.POINT_USE_PRICE = String(point);
    SalesTotal -= point;
  }

  // 処理対象の "送料" の概要を取得してセット
  RetVal = ExecuteSuiteQL(strGetSOPostageSQL + LstShipOrderDetail[0][0] + "'");
  data = JSON.parse(RetVal.getContentText());

  if (data.totalResults === 0) {
    InsShip.POSTAGE = '0';
  } else {
    const postage = Math.abs(Number(data.items[0].postage || 0));
    InsShip.POSTAGE = String(postage);
    SalesTotal -= postage;
  }

  // 発送対象の商品明細を追加
  for (const x of LstShipOrderDetail) {
    const InsShipDetails = JSON.parse(JSON.stringify(ObjShipDetails)); // deepcopy 相当
    InsShipDetails.ITEM_ID = x[1];
    InsShipDetails.ORDER_QTY = x[2];
    InsShipDetails.PRICE = '0';
    InsShipDetails.ASSIGN_GROUP1 = '二次加工あり';
    LstSOItemLine.push(InsShipDetails);
  }

  // 処理対象の "刺繍代" のアイテムライン明細(非在庫)を取得し、ラインが存在していたらアイテム明細に "刺繍代" を追加
  RetVal = ExecuteSuiteQL(strGetSOEmbroiderySQL + LstShipOrderDetail[0][0] + "'");
  data = JSON.parse(RetVal.getContentText());
  Logger.log(data)
  Logger.log(JSON.stringify(data, null, 2));

  if (Number(data.count) > 0) {
    for (const y of data.items) {
      const insEmbroideryDetails = JSON.parse(JSON.stringify(ObjShipDetails)); // deepcopy

      insEmbroideryDetails.ITEM_ID       = String(y.sku) + '000000';
      insEmbroideryDetails.ORDER_QTY     = String(Math.abs(Number(y.quantity)));
      insEmbroideryDetails.ASSIGN_GROUP1 = '二次加工なし';
      insEmbroideryDetails.PRICE         = y.price;

      LstSOItemLine.push(insEmbroideryDetails);

      // 商品総額を計算（刺繍）
      SalesTotal += Number(y.price) * Math.abs(Number(y.quantity));
    }
  }

  // 処理対象の "丈上代" のアイテムライン明細(非在庫)を取得し、ラインが存在していたらアイテム明細に "丈上代" を追加
  RetVal = ExecuteSuiteQL(strGetSOLengthUpSQL + LstShipOrderDetail[0][0] + "'");
  data = JSON.parse(RetVal.getContentText());

  Logger.log(data)
  Logger.log(JSON.stringify(data, null, 2));

  if (Number(data.count) > 0) {
    for (const z of data.items) {
      const insLengthUpDetails = JSON.parse(JSON.stringify(ObjShipDetails)); // deepcopy

      insLengthUpDetails.ITEM_ID       = String(z.sku) + '000000';
      insLengthUpDetails.ORDER_QTY     = String(Math.abs(Number(z.quantity)));
      insLengthUpDetails.ASSIGN_GROUP1 = '二次加工なし';
      insLengthUpDetails.PRICE         = z.price;

      LstSOItemLine.push(insLengthUpDetails);

      // 商品総額を計算（丈上代）
      SalesTotal += Number(z.price) * Math.abs(Number(z.quantity));
    }
  }

  // 消費税額を計算
  TaxTotal = ForeignTotal - SalesTotal;

  // 注文概要に消費税額を設定
  InsShip.TAX = String(TaxTotal);

  // 注文概要にアイテムラインを設定
  InsShip.DATA = InsShip.DATA || {}; // 念のため初期化
  InsShip.DATA.INPUTS = LstSOItemLine;

  // デバッグ出力（オプション）
  Logger.log(JSON.stringify(InsShip, null, 2));

  // HMKへ出荷予定送信（ログイン + 送信）
  const retCke = loginLogizard(); // GAS側のログイン関数
  const retVal = SendShipOrder_Bulk(InsShip, retCke); // GAS側の送信関数

  Logger.log('送信結果: ' + JSON.stringify(retVal, null, 2));
  Logger.log('出荷伝票番号: ' + (InsShip.ORDER_SHIP_SLIP || "（未設定）"));
    Logger.log("レスポンス: " + retVal);

  try {
    if (retVal && String(retVal.ERROR_CODE) === "0") {
      const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
      const activeSheet = spreadsheet.getActiveSheet();
      const activeSheetName = activeSheet.getName();
      const rangeName = `荷主出荷NO_${activeSheetName}`;

      Logger.log(`探す名前付き範囲: ${rangeName}`);
      const range = spreadsheet.getRangeByName(rangeName);
      if (!range) {
        throw new Error(`名前付き範囲「${rangeName}」が見つかりません`);
      }

      if (!InsShip.ORDER_SHIP_SLIP) {
        throw new Error("InsShip.ORDER_SHIP_SLIP が未設定です。書き込まずに終了します。");
      }

      range.setValue(InsShip.ORDER_SHIP_SLIP);
      Logger.log('荷主出荷NO に書き込み完了: ' + InsShip.ORDER_SHIP_SLIP);

    } else {
      const errMsg = `ロジザード出荷予定作成に失敗しました。\nERROR_CODE: ${retVal?.ERROR_CODE}\nレスポンス内容: ${JSON.stringify(retVal, null, 2)}`;
      Logger.log(errMsg);

      // アラートを表示（エディタからの手動実行時のみ有効）
      SpreadsheetApp.getUi().alert(errMsg);
    }
  } catch (e) {
    Logger.log('スプレッドシートへの書き込み失敗: ' + e.message);
    Logger.log('詳細: ' + e.stack);
  }


}

