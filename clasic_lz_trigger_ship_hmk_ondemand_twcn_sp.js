//中国天猫
function clasicLzTriggerShipHmkOndemandTwcnSp() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;
  
  //本場環境
  strBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"
  strShippingAddressBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/salesOrder/"
  strItemShipBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/itemFulfillment/"
  //SB環境
  //strBaseURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql"
  //strShippingAddressBaseURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/record/v1/salesOrder/"
  //strItemShipBaseURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/record/v1/itemFulfillment/"
  // strChannel = """//api-test"""

  

  //strChannel = """//notify_lz_new_ship"""

  let strMessageBody = ""
  let LimitCount = 1000
  let LstURL = []

  //対象の [注文書] 番号 内部ID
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

  // 名前付き範囲の取得
  const rangeName = `刺繍対象_${sheetName}`;
  Logger.log("探す名前付き範囲: " + rangeName);

  const embroideryRange = ss.getRangeByName(rangeName);
  if (!embroideryRange) {
    throw new Error(`名前付き範囲『${rangeName}』が見つかりません。対象のセルに入力してください。`);
  }

  //ギフトボックスNO
  const giftNoRange = ss.getRangeByName(`ギフトボックスNo_${sheetName}`);
  if (!giftNoRange) {
    throw new Error(`名前付き範囲「ギフトボックスNo_${sheetName}」が見つかりません`);
  }

  const giftBoxNoValue = String(giftNoRange.getValue()).trim(); // 空白対策で文字列化＋trim
  Logger.log(`取得したギフトボックスNoセルの値: ${giftBoxNoValue}`);

  //ギフトボックスサイズ
  const giftSizeRange = ss.getRangeByName(`ギフトボックスサイズ_${sheetName}`);
  if (!giftSizeRange) {
    throw new Error(`名前付き範囲「ギフトボックスサイズ_${sheetName}」が見つかりません`);
  }

  const giftBoxSizeValue = String(giftSizeRange.getValue()).trim(); // 空白対策で文字列化＋trim
  Logger.log(`取得したギフトボックスサイズセルの値: ${giftBoxSizeValue}`);

  // 値を取得して文字列として扱う
  const embroideryRaw = String(embroideryRange.getValue()).trim();
  if (!embroideryRaw) {
    throw new Error(`対象の注文番号をカンマ区切りで入力してください。`);
  }

  // カンマ区切りで配列に変換
  const embroideryTargets = embroideryRaw
    .split(',')
    .map(s => s.trim())
    .filter(s => s.length > 0); // 空文字除去

  Logger.log("刺繍対象一覧: " + JSON.stringify(embroideryTargets));

  //別途対応注文であるか
  let AdditionalFlg = false

  //返却期限
  let ReturnTerm = "45"

  //荷主IDのプレフィックス
  let strSlipPrefix = "bat_addodr_"

  //デフォルトの購入者メールアドレス
  let strBuyerMailAddress = "classico_mail@classicolabcoat.tw"

  // 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24*60*60*1000);
  const timezone = Session.getScriptTimeZone();
  const strToday = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strYesterday = Utilities.formatDate(yesterday, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strNow = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const strNP = Utilities.formatDate(today, timezone, 'yyyyMMddHHmm');
  const strTN = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyMMddHHmm');
  

  // 刺繍依頼No
  const strEmbKey = "1"
  let strEmbId = strEmbKey + strNP

  //刺繍データ
  let LstEmbroidery = []
  //刺繍加工明細ファイルのパス
  let strEmbroideryFilePath = "./embroidery_"

  //丈上データ
  let LstLengthUp = []
  //丈上加工明細ファイルのパス
  let strLengthUpFilePath = "./lengthup_"

  
  // 出荷予定json
  ObjShipBase = {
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
      "HEAD_RSV_COL010": ReturnTerm ,
      "ACTION":"1",
      "DATA": {
          "INPUTS": []
      }
  }

  // 出荷予定(明細)json
  ObjShipDetails = {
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
      "PRICE": "" ,
      "DLV_LINE_REMARKS":"",
      "DLV_PRT_DTL1":"",
      "DLV_PRT_DTL2":"",
      "AREA_LINE_REMARKS":"",
      "PICK_PRT_DTL1":"",
      "PICK_PRT_DTL2":"",
      "ASSIGN_GROUP1":"",
      "ASSIGN_GROUP2":"",
      "ASSIGN_GROUP3":"",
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

  
  //NetSuite から [注文書] の概要を取得するクエリ
  strGetSOBaseinfoSQL = `
  SELECT 
    Transaction.Id AS tid ,
    Transaction.TranId AS tname ,
    Transaction.Trandate AS tdate ,
    Transaction.ForeignTotal AS salestotal ,
    Transaction.custbody_fb_shipper_id AS shipper ,
    Transaction.custbody_fb_ship_date AS sdate , 
    Transaction.custbody_fb_shiptime_id AS stime ,
    Transaction.custbody_ship_consignor_type AS ct ,
    Transaction.custbody_fb_disp_price AS dp ,
    Transaction.custbody_fb_org_customer_name AS bname , 
    Transaction.custbody_fb_org_customer_phone AS bphone ,
    Transaction.custbody_fb_org_customer_email AS bmail ,
    Transaction.custbody_fb_org_customer_address AS baddress ,
    Customer.category AS ccat ,
    Customer.currency AS ccry 
  FROM Transaction 
  INNER JOIN Customer ON Transaction.entity = Customer.id 
  WHERE Transaction.Id = `

  //NetSuite から [注文書] のアイテムライン明細(在庫)を取得するクエリ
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
    Transaction.custbody_customer_note AS cmemo ,
    Transaction.exchangerate 
  FROM InventoryAssignment 
  INNER JOIN TransactionLine ON InventoryAssignment.Transaction = TransactionLine.transaction AND inventoryAssignment.Transactionline = TransactionLine.Id 
  INNER JOIN InventoryNumber ON InventoryAssignment.InventoryNumber = InventoryNumber.Id 
  INNER JOIN Transaction ON Transactionline.Transaction = Transaction.id 
  INNER JOIN Item ON TransactionLine.Item = Item.Id 
  WHERE TransactionLine.Transaction = `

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
  //NetSuite から "加工代" のアイテムライン詳細(非在庫)を取得するクエリ
  strGetSOEmbroiderySQL = `
  SELECT
    BUILTIN.DF(TransactionLine.Item) AS sku, 
    TransactionLine.rate AS price ,
    TransactionLine.location AS locid ,
    BUILTIN.DF(TransactionLine.location) AS locname ,
    TransactionLine.quantity ,
    Transaction.exchangerate 
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE TransactionLine.Item IN (16909,16910,16911,16918,16919,16921,16922,16925,16926,16918,28414,21323,21324,31216,31217,31218,26510,26511,26512) AND Transaction.Id = `

  //5251XXXX 裾上げ代990円 16921
  //5681XXXX 丈上げ代 16928
  //NetSuite から "丈上代" のアイテムライン詳細(非在庫)を取得するクエリ
  strGetSOLengthUpSQL = `
  SELECT
    BUILTIN.DF(TransactionLine.Item) AS sku, 
    TransactionLine.rate AS price ,
    TransactionLine.location AS locid ,
    BUILTIN.DF(TransactionLine.location) AS locname ,
    TransactionLine.quantity ,
    Transaction.exchangerate 
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE TransactionLine.Item IN (16921,16928) AND Transaction.Id = `

  //NetSuite から "クーポン割引" のアイテムライン明細を取得するクエリ
  strGetSOCouponSQL = `
  SELECT 
      foreignamount AS coupon
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE accountinglinetype = 'DISCOUNT' AND custcol_fb_item_id = 'クーポン割引' AND Transaction.Id = `

  //NetSuite から "ポイント割引" のアイテムライン明細を取得するクエリ
  strGetSOPointSQL = `
  SELECT
      foreignamount AS point
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE accountinglinetype = 'DISCOUNT' AND custcol_fb_item_id = 'ポイント割引' AND Transaction.Id = `

  //5221XXXX 送料① 16924
  //5231XXXX 送料② 16923
  //5471XXXX 送料③ 29915
  //NetSuite から "送料" のアイテムライン明細を取得するクエリ
  strGetSOPostageSQL = `
  SELECT
      foreignamount AS postage
  FROM Transaction
  INNER JOIN TransactionLine ON Transaction.Id = TransactionLine.Transaction 
  WHERE TransactionLine.Item IN (16923,16924,29915) AND Transaction.Id = `

  function ExecuteShipOrder(soid){

    //引当抽出グループ２初期化
    let strAssignGroup2 = ""

    //会計総額(税込)
    let ForeignTotal = 0
    //会計総額(税抜)
    let SalesTotal = 0
    //消費税額
    let TaxTotal = 0

    //初期化(参照にならないようdeepcopy使用) インスタンス生成
    const InsShip = JSON.parse(JSON.stringify(ObjShipBase));

    //注文書のアイテム明細
    let LstSOItemLine = []

    // 配送先住所取得
    let  RetAddr = ExecuteGetNS(strShippingAddressBaseURL + TargetNSorder + '/shippingAddress');
    let  AddrData = JSON.parse(RetAddr.getContentText());
    Logger.log(AddrData);
    Logger.log(JSON.stringify(AddrData, null, 2));

    Logger.log(AddrData.zip);
    Logger.log(AddrData.state);
    Logger.log(AddrData.city);
    // Logger.log(AddrData.addr1);
    Logger.log(AddrData.addrPhone);
    Logger.log(AddrData.addressee);

    // 処理対象の [注文書] の概要を取得
    let RetVal = ExecuteSuiteQL(strGetSOBaseinfoSQL + TargetNSorder,0);
    let data = JSON.parse(RetVal.getContentText());
    Logger.log('383行目注文書の概要を取得');
    Logger.log(data);

    // 配達日の指定
    InsShip.DELIVERY_DATE = data.items[0]?.sdate ? data.items[0].sdate.replace(/\//g, '') : '';
    InsShip.DELIVERY_TIME_ZONE_ID = data.items[0]?.stime ? String(data.items[0].stime) : '';

    // 配送業者
    const shipper = String(data.items[0]?.shipper || '');
    InsShip.TRSP_SFTW_ID = (shipper === '8') ? '12' : '1';

    // 配送時間帯
    const stime = String(data.items[0]?.stime || '');
    
    let dtz = '1';
    if (shipper === '1') {
      const map1 = { '1': '2', '4': '3', '5': '4', '6': '5', '7': '6', '8': '8' };
      dtz = map1[stime] || '1';
    } else if (shipper === '8') {
      const map8 = { '110': '2', '112': '3', '114': '4', '116': '5', '118': '6' };
      dtz = map8[stime] || '1';
    }
    InsShip.DELIVERY_TIME_ZONE_ID = dtz;

    // 納品書金額表示オプションを見て金額表示の有無を分岐
    let giftFlg = '0';
    if (String(data.items[0]?.dp || '') === 'F') {
      giftFlg = '1';
    }
    InsShip.GIFT_FLG = giftFlg;


    // 荷送人指定オプションを見て送り状の荷送人名を分岐
    let ctVal = Number(data.items[0]?.ct || 0);
    let csgr = '01';
    if (ctVal === 3) {
      csgr = '03';
    }
    InsShip.CSGR_APP_TYP = csgr;
    // 注文概要の指定
    InsShip.ORDER_SHIP_SLIP = strSlipPrefix + String(data.items[0]?.tname || '');
    Logger.log("荷主出荷NO: " + InsShip.ORDER_SHIP_SLIP);
    InsShip.HEAD_RSV_COL001 = String(data.items[0]?.tname || '');
     Logger.log("InsShip.HEAD_RSV_COL001 : " + InsShip.HEAD_RSV_COL001 );
    InsShip.BUYER_NAME = String(data.items[0]?.bname || '');

    // 「海外TW注文分」以降の文字を抜き出して PICK_PRT_HEAD2 （ピッキング印字ヘッダ２）にセット
    const strHeader = "海外TW注文分";
    const buyerName = String(data.items[0].bname || '');
    const headerIndex = buyerName.indexOf(strHeader);

    let strCartOrderInfo = '';
    if (headerIndex === -1) {
      strCartOrderInfo = buyerName;
    } else {
      strCartOrderInfo = buyerName.substring(headerIndex + strHeader.length);
    }
    InsShip.PICK_PRT_HEAD2 = strCartOrderInfo;
    InsShip.SHIP_DATE = strToday;
    const orderDate = String(data.items[0].tdate || '').replace(/\//g, '');
    InsShip.ORDER_DATE = orderDate;
    InsShip.REQUEST_DATE = orderDate;
    const raw = parseFloat(data.items[0].salestotal || 0);
    InsShip.BUY_PRICE_TOTAL = String(Math.round(raw * 100) / 100);

    // 会計総額(税込)を計算
    // ForeignTotal = 0

    // 通貨コード
    const ccryRaw = parseInt(data.items[0].ccry, 10);
    switch (ccryRaw) {
      case 1:
        InsShip.HEAD_RSV_COL009 = "JPN";
        break;
      case 2:
        InsShip.HEAD_RSV_COL009 = "USD";
        break;
      case 3:
        InsShip.HEAD_RSV_COL009 = "GBP";
        break;
      case 4:
        InsShip.HEAD_RSV_COL009 = "EUR";
        break;
      case 5:
        InsShip.HEAD_RSV_COL009 = "TWD";
        break;
      case 6:
        InsShip.HEAD_RSV_COL009 = "CNY";
        break;
      case 7:
        InsShip.HEAD_RSV_COL009 = "HKD";
        break;
      default:
        InsShip.HEAD_RSV_COL009 = "JPN";
    }

    // #引当抽出グループ２
    // #海外/台湾/D2C/個人
    const ccatRaw =  parseInt(data.items[0].ccat, 10);
    Logger.log('cccatRaw')
    Logger.log(ccatRaw)
    switch (ccatRaw) {
      // 海外/台湾/D2C/個人
      case 33:
        strAssignGroup2 = "3.台湾BtoC";
        break;
      // 海外/台湾/無償提供
      case 40:
        strAssignGroup2 = "3.台湾BtoC";
        break;
      // 海外/台湾/BtB/代理店
      case 36:
        strAssignGroup2 = "4.台湾BtoB";
        break;
      // 海外/中国/D2C/天猫
      case 47:
        strAssignGroup2 = "5.中国BtoC";
        break;
      // 海外/中国/無償提供
      case 39:
        strAssignGroup2 = "5.中国BtoC";
        break;
      // 海外/中国/BtB/代理店  
      case 34:
        strAssignGroup2 = "6.中国BtoB";
        break;
      default:
        strAssignGroup2 = "";
    }

    InsShip['TRSP_E_MAIL'] = String(data['items'][0]['bmail']);

    // 出荷先住所の指定
    InsShip['TRSP_NAME'] = AddrData['addressee'];
    InsShip['TRSP_POSTCODE'] = AddrData['zip'];
    InsShip['TRSP_PREFECT'] = AddrData['state'];
    InsShip['TRSP_ADDR1'] = AddrData['city'];

    InsShip.TRSP_ADDR2 = AddrData.addr1 || '';
    InsShip.TRSP_ADDR3 = AddrData.addr2 || '';
    InsShip.TRSP_PHONE_NUM = (AddrData.addrPhone || '').replace('+81', '0');

    // 処理対象の "クーポン割引" の概要を取得してセット
    RetVal = ExecuteSuiteQL(strGetSOCouponSQL + String(soid), 0);
       Logger.log('524行目クーポン割引');
    Logger.log("RetVal: " + RetVal);
    text = RetVal.getContentText(); 
    Logger.log("RetVal.getContentText(): " + text);
    data = JSON.parse(text);
       Logger.log('528行目クーポン割引');
    Logger.log(data);

    if (data.totalResults === 0) {
      InsShip.COUPON_PRICE = '0';
    } else {
      const coupon = Math.abs(Number(data.items[0].coupon));
      console.log(String(coupon));
      InsShip.COUPON_PRICE = String(coupon);

      // 会計総額を計算（クーポン割引）※現時点では未処理
      // SalesTotal -= 0;
    }

    // 処理対象の "ポイント割引" の概要を取得してセット
    RetVal = ExecuteSuiteQL(strGetSOPointSQL  + String(soid), 0);
    Logger.log("ポイント割引RetVal: " + RetVal);
   
    text = RetVal.getContentText(); 
    Logger.log("RetVal.getContentText(): " + text);
    data = JSON.parse(text);
    Logger.log(data);

    if (data.totalResults === 0) {
      InsShip.POINT_USE_PRICE = '0';
    } else {
      console.log(String(data.items[0].point));
      InsShip.POINT_USE_PRICE = String(data.items[0].point);

      // 会計総額を計算（ポイント割引）※現在は未処理
      // SalesTotal -= 0;
    }

    // 処理対象の "送料" の概要を取得してセット
    RetVal = ExecuteSuiteQL(strGetSOPostageSQL + String(soid), 0);
    Logger.log("送料RetVal: " + RetVal);
    text = RetVal.getContentText(); 
    Logger.log("RetVal.getContentText(): " + text);
    data = JSON.parse(text);
    Logger.log(data);

    if (data.totalResults === 0) {
      InsShip.POSTAGE = '0';
    } else {
      const postage = Math.abs(parseInt(data.items[0].postage, 10));
      console.log(String(postage));
      InsShip.POSTAGE = String(postage);

      // 会計総額を計算（送料）※現在は未処理
      // SalesTotal -= 0;
    }

    // 処理対象の [注文書] のアイテムライン明細(在庫)を取得
    RetVal = ExecuteSuiteQL(strGetSOItemLineSQL + String(soid), 0);
    Logger.log("アイテムライン明細(在庫)を取得 RetVal: " + RetVal);
    text = RetVal.getContentText(); 
    Logger.log("RetVal.getContentText(): " + text);
    data = JSON.parse(text);
    Logger.log(data);
    
    ObjectCount = parseInt(data.totalResults, 10);

    // スプリットした URL の一覧を取得

    // i1
    for (let i1 = 0; i1 < Math.ceil(ObjectCount / LimitCount); i1++) {
      const url = strBaseURL + "?limit=" + LimitCount + "&offset=" + (i1 * LimitCount);
      Logger.log(url);
      LstURL.push(url);
    }

    // i2
    for (let i2 = 0; i2 < LstURL.length; i2++) {
      const url = LstURL[i2];
      Logger.log('i2'); 
      const RetVal = ExecuteSuiteQLWithPagination(strGetSOItemLineSQL + soid, url); 
      const data = JSON.parse(RetVal.getContentText());

      Logger.log(JSON.stringify(data, null, 2)); 
    }

    // x
    for (let i = 0; i < data.items.length; i++) {
      const x = data.items[i];

      TempEmb = []; 
      TempLU = [];  

      const InsShipDetails = JSON.parse(JSON.stringify(ObjShipDetails));

      InsShipDetails["ITEM_ID"] = x.skulot;
      InsShipDetails["ORDER_QTY"] = String(Math.abs(parseInt(x.quantity, 10)));
      const price = parseFloat(x.price || 0);
      const exchangerate = parseFloat(x.exchangerate || 1);
      const result = Math.round((price / exchangerate) * 100) / 100;

      InsShipDetails["PRICE"] = (result % 1 === 0) ? result.toFixed(1) : result.toString();
      // 何らかの加工内容がアイテム明細のオプションに指定されていた場合には ASSIGN_GROUP1 に "二次加工あり" をセットし、加工がなければ "二次加工なし" をセットする
      const hasProcessing = ("text11" in x) || ("length_up" in x) || embroideryTargets.includes(x.sku);
      InsShipDetails["ASSIGN_GROUP1"] = hasProcessing ? "二次加工あり" : "二次加工なし";

      Logger.log('PRICE')
      Logger.log(x.sku)
      Logger.log(InsShipDetails["PRICE"])

      // 出荷区分をセット
      InsShipDetails['ASSIGN_GROUP2'] = strAssignGroup2

      // 引当抽出グループ３をセット
      InsShipDetails["ASSIGN_GROUP3"] = (AdditionalFlg === true) ? "別途対応分" : "非別途対応分";

      // ラッピングに関するマッピング情報がアイテム明細のオプションに指定されていた場合には PICK_PRT_DTL2 にボックス内容をセットする
      if ("wrap" in x) {
        InsShipDetails["PICK_PRT_DTL2"] = x.wrap;
      }

    // ギフトボックスNOがある場合のみ処理
    if (giftBoxNoValue !== "") {
      const itemId = String(InsShipDetails["ITEM_ID"]).trim();
      const giftPrefix = giftBoxNoValue.slice(0, 8);

      if (!itemId.startsWith(giftPrefix)) {
        if (giftBoxSizeValue === "中") {
          InsShipDetails["PACKING2"] = "*No.1(中)";
          InsShipDetails["DTL_RSV_COL006"] = "*No.1(中)";
        } else if (giftBoxSizeValue === "大") {
          InsShipDetails["PACKING2"] = "*No.1(大)";
          InsShipDetails["DTL_RSV_COL006"] = "*No.1(大)";
        } else {
          // ⚠️ アラート表示 + 処理中止
          SpreadsheetApp.getUi().alert("ギフトボックスサイズが未選択または不正です。\n「中」または「大」を選択して、もう一度やり直してください。");
          throw new Error("ギフトボックスサイズ未設定により処理を中断しました。");
        }
      } else {
        Logger.log(`スキップ: ギフトボックス本体 ITEM_ID: ${itemId}`);
      }
    } 





      // 商品のアイテム明細に追加
      LstSOItemLine.push(InsShipDetails)
      
      Logger.log('// 商品のアイテム明細に追加');
      Logger.log(LstSOItemLine);

      // 刺繍と思われる Key があればリストを生成
      if ("text11" in x) {
        Logger.log('// text11');
          Logger.log(x.text11);

          const TempEmb = [];

          TempEmb.push(strEmbKey);
          TempEmb.push(strEmbId);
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
              x.memo.replace(/\r?\n/g, " ") + " " + x.cmemo.replace(/\r?\n/g, " ")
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
       
        Logger.log(' length_up');
        Logger.log(x.length_up);

        const TempLU = [];

        TempLU.push(strEmbKey);
        TempLU.push(strEmbId);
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
        InsEmbroideryDetails["ORDER_QTY"] = String(Math.abs(parseInt(x.quantity, 10)));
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
        SalesTotal += parseInt(x.price, 10) * Math.abs(parseInt(x.quantity, 10));
      }
    } else {
      // データが0件の場合の処理（pass相当、何もしない）
    }

    // 処理対象の "丈上代" のアイテムライン明細(非在庫)を取得し、存在すれば追加
    RetVal = ExecuteSuiteQL(strGetSOLengthUpSQL + String(soid), 0);
    data = JSON.parse(RetVal.getContentText());
    Logger.log(' 864 丈上代');
    Logger.log(JSON.stringify(data, null, 2)); 

    if (parseInt(data.count, 10) > 0) {
      for (let i = 0; i < data.items.length; i++) {
        const x = data.items[i];

        const InsLengthUpDetails = JSON.parse(JSON.stringify(ObjShipDetails)); 

        // ロットが存在しないため "000000" を付与
        InsLengthUpDetails["ITEM_ID"] = String(x.sku) + "000000";
        InsLengthUpDetails["ORDER_QTY"] = String(Math.abs(parseInt(x.quantity, 10)));
        InsLengthUpDetails["ASSIGN_GROUP1"] = "二次加工なし";

        // 引当抽出グループ３のセット
        if (AdditionalFlg === true) {
          InsLengthUpDetails["ASSIGN_GROUP3"] = "別途対応分";
        } else {
          InsLengthUpDetails["ASSIGN_GROUP3"] = "非別途対応分";
        }

        InsLengthUpDetails['PRICE'] = x['price']
        // アイテム明細に追加
        LstSOItemLine.push(InsLengthUpDetails);

        // 商品総額を加算（丈上代）
        SalesTotal += parseInt(x.price, 10) * Math.abs(parseInt(x.quantity, 10));
      }
    } else {
      // 件数ゼロ時は特に何もしない（pass相当）
    }

          // 消費税額を計算
      TaxTotal = ForeignTotal - SalesTotal;
      Logger.log(' 900 消費税額を計算');
      Logger.log(ForeignTotal);
      Logger.log(SalesTotal);
      Logger.log(TaxTotal);

      // 注文概要に消費税額を設定
      InsShip["TAX"] = String(TaxTotal);
      InsShip["DATA"]["INPUTS"] = LstSOItemLine;
    return InsShip;
  }
  

  // ファンクションを使って出荷JSONを生成
  const SendData = ExecuteShipOrder(TargetNSorder);
  Logger.log("ファンクションを使って出荷JSONを生成");
  Logger.log(JSON.stringify(SendData, null, 2));
  InsShip = SendData;

  // 送信済みの InsShip をログ出力
  Logger.log('InsShip 内容: ' + JSON.stringify(InsShip, null, 2));
  // HMKへ出荷予定送信（ログイン + 送信）

  // ロジザードに予定をコメントアウト

  // const retCke = loginLogizard(); // GAS側のログイン関数
  // const retVal = SendShipOrder_Bulk(InsShip, retCke); // GAS側の送信関数

  Logger.log('送信結果: ' + JSON.stringify(retVal, null, 2));
  Logger.log("レスポンス: " + retVal);

  //   // 仮に送信成功したとみなすモックレスポンス　ここから仮
  // const retVal = {
  //   ERROR_CODE: "0",
  //   MESSAGE: "送信成功（モック）",
  //   DATA: {
  //     shipment_id: "SH123456789"
  //   }
  // };

  // Logger.log('モック送信結果: ' + JSON.stringify(retVal, null, 2));
  // //ここまで仮

  const url = exportInputsToCsvFromInsShip(InsShip);
  showDownloadDialog("送信データ明細", url);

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


      
    // 刺繍加工明細をスプレッドシート or ファイルに出力
    if (LstEmbroidery.length > 0) {
      Logger.log("k");
      LstEmbroidery.unshift([
        'KEY', '加工NO', '注文NO', '名前１', '名前２', 'SKU（商品CD）', '商品名', 'カラー', 'サイズ', '発行枚数',
        'テキスト１（刺繍１）', 'テキスト２（刺繍１）', 'テキスト３（刺繍１）',
        '位置（刺繍１）', 'カラー（刺繍１）', 'フォント（刺繍１）',
        'テキスト１（刺繍２）', 'テキスト２（刺繍２）', 'テキスト３（刺繍２）',
        '位置（刺繍２）', 'カラー（刺繍２）', 'フォント（刺繍２）',
        'テキスト１（刺繍３）', 'テキスト２（刺繍３）', 'テキスト３（刺繍３）',
        '位置（刺繍３）', 'カラー（刺繍３）', 'フォント（刺繍３）',
        '納期・備考'
      ]);

      fileName = strEmbroideryFilePath + LstEmbroidery[1][2] + ".csv";
      csvContent = LstEmbroidery.map(row =>
        row.map(col => {
          const str = String(col).replace(/"/g, '""');
          return str.includes(',') || str.includes('"') || str.includes('\n') ? `"${str}"` : str;
        }).join(',')
      ).join('\r\n');

      file = DriveApp.createFile(fileName, csvContent, MimeType.CSV);
      url = file.getUrl();

      showDownloadDialog("刺繍加工明細", url);

    }

    // 丈上加工明細をスプレッドシート or ファイルに出力
    if (LstLengthUp.length > 0) {
      Logger.log("k");
      LstLengthUp.unshift([
        'KEY', '加工NO', '注文NO', '名前１', '名前２', 'SKU（商品CD）', '商品名', 'カラー', 'サイズ', '発行枚数',
        'テキスト１（刺繍１）', 'テキスト２（刺繍１）', 'テキスト３（刺繍１）',
        '位置（刺繍１）', 'カラー（刺繍１）', 'フォント（刺繍１）',
        'テキスト１（刺繍２）', 'テキスト２（刺繍２）', 'テキスト３（刺繍２）',
        '位置（刺繍２）', 'カラー（刺繍２）', 'フォント（刺繍２）',
        'テキスト１（刺繍３）', 'テキスト２（刺繍３）', 'テキスト３（刺繍３）',
        '位置（刺繍３）', 'カラー（刺繍３）', 'フォント（刺繍３）',
        '納期・備考'
      ]);

      fileName = strLengthUpFilePath + LstLengthUp[1][2] + ".csv";
      csvContent = LstLengthUp.map(row =>
        row.map(col => {
          const str = String(col).replace(/"/g, '""');
          return str.includes(',') || str.includes('"') || str.includes('\n') ? `"${str}"` : str;
        }).join(',')
      ).join('\r\n');

      file = DriveApp.createFile(fileName, csvContent, MimeType.CSV);
      url = file.getUrl();

      showDownloadDialog("丈上加工明細", url);

    }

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

//ロジザード送信する内容をCSVで出力して、刺繍ありになっているかを確認できるようにする
function exportInputsToCsvFromInsShip(InsShip) {
  const inputs = InsShip?.DATA?.INPUTS;
  if (inputs && inputs.length > 0) {
    const headers = Object.keys(inputs[0]);
    const csvRows = [headers];

    inputs.forEach(item => {
      const row = headers.map(key => {
        const val = item[key] ?? '';
        const safeStr = String(val).replace(/"/g, '""');
        return safeStr.includes(',') || safeStr.includes('"') || safeStr.includes('\n')
          ? `"${safeStr}"`
          : safeStr;
      });
      csvRows.push(row);
    });

    const csvContent = csvRows.map(row => row.join(',')).join('\r\n');

    const fileName = "送信明細チェック.csv";
    const blob = Utilities.newBlob('', MimeType.CSV, fileName)
                  .setDataFromString(csvContent, 'MS932');

    const file = DriveApp.createFile(blob);
    const url = file.getUrl();

    showDownloadDialog("送信明細CSV", url);  // ダウンロードリンク表示
    return url; // 必要なら返す
  } else {
    Logger.log("InsShip.DATA.INPUTS が空または存在しません");
    return null;
  }
}




