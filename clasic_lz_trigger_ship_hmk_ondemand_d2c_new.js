let strTranId = "Unknown";
//店舗在庫　出荷予定作成
function clasicLzTriggerShipHmkOndemandD2cNew() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking();
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;

  strBaseURL =
    "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql";
  // strBaseURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql";

  strShippingAddressBaseURL =
    "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/salesOrder/";

  strMessageBody = "";
  LimitCount = 1000;
  LstURL = [];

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

  //別途対応注文であるか(忘れないよう注意！)
  let AdditionalFlg = true;

  // #荷主IDのプレフィックス
  // const strSlipPrefix = "bat_addodr_"

  // 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const timezone = Session.getScriptTimeZone();
  const strToday = Utilities.formatDate(
    today,
    Session.getScriptTimeZone(),
    "yyyyMMdd",
  );
  const strYesterday = Utilities.formatDate(
    yesterday,
    Session.getScriptTimeZone(),
    "yyyyMMdd",
  );
  const strNow = Utilities.formatDate(
    today,
    Session.getScriptTimeZone(),
    "yyyyMMddHHmmss",
  );
  const strNP = Utilities.formatDate(today, timezone, "yyyyMMddHHmm");
  const strTN = Utilities.formatDate(
    today,
    Session.getScriptTimeZone(),
    "yyMMddHHmm",
  );

  // #刺繍依頼No
  const strEmbKey = "1";
  const strEmbId = strEmbKey + strNP;

  // #刺繍データ
  let LstEmbroidery = [];
  // #刺繍加工明細ファイルのパス
  const strEmbroideryFilePath = "./embroidery_";

  // #丈上データ
  let LstLengthUp = [];
  // #丈上加工明細ファイルのパス
  const strLengthUpFilePath = "./lengthup_";

  // 出荷予定json
  const ObjShipBase = {
    OWNER_ID: "1",
    AREA_ID: "1",
    ORDER_SHIP_SLIP: "移動番号",
    CUST_ID: "1",
    SHIP_DATE: "",
    ORDER_DATE: "",
    TRSP_SFTW_ID: "1",
    DELIVERY_DATE: "",
    DELIVERY_TIME_ZONE_ID: "",
    RESULT_TYP_ID: "",
    PAYMENT_ID: "",
    TRSP_WAY_ID: "",
    TRSP_NAME: "",
    TRSP_COUNTRY_CODE: "JPN",
    TRSP_POSTCODE: "",
    TRSP_PREFECT: "",
    TRSP_ADDR1: "",
    TRSP_ADDR2: "",
    TRSP_ADDR3: "",
    TRSP_PHONE_NUM: "",
    TRSP_FAX_NUM: "",
    TRSP_E_MAIL: "",
    TRSP_COPNY_NAME: "",
    TRSP_POST: "",
    BOX_QTY: "",
    TRSP_PRINT1: "",
    TRSP_PRINT2: "",
    TRSP_PRINT3: "",
    SHIP_STOP_STATUS: "",
    SITE_ORDER_SLIP: "",
    PRIORITY_FLG: "",
    REQUEST_DATE: "",
    REQUEST_TIME: "",
    CLIENT_ID: "",
    POSTAGE: "",
    HANDED_FEE: "",
    TAX: "",
    POINT_USE_PRICE: "",
    POINT_STATUS: "",
    ACQ_POINT: "",
    USE_POINT: "",
    TOTAL_POINT: "",
    COUPON_PRICE: "",
    BUY_PRICE_TOTAL: "",
    PAYMENT_WAY: "",
    CSGR_APP_TYP: "",
    BUYER_NAME: "",
    BUYER_COUNTRY_CODE: "",
    BUYER_POSTAL_CODE: "",
    BUYER_PREFECT: "",
    BUYER_ADDR1: "",
    BUYER_ADDR2: "",
    BUYER_ADDR3: "",
    BUYER_COPNY_NAME: "",
    BUYER_PHONE_NUM: "",
    BUYER_E_MAIL: "",
    CLIENT_COMMENT: "",
    RECEIPT_FLG: "",
    RECEIPT_NAME: "",
    GIFT_FLG: "",
    GIFT_MSG: "",
    TDL_PAPER: "",
    DLV_HEAD_COMMENT: "",
    DLV_FOOT_COMMENT: "",
    DLV_PRT_HEAD1: "",
    DLV_PRT_HEAD2: "",
    AREA_REMARKS: "",
    PICK_PRT_HEAD1: "",
    PICK_PRT_HEAD2: "",
    HEAD_RSV_COL001: "",
    HEAD_RSV_COL002: "",
    HEAD_RSV_COL003: "",
    HEAD_RSV_COL004: "",
    HEAD_RSV_COL005: "",
    HEAD_RSV_COL006: "",
    HEAD_RSV_COL007: "",
    HEAD_RSV_COL008: "",
    HEAD_RSV_COL009: "",
    HEAD_RSV_COL010: "",
    ACTION: "1",
    DATA: {
      INPUTS: [],
    },
  };

  // 出荷予定(明細)json
  const ObjShipDetails = {
    ITEM_ID: "",
    PRT_ITEM_ID: "",
    PRT_ITEM_NAME: "",
    STOCK_KEY1: "",
    PRT_STOCK_KEY1: "",
    PRT_STOCK_KEY1_NAME: "",
    STOCK_KEY2: "",
    PRT_STOCK_KEY2: "",
    PRT_STOCK_KEY2_NAME: "",
    STOCK_KEY3: "",
    PRT_STOCK_KEY3: "",
    PRT_STOCK_KEY3_NAME: "",
    STOCK_KEY4: "",
    PRT_STOCK_KEY4: "",
    PRT_STOCK_KEY4_NAME: "",
    PRT_ITEM_ID2: "",
    GOOD_TYP_ID: "",
    LOT: "",
    ORDER_QTY: "",
    PRT_ORDER_QTY: "",
    PRICE: "",
    DLV_LINE_REMARKS: "",
    DLV_PRT_DTL1: "",
    DLV_PRT_DTL2: "",
    AREA_LINE_REMARKS: "",
    PICK_PRT_DTL1: "",
    PICK_PRT_DTL2: "",
    ASSIGN_GROUP1: "",
    // #D2C出荷のみ
    ASSIGN_GROUP2: "1.国内BtoC",
    ASSIGN_GROUP3: "",
    PACK_PRICE1: "",
    PACK_PRICE2: "",
    PACKING1: "",
    PACKING2: "",
    SITE_SALE_CHG: "",
    ROW_DOWN_PRICE: "",
    ROW_DOWN_DISP: "",
    DTL_RSV_COL001: "",
    DTL_RSV_COL002: "",
    DTL_RSV_COL003: "",
    DTL_RSV_COL004: "",
    DTL_RSV_COL005: "",
    DTL_RSV_COL006: "",
    DTL_RSV_COL007: "",
    DTL_RSV_COL008: "",
    DTL_RSV_COL009: "",
    DTL_RSV_COL010: "",
  };

  // #NetSuite から [注文書] の概要を取得するクエリ
  const strGetSOBaseinfoSQL = `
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
  WHERE Transaction.Id = `;

  // #NetSuite から [注文書] のアイテムライン明細(在庫)を取得するクエリ
  strGetSOItemLineSQL = `
  SELECT
      Transaction.tranId ,
      Transaction.custbody_fb_org_customer_name AS cname ,
    CONCAT(BUILTIN.DF(InventoryNumber.Item),InventoryNumber.InventoryNumber) AS skulot ,
    Item.fullname AS sku,
    Item.displayname AS sku_name ,
    BUILTIN.DF(Item.custitem_fb_item_color) AS sku_color ,
    BUILTIN.DF(custitem_fb_size) AS sku_size ,
    TransactionLine.rate AS price ,
    TransactionLine.location AS locid ,
    BUILTIN.DF(TransactionLine.location) AS locname ,
    InventoryNumber.InventoryNumber ,
    InventoryAssignment.quantity ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_color1) AS color1 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_color2) AS color2 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_color3) AS color3 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_font1) AS font1 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_font2) AS font2 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_font3) AS font3 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_logo1) AS posi1 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_logo2) AS posi2 ,
    BUILTIN.DF(TransactionLine.custcol_fb_name_logo3) AS posi3 ,
    TransactionLine.custcol_fb_name_text1_1 AS text11 ,
    TransactionLine.custcol_fb_name_text1_2 AS text12 ,
    TransactionLine.custcol_fb_name_text1_3 AS text13 ,
    TransactionLine.custcol_fb_name_text2_1 AS text21 ,
    TransactionLine.custcol_fb_name_text2_2 AS text22 ,
    TransactionLine.custcol_fb_name_text2_3 AS text23 ,
    TransactionLine.custcol_fb_name_text3_1 AS text31 ,
    TransactionLine.custcol_fb_name_text3_2 AS text32 ,
    TransactionLine.custcol_fb_name_text3_3 AS text33 ,
    BUILTIN.DF(TransactionLine.custcol_fb_length_up) AS length_up ,
    TransactionLine.custcol_fb_gift_wrapping AS wrap ,
    Transaction.memo ,
    Transaction.custbody_customer_note AS cmemo,
    TransactionLine.id AS transaction_line_id
  FROM InventoryAssignment
  INNER JOIN TransactionLine ON InventoryAssignment.Transaction = TransactionLine.transaction AND inventoryAssignment.Transactionline = TransactionLine.Id
  INNER JOIN InventoryNumber ON InventoryAssignment.InventoryNumber = InventoryNumber.Id
  INNER JOIN Transaction ON Transactionline.Transaction = Transaction.id
  INNER JOIN Item ON TransactionLine.Item = Item.Id
  WHERE TransactionLine.Transaction = `;

  //5071XXXX ロゴ刺繍版代 16926
  //5081XXXX ロゴ刺繍代 16925
  //5241XXXX ネーム刺繍代 16922
  //5291XXXX 刻印代1540円 16919
  //5381XXXX 背中刺繍代 16918
  //5401XXXX 540【2着セット】ネーム刺繍代2640円 21323
  //5411XXXX 541【2着セット】ロゴ刺繍代 21324
  //5621XXXX ロゴ版デザイン変更 16911
  //5631XXXX 袖付け替え(片袖)3300円 16910
  //5641XXXX 袖付け替え(両袖)6600円 16909
  //K011XXXX DTF転写代 その他 31216
  //K021XXXX DTF転写代 胸 31217
  //K031XXXX DTF転写代 袖 31218
  //Z011XXXX Z01マイウェアお直し:シャツ着丈詰 26510
  //Z021XXXX Z02マイウェアお直し:シャツ袖丈詰 26511
  //Z031XXXX Z03マイウェアお直し:裾上げ(シングル) 26512
  //Z041XXXX アイコン刺繍代1650円 28414

  // NetSuite から "加工代" のアイテムライン詳細(非在庫)を取得するクエリ
  strGetSOEmbroiderySQL = `
  SELECT
    BUILTIN.DF(TransactionLine.Item) AS sku,
    TransactionLine.rate AS price ,
    TransactionLine.location AS locid ,
    BUILTIN.DF(TransactionLine.location) AS locname ,
    TransactionLine.quantity
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction
  WHERE TransactionLine.Item IN (16909,16910,16911,16918,16919,16921,16922,16925,16926,16918,28414,21323,21324,31216,31217,31218,26510,26511,26512) AND Transaction.Id = `;

  //5251XXXX 裾上げ代990円 16921
  //5681XXXX 丈上げ代 16928
  //NetSuite から "丈上代" のアイテムライン詳細(非在庫)を取得するクエリ
  strGetSOLengthUpSQL = `
SELECT
	BUILTIN.DF(TransactionLine.Item) AS sku,
	TransactionLine.rate AS price ,
	TransactionLine.location AS locid ,
	BUILTIN.DF(TransactionLine.location) AS locname ,
	TransactionLine.quantity
FROM Transaction
INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction
WHERE TransactionLine.Item IN (16921,16928) AND Transaction.Id = `;

  //NetSuite から "クーポン割引" のアイテムライン明細を取得するクエリ
  strGetSOCouponSQL = `
SELECT
    foreignamount AS coupon
FROM Transaction
INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction
WHERE accountinglinetype = 'DISCOUNT' AND custcol_fb_item_id = 'クーポン割引' AND Transaction.Id = `;

  //NetSuite から "ポイント割引" のアイテムライン明細を取得するクエリ
  strGetSOPointSQL = `
SELECT
    foreignamount AS point
FROM Transaction
INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction
WHERE accountinglinetype = 'DISCOUNT' AND custcol_fb_item_id = 'ポイント割引' AND Transaction.Id = `;

  //5221XXXX 送料① 16924
  //5231XXXX 送料② 16923
  //5471XXXX 送料③ 29915
  //NetSuite から "送料" のアイテムライン明細を取得するクエリ
  strGetSOPostageSQL = `
SELECT
    foreignamount AS postage
FROM Transaction
INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction
WHERE TransactionLine.Item IN (16923,16924,29915) AND Transaction.Id = `;

  function ExecuteShipOrder(soid, strTranId) {
    //会計総額(税込)
    let ForeignTotal = 0;
    //会計総額(税抜)
    let SalesTotal = 0;
    //消費税額
    let TaxTotal = 0;

    //初期化
    let InsShip = JSON.parse(JSON.stringify(ObjShipBase));

    //注文書のアイテム明細
    let LstSOItemLine = [];

    let AddrData = null;
    //配送先住所情報を取得
    let RetAddr = ExecuteGetNS(
      strShippingAddressBaseURL + String(soid) + "/shippingAddress",
    );
    const statusCode = RetAddr.getResponseCode();
    if (statusCode === 200) {
      Logger.log("成功");

      AddrData = JSON.parse(RetAddr.getContentText());
      Logger.log(AddrData);
      Logger.log(JSON.stringify(AddrData, null, 2)); // 整形表示

      Logger.log("郵便番号: " + AddrData.zip);
      Logger.log("都道府県: " + AddrData.state);
      Logger.log("市区町村: " + AddrData.city);
      // Logger.log(AddrData.addr1);  // コメントアウトされてた行
      Logger.log("電話番号: " + AddrData.addrPhone);
      Logger.log("宛名: " + AddrData.addressee);
    } else {
      Logger.log("失敗: ステータスコード " + statusCode);
      Logger.log(response.getContentText());
      return null;
    }

    // #処理対象の [注文書] の概要を取得
    // RetVal = ExecuteSuiteQL(strGetSOBaseinfoSQL + String(soid),0)
    // data = JSON.parse(RetVal.text)
    // Logger.log(data)
    // Logger.log(JSON.stringify(data, null, 2));

    RetVal = ExecuteSuiteQL(strGetSOBaseinfoSQL + String(soid), 0);
    Logger.log("RetVal: " + RetVal);
    text = RetVal.getContentText();
    Logger.log("RetVal.getContentText(): " + text);
    data = JSON.parse(text);
    Logger.log(data);

    // 配達日指定
    try {
      const rawDate = data.items[0].sdate;
      InsShip["DELIVERY_DATE"] = rawDate
        ? String(rawDate).replace(/\//g, "")
        : null;
    } catch (e) {
      InsShip["DELIVERY_DATE"] = null;
    }

    // 配送時間帯指定
    try {
      const item = data.items[0];
      const shipper = String(item.shipper);
      const stime = String(item.stime);

      if (shipper === "1") {
        if (stime === "1") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "2";
        } else if (stime === "4") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "3";
        } else if (stime === "5") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "4";
        } else if (stime === "6") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "5";
        } else if (stime === "7") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "6";
        } else if (stime === "8") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "8";
        } else {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "1";
        }
      } else if (shipper === "8") {
        if (stime === "110") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "2";
        } else if (stime === "112") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "3";
        } else if (stime === "114") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "4";
        } else if (stime === "116") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "5";
        } else if (stime === "118") {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "6";
        } else {
          InsShip["DELIVERY_TIME_ZONE_ID"] = "1";
        }
      } else {
        InsShip["DELIVERY_TIME_ZONE_ID"] = "1";
      }
    } catch (e) {
      InsShip["DELIVERY_TIME_ZONE_ID"] = "1";
    }

    // 配送業者の指定 (shipper=1ならヤマト / shipper=8なら福山)
    try {
      const item = data.items[0];
      const shipper = String(item.shipper);

      if (shipper === "1") {
        InsShip["TRSP_SFTW_ID"] = "1"; // ヤマト
      } else if (shipper === "8") {
        InsShip["TRSP_SFTW_ID"] = "12"; // 福山
      } else {
        InsShip["TRSP_SFTW_ID"] = "1";
      }
    } catch (e) {
      InsShip["TRSP_SFTW_ID"] = "1";
    }

    // 納品書金額表示オプションを見て金額表示の有無を分岐
    const dp = String(data.items[0].dp);

    if (dp === "T") {
      InsShip["GIFT_FLG"] = "0";
    } else if (dp === "F") {
      InsShip["GIFT_FLG"] = "1";
    } else {
      InsShip["GIFT_FLG"] = "0";
    }

    // 荷送人指定オプションを見て送り状の荷送人名を分岐
    try {
      const ct = parseInt(data.items[0].ct, 10);

      if (ct === 1) {
        InsShip["CSGR_APP_TYP"] = "01";
      } else if (ct === 3) {
        InsShip["CSGR_APP_TYP"] = "03";
      } else {
        InsShip["CSGR_APP_TYP"] = "01";
      }
    } catch (e) {
      InsShip["CSGR_APP_TYP"] = "01";
    }

    // 購入者住所の指定
    let baddress = data.items[0].baddress;
    baddress = baddress.replace(/ /g, "\n").replace(/\r\n/g, "\n");
    Logger.log(baddress);

    const LstBAddr = baddress.split("\n");
    Logger.log(LstBAddr);

    InsShip["BUYER_POSTAL_CODE"] = String(LstBAddr[1] || "");
    InsShip["BUYER_PREFECT"] = String(LstBAddr[2] || "");
    InsShip["BUYER_ADDR1"] = String(LstBAddr[3] || "");

    if (LstBAddr.length > 4) {
      InsShip["BUYER_ADDR2"] = String(LstBAddr[4]);
    }
    if (LstBAddr.length > 5) {
      InsShip["BUYER_ADDR3"] = String(LstBAddr[5]);
    }

    //  購入者電話番号の指定
    InsShip["BUYER_PHONE_NUM"] = data["items"][0]["bphone"].replace("+81", "0");

    // 購入者メールアドレスの指定
    InsShip["BUYER_E_MAIL"] = data["items"][0]["bmail"];

    // 注文概要の指定
    // InsShip["ORDER_SHIP_SLIP"] = strSlipPrefix + String(data.items[0].tname);
    InsShip["HEAD_RSV_COL001"] = String(data.items[0].tname);
    InsShip["BUYER_NAME"] = String(data.items[0].bname);
    InsShip["SHIP_DATE"] = strToday;
    InsShip["ORDER_DATE"] = String(data.items[0].tdate.replace(/\//g, ""));
    InsShip["REQUEST_DATE"] = String(data.items[0].tdate.replace(/\//g, ""));
    InsShip["BUY_PRICE_TOTAL"] = String(data.items[0].salestotal);

    // 会計総額(税込)を計算
    ForeignTotal = parseInt(data.items[0].salestotal, 10);
    InsShip["PAYMENT_WAY"] = String(data.items[0].pway);

    // bmail が存在する場合のみセット
    try {
      InsShip["TRSP_E_MAIL"] = String(data.items[0].bmail);
    } catch (e) {
      // 何もしない
    }

    // 出荷先住所の指定
    InsShip["TRSP_NAME"] = AddrData["addressee"];
    InsShip["TRSP_POSTCODE"] = AddrData["zip"];
    InsShip["TRSP_PREFECT"] = AddrData["state"];
    InsShip["TRSP_ADDR1"] = AddrData["city"];

    // addr1 が存在する場合のみ代入
    if (AddrData["addr1"] !== undefined) {
      InsShip["TRSP_ADDR2"] = AddrData["addr1"];
    }

    // 電話番号の +81 を 0 に置き換え
    InsShip["TRSP_PHONE_NUM"] = AddrData["addrPhone"].replace("+81", "0");

    // 処理対象の "クーポン割引" の概要を取得してセット
    RetVal = ExecuteSuiteQL(strGetSOCouponSQL + String(soid), 0);
    text = RetVal.getContentText();
    data = JSON.parse(text);
    Logger.log(data);
    Logger.log(JSON.stringify(data, null, 2));

    if (data.totalResults === 0) {
      InsShip["COUPON_PRICE"] = "0";
    } else {
      Logger.log(String(Math.abs(parseInt(data.items[0].coupon, 10))));
      InsShip["COUPON_PRICE"] = String(
        Math.abs(parseInt(data.items[0].coupon, 10)),
      );
      SalesTotal -= parseInt(data.items[0].coupon, 10);
    }

    // 処理対象の "ポイント割引" の概要を取得してセット
    RetVal = ExecuteSuiteQL(strGetSOPointSQL + String(soid), 0);
    data = JSON.parse(RetVal.getContentText());

    Logger.log(data);
    Logger.log(JSON.stringify(data, null, 2));

    if (data.totalResults === 0) {
      InsShip["POINT_USE_PRICE"] = "0";
    } else {
      Logger.log(String(data.items[0].point));
      InsShip["POINT_USE_PRICE"] = String(
        Math.abs(parseInt(data.items[0].point, 10)),
      );

      // 会計総額を計算（ポイント割引）
      SalesTotal -= parseInt(data.items[0].point, 10);
    }

    // 処理対象の "送料" の概要を取得してセット
    RetVal = ExecuteSuiteQL(strGetSOPostageSQL + String(soid), 0);
    data = JSON.parse(RetVal.getContentText());

    Logger.log(data);
    Logger.log(JSON.stringify(data, null, 2));

    if (data.totalResults === 0) {
      InsShip["POSTAGE"] = "0";
    } else {
      Logger.log(String(Math.abs(parseInt(data.items[0].postage, 10))));
      InsShip["POSTAGE"] = String(
        Math.abs(parseInt(data.items[0].postage, 10)),
      );

      // 会計総額を計算（送料）
      SalesTotal -= parseInt(data.items[0].postage, 10);
    }

    // 処理対象の [注文書] のアイテムライン明細(在庫)を取得
    RetVal = ExecuteSuiteQL(strGetSOItemLineSQL + String(soid), 0);
    data = JSON.parse(RetVal.getContentText());
    Logger.log("Data1");
    Logger.log(JSON.stringify(data, null, 2));
    ObjectCount = parseInt(data.totalResults, 10);

    // スプリットした URL の一覧を取得

    // i1
    for (let i1 = 0; i1 < Math.ceil(ObjectCount / LimitCount); i1++) {
      const url =
        strBaseURL + "?limit=" + LimitCount + "&offset=" + i1 * LimitCount;
      Logger.log(url);
      LstURL.push(url);
    }

    // i2
    for (let i2 = 0; i2 < LstURL.length; i2++) {
      const url = LstURL[i2];
      const RetVal = ExecuteSuiteQLWithPagination(
        strGetSOItemLineSQL + soid,
        url,
      );
      data = JSON.parse(RetVal.getContentText());
      Utilities.sleep(500);
      Logger.log(JSON.stringify(data, null, 2));
    }

    strTranId = (data && data.items && data.items.length > 0)
      ? data.items[0].tranid
      : "Unknown";
    Logger.log("取得した注文番号(strTranId): " + strTranId);

    // x
    // --- ループの直前（1. payloadの作成） ---
    const itemsForApi = data.items.map(function(x) {
      // 1. 刺繍データの判定（文字が入っている時だけセット）
      let embData = null;
      if (x.text11 && String(x.text11).trim() !== "") {
        // 💄 ここからが「通常配送コード」を引用したロゴ判定よ！
        let type1 = 1; // デフォルトはネーム（1）
        // text12 または text13 に「★」が含まれていたらロゴ（2）にする
        // ※通常配送の case 2, 3 をカバーするわ
        if ((x.text12 && x.text12.indexOf('★') !== -1) || 
            (x.text13 && x.text13.indexOf('★') !== -1)) {
          type1 = 2;
          Logger.log("🚀 ロゴ検知（★あり）: type1を2に設定したわ [SKU:" + x.skulot + "]");
        // embData = {
        //   type1: x.type1 || 1,
        //   text1: x.text11
        // };
      }
      // もしポジション名に「アイコン」が入っていたらアイコン（4）にする
        else if (x.posi1 && x.posi1.indexOf('アイコン') !== -1) {
          type1 = 4;
          Logger.log("🚀 アイコン検知: type1を4に設定したわ [SKU:" + x.skulot + "]");
        }

        embData = {
          type1: type1, // 判定した数値をセット！
          text1: x.text11
        };
      }

      // 2. 丈上げデータの判定（文字が入っている時だけセット）
      let luData = null;
      if (x.length_up && String(x.length_up).trim() !== "") {
        luData = {
          has_it: true,
          value: x.length_up
        };
      }

      return {
        transaction_line_id: x.transaction_line_id || 0,
        sku_lot: x.skulot,
        quantity: Math.abs(parseInt(x.quantity, 10)),
        embroidery_data: embData, // 💄 中身がなければ null が飛ぶわ
        lengthup_data: luData     // 💄 中身がなければ null が飛ぶわ

      };
    });

    const payload = {
      transaction_id: TargetNSorder, // NetSuite内部ID
      tran_id: strTranId,
      items: itemsForApi
    };

    // 💄 ここよ！ここにブチ込むのよ！
    Logger.log("--- PHP APIに投げる直前のpayload確認 ---");
    Logger.log(JSON.stringify(payload, null, 2));

    const apiResponse = callProcessingApi(payload);
    // ★ここに追加！！！
    const embroideryInstruction = apiResponse.instructions.find(i => i.type === "embroidery");
    const lengthupInstruction   = apiResponse.instructions.find(i => i.type === "lengthup");

    if (!apiResponse || !apiResponse.order_ship_slip) {
      throw new Error("PHP APIからの採番に失敗したわ。処理を中断するわよ。");
    }
    //ループ開始
    for (let i = 0; i < data.items.length; i++) {
      const x = data.items[i];

      // TempEmb = [];
      // TempLU = [];

      const InsShipDetails = JSON.parse(JSON.stringify(ObjShipDetails));

      // 商品CD、数量、単価のセット
      InsShipDetails["ITEM_ID"] = x.skulot;
      InsShipDetails["ORDER_QTY"] = String(Math.abs(parseInt(x.quantity, 10)));
      InsShipDetails["PRICE"] = x.price;

      // 加工があるかどうかの判定
      const hasProcessing = "text11" in x || "length_up" in x;
      // ロジザード側の「二次加工あり/なし」のフラグ立て
      InsShipDetails["ASSIGN_GROUP1"] = hasProcessing
        ? "二次加工あり"
        : "二次加工なし";
      // もし加工があるなら、PHPがくれた「荷主出荷NO」を明細にも紐付けておくわ
      if (hasProcessing && apiResponse) {
          // 全体のヘッダーと同じ番号をセットすることで、ロジザード内で紐付くようになるの
          InsShipDetails["ORDER_SHIP_SLIP"] = apiResponse.order_ship_slip;
      }

      InsShipDetails["ASSIGN_GROUP3"] =
        AdditionalFlg === true ? "別途対応分" : "非別途対応分";

      if ("wrap" in x) {
        InsShipDetails["PICK_PRT_DTL2"] = x.wrap;
      }

      // 商品のアイテム明細に追加
      LstSOItemLine.push(InsShipDetails);
      Logger.log(LstSOItemLine);

      // 商品総額に加算
      SalesTotal += parseInt(x.price, 10) * Math.abs(parseInt(x.quantity, 10));

      // 刺繍と思われる Key があればリストを生成
      if ("text11" in x) {
        Logger.log(x.text11);
        const processId = (apiResponse && embroideryInstruction ? embroideryInstruction.id : strEmbId)
                    ? embroideryInstruction ? embroideryInstruction.id : strEmbId
                    : strEmbId; // 万が一の予備

        const TempEmb = [];
        TempEmb.push(strEmbKey);
        TempEmb.push(processId);
        TempEmb.push(x.tranid.slice(-6));
        TempEmb.push(x.cname);
        TempEmb.push("-"); // NetSuiteにはname02 は存在しないため
        TempEmb.push(x.skulot);
        TempEmb.push(x.sku_name);
        TempEmb.push(x.sku_color);
        TempEmb.push(x.sku_size);
        TempEmb.push(String(Math.abs(parseInt(x.quantity, 10))));

        try {
          TempEmb.push(x.text11);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text21);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text31);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.posi1);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.color1);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.font1);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text12);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text22);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text32);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.posi2);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.color2);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.font2);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text13);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text23);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.text33);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.posi3);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.color3);
        } catch (e) {
          TempEmb.push("");
        }
        try {
          TempEmb.push(x.font3);
        } catch (e) {
          TempEmb.push("");
        }

        if ("memo" in x && "cmemo" in x) {
          TempEmb.push(
            x.memo.replace(/\r?\n/g, " ") +
              " " +
              x.cmemo.replace(/\r?\n/g, " "),
          );
        } else if ("memo" in x && !("cmemo" in x)) {
          TempEmb.push(x.memo.replace(/\r?\n/g, " "));
        } else if (!("memo" in x) && "cmemo" in x) {
          TempEmb.push(x.cmemo.replace(/\r?\n/g, " "));
        } else {
          TempEmb.push("-");
        }

        LstEmbroidery.push(TempEmb);
      }

      // 丈上と思われる Key があればリストを生成
      if ("length_up" in x) {
        Logger.log(x.length_up);
        const processId = (apiResponse && lengthupInstruction ? lengthupInstruction.id : strEmbId)
                    ? lengthupInstruction ? lengthupInstruction.id : strEmbId
                    : strEmbId;

        const TempLU = [];

        TempLU.push(strEmbKey);
        TempLU.push(processId);
        TempLU.push(x.tranid.slice(-6));
        TempLU.push(x.cname);
        TempLU.push("-"); // name02は存在しないため
        TempLU.push(x.skulot);
        TempLU.push(x.sku_name);
        TempLU.push(x.sku_color);
        TempLU.push(x.sku_size);
        TempLU.push(String(Math.abs(parseInt(x.quantity, 10))));

        TempLU.push(x.length_up);

        // 空欄を追加（刺繍項目相当のプレースホルダーとして13個）
        TempLU.push(""); // text21
        TempLU.push(""); // text31
        TempLU.push(""); // posi1
        TempLU.push(""); // color1
        TempLU.push(""); // font1
        TempLU.push(""); // text12
        TempLU.push(""); // text22
        TempLU.push(""); // text32
        TempLU.push(""); // posi2
        TempLU.push(""); // color2
        TempLU.push(""); // font2
        TempLU.push(""); // text13
        TempLU.push(""); // text23
        TempLU.push(""); // text33
        TempLU.push(""); // posi3
        TempLU.push(""); // color3
        TempLU.push(""); // font3

        // メモと cmemo の処理（改行をスペースに変換）
        const hasMemo = "memo" in x;
        const hasCMemo = "cmemo" in x;
        const memoText = hasMemo ? x.memo.replace(/\r?\n/g, " ") : "";
        const cmemoText = hasCMemo ? x.cmemo.replace(/\r?\n/g, " ") : "";

        if (hasMemo && hasCMemo) {
          TempLU.push(memoText + " " + cmemoText);
        } else if (hasMemo) {
          TempLU.push(memoText);
        } else if (hasCMemo) {
          TempLU.push(cmemoText);
        } else {
          TempLU.push("-");
        }

        LstLengthUp.push(TempLU);
      }
    }

    // 処理対象の "刺繍代" のアイテムライン明細(非在庫)を取得し、存在すれば追加
    RetVal = ExecuteSuiteQL(strGetSOEmbroiderySQL + String(soid), 0);
    data = JSON.parse(RetVal.getContentText());

    Logger.log(JSON.stringify(data, null, 2));

    if (parseInt(data.count, 10) > 0) {
      for (let i = 0; i < data.items.length; i++) {
        const x = data.items[i];
        const InsEmbroideryDetails = JSON.parse(JSON.stringify(ObjShipDetails));

        // ITEM_ID にロットがないため "000000" を付加
        InsEmbroideryDetails["ITEM_ID"] = String(x.sku) + "000000";
        InsEmbroideryDetails["ORDER_QTY"] = String(
          Math.abs(parseInt(x.quantity, 10)),
        );
        InsEmbroideryDetails["ASSIGN_GROUP1"] = "二次加工なし";

        // 引当抽出グループ３をセット
        if (AdditionalFlg === true) {
          InsEmbroideryDetails["ASSIGN_GROUP3"] = "別途対応分";
        } else {
          InsEmbroideryDetails["ASSIGN_GROUP3"] = "非別途対応分";
        }

        InsEmbroideryDetails["PRICE"] = x.price;

        // アイテム明細リストに追加
        InsEmbroideryDetails["PRICE"] = x.price;
        LstSOItemLine.push(InsEmbroideryDetails);

        // 商品総額に加算（刺繍）
        SalesTotal +=
          parseInt(x.price, 10) * Math.abs(parseInt(x.quantity, 10));
      }
    } else {
      // データが0件の場合の処理（pass相当、何もしない）
    }

    // 処理対象の "丈上代" のアイテムライン明細(非在庫)を取得し、存在すれば追加
    RetVal = ExecuteSuiteQL(strGetSOLengthUpSQL + String(soid), 0);
    data = JSON.parse(RetVal.getContentText());

    Logger.log(JSON.stringify(data, null, 2));

    if (parseInt(data.count, 10) > 0) {
      for (let i = 0; i < data.items.length; i++) {
        const x = data.items[i];

        const InsLengthUpDetails = JSON.parse(JSON.stringify(ObjShipDetails));

        // ロットが存在しないため "000000" を付与
        InsLengthUpDetails["ITEM_ID"] = String(x.sku) + "000000";
        InsLengthUpDetails["ORDER_QTY"] = String(
          Math.abs(parseInt(x.quantity, 10)),
        );
        InsLengthUpDetails["ASSIGN_GROUP1"] = "二次加工なし";

        // 引当抽出グループ３のセット
        if (AdditionalFlg === true) {
          InsLengthUpDetails["ASSIGN_GROUP3"] = "別途対応分";
        } else {
          InsLengthUpDetails["ASSIGN_GROUP3"] = "非別途対応分";
        }

        InsLengthUpDetails["PRICE"] = x["price"];
        // アイテム明細に追加
        LstSOItemLine.push(InsLengthUpDetails);

        // 商品総額を加算（丈上代）
        SalesTotal +=
          parseInt(x.price, 10) * Math.abs(parseInt(x.quantity, 10));
      }
    } else {
      // 件数ゼロ時は特に何もしない（pass相当）
    }

    // 消費税額を計算
    TaxTotal = ForeignTotal - SalesTotal;

    Logger.log(ForeignTotal);
    Logger.log(SalesTotal);
    Logger.log(TaxTotal);

    // 注文概要に消費税額を設定
    InsShip["TAX"] = String(TaxTotal);
    InsShip["DATA"]["INPUTS"] = LstSOItemLine;
    return InsShip;
  }

  // ファンクションを使って出荷JSONを生成
  const SendData = ExecuteShipOrder(TargetNSorder, strTranId);
  Logger.log(JSON.stringify(SendData, null, 2));
  InsShip = SendData;

  // 送信済みの InsShip をログ出力
  Logger.log("InsShip 内容: " + JSON.stringify(InsShip, null, 2));
  // HMKへ出荷予定送信（ログイン + 送信）
  const retCke = loginLogizard(); // GAS側のログイン関数
  const retVal = SendShipOrder_Bulk(InsShip, retCke); // GAS側の送信関数

  Logger.log("送信結果: " + JSON.stringify(retVal, null, 2));
  Logger.log("レスポンス: " + retVal);

  // // 仮に送信成功したとみなすモックレスポンス
  // const retVal = {
  //   ERROR_CODE: "0",
  //   MESSAGE: "送信成功（モック）",
  //   DATA: {
  //     shipment_id: "SH123456789"
  //   }
  // };

  // Logger.log('モック送信結果: ' + JSON.stringify(retVal, null, 2));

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
        throw new Error(
          "InsShip.ORDER_SHIP_SLIP が未設定です。書き込まずに終了します。",
        );
      }

      range.setValue(InsShip.ORDER_SHIP_SLIP);
      Logger.log("荷主出荷NO に書き込み完了: " + InsShip.ORDER_SHIP_SLIP);

      // 刺繍加工明細をスプレッドシート or ファイルに出力
      //UTF　出力されている文字コードがcp932（shift-jis＋拡張文字コードが含まれている）
      if (LstEmbroidery.length > 0) {
        LstEmbroidery.unshift([
          "KEY",
          "加工NO",
          "注文NO",
          "名前１",
          "名前２",
          "SKU（商品CD）",
          "商品名",
          "カラー",
          "サイズ",
          "発行枚数",
          "テキスト１（刺繍１）",
          "テキスト２（刺繍１）",
          "テキスト３（刺繍１）",
          "位置（刺繍１）",
          "カラー（刺繍１）",
          "フォント（刺繍１）",
          "テキスト１（刺繍２）",
          "テキスト２（刺繍２）",
          "テキスト３（刺繍２）",
          "位置（刺繍２）",
          "カラー（刺繍２）",
          "フォント（刺繍２）",
          "テキスト１（刺繍３）",
          "テキスト２（刺繍３）",
          "テキスト３（刺繍３）",
          "位置（刺繍３）",
          "カラー（刺繍３）",
          "フォント（刺繍３）",
          "納期・備考",
        ]);

        const fileName = strEmbroideryFilePath + LstEmbroidery[1][2] + ".csv";
        const csvContent = LstEmbroidery.map((row) =>
          row
            .map((col) => {
              const safeStr =
                col == null ? "" : String(col).replace(/"/g, '""');
              return safeStr.includes(",") ||
                safeStr.includes('"') ||
                safeStr.includes("\n")
                ? `"${safeStr}"`
                : safeStr;
            })
            .join(","),
        ).join("\r\n");
        const blob = Utilities.newBlob(
          "",
          MimeType.CSV,
          fileName,
        ).setDataFromString(csvContent, "MS932");

        const file = DriveApp.createFile(blob);
        const url = file.getUrl();

        showDownloadDialogName("刺繍加工明細", url);
      }

      // 丈上加工明細をスプレッドシート or ファイルに出力
      //UTF　出力されている文字コードがcp932（shift-jis＋拡張文字コードが含まれている）
      if (LstLengthUp.length > 0) {
        LstLengthUp.unshift([
          "KEY",
          "加工NO",
          "注文NO",
          "名前１",
          "名前２",
          "SKU（商品CD）",
          "商品名",
          "カラー",
          "サイズ",
          "発行枚数",
          "テキスト１（刺繍１）",
          "テキスト２（刺繍１）",
          "テキスト３（刺繍１）",
          "位置（刺繍１）",
          "カラー（刺繍１）",
          "フォント（刺繍１）",
          "テキスト１（刺繍２）",
          "テキスト２（刺繍２）",
          "テキスト３（刺繍２）",
          "位置（刺繍２）",
          "カラー（刺繍２）",
          "フォント（刺繍２）",
          "テキスト１（刺繍３）",
          "テキスト２（刺繍３）",
          "テキスト３（刺繍３）",
          "位置（刺繍３）",
          "カラー（刺繍３）",
          "フォント（刺繍３）",
          "納期・備考",
        ]);

        const fileName = strLengthUpFilePath + LstLengthUp[1][2] + ".csv";

        const csvContent = LstLengthUp.map((row) =>
          row
            .map((col) => {
              const safeStr =
                col == null ? "" : String(col).replace(/"/g, '""');
              return safeStr.includes(",") ||
                safeStr.includes('"') ||
                safeStr.includes("\n")
                ? `"${safeStr}"`
                : safeStr;
            })
            .join(","),
        ).join("\r\n");

        // MS932（Shift_JIS）でBlob作成して保存
        const blob = Utilities.newBlob(
          "",
          MimeType.CSV,
          fileName,
        ).setDataFromString(csvContent, "MS932");

        const file = DriveApp.createFile(blob);
        const url = file.getUrl();

        showDownloadDialogLength("丈上加工明細", url);
      }
    } else {
      const errMsg = `ロジザード出荷予定作成に失敗しました。\nERROR_CODE: ${retVal?.ERROR_CODE}\nレスポンス内容: ${JSON.stringify(retVal, null, 2)}`;
      Logger.log(errMsg);

      // アラートを表示（エディタからの手動実行時のみ有効）
      SpreadsheetApp.getUi().alert(errMsg);
    }
  } catch (e) {
    Logger.log("スプレッドシートへの書き込み失敗: " + e.message);
    Logger.log("詳細: " + e.stack);
  }
}

function showDownloadDialogName(title, downloadUrl) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const sheetName = sheet.getName(); // 現在のシート名を取得
    const rangeName = `CSV刺繍加工_${sheetName}`; // 対応する名前付き範囲

    const namedRange =
      SpreadsheetApp.getActiveSpreadsheet().getRangeByName(rangeName);
    if (!namedRange)
      throw new Error(`名前付き範囲 '${rangeName}' が見つかりません`);

    namedRange.setFormula(
      `=HYPERLINK("${downloadUrl}", "${title} をダウンロード")`,
    );
    Logger.log(`'${rangeName}' にリンクを書き込みました: ${downloadUrl}`);
  } catch (err) {
    Logger.log("セルへの書き込みにも失敗しました: " + err.message);
  }
}

function showDownloadDialogLength(title, downloadUrl) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const sheetName = sheet.getName(); // 現在のシート名を取得
    const rangeName = `CSV丈上げ_${sheetName}`; // 対応する名前付き範囲

    const namedRange =
      SpreadsheetApp.getActiveSpreadsheet().getRangeByName(rangeName);
    if (!namedRange)
      throw new Error(`名前付き範囲 '${rangeName}' が見つかりません`);

    namedRange.setFormula(
      `=HYPERLINK("${downloadUrl}", "${title} をダウンロード")`,
    );
    Logger.log(`'${rangeName}' にリンクを書き込みました: ${downloadUrl}`);
  } catch (err) {
    Logger.log("セルへの書き込みにも失敗しました: " + err.message);
  }
}

/**
 * PHP側のAPIを叩いて採番結果をもらってくる関数
 * 必ず他の関数の外側に独立させて書きなさい！
 */
function callProcessingApi(payload) {
  Logger.log("🚀 PHP API呼び出し開始: " + JSON.stringify(payload));

  // // 1. 本番（STG）環境のベースURL
  // const baseUrl = "https://ns-relay.clasic-stg.jp";

  // // 2. エンドポイントを結合（/api/ が重複しないように注意！）
  // const apiUrl = baseUrl + "/api/processing/special-shipment";

  // // 3. トークン（config.phpに書いてあったあの文字列ね！）
  // const token = "NMMQDnZlaTQGGi7oHLeb6VtJ6qwEdvVxWJF6QzJw";

  const tunnelUrl = "https://annie-relax-officer-foreign.trycloudflare.com";
  const apiUrl = tunnelUrl + "/api/processing/special-shipment";
  const token = "ここにSanctumトークン";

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
    Logger.log("📡 ステータスコード: " + response.getResponseCode());
    Logger.log("📝 レスポンス内容: " + response.getContentText());
    const resText = response.getContentText();
    Logger.log("📥 PHPからのレスポンス: " + resText);
    // 【ここが重要！】
    Logger.log("📢 --- PHPからの生データここから ---");
    Logger.log(resText);
    Logger.log("📢 --- PHPからの生データここまで ---");

    const resJson = JSON.parse(resText);
    if (resJson.status === "success") {
      return resJson;
    } else {
      Logger.log(
        "❌ APIエラー（status不一致）: " + (resJson.message || "不明なエラー"),
      );
      return null;
    }
  } catch (e) {
    Logger.log("❌ 通信そのものに失敗したわよ: " + e.message);
    return null;
  }
}
