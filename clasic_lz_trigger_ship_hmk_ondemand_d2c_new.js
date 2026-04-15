/*店舗在庫と出荷連携d2c_it
 * * 【主な流れ】
 * 1. 同時実行制御と環境チェック (VPN/作業中フラグ)
 * 2. スプレッドシートから対象注文IDを取得
 * 3. NetSuiteから「注文内容」と「在庫SKU/ロット」を取得
 * 4. 加工データの抽出・判定
 *    - 刺繍（text項目）からロゴ/ネーム判定
 *    - 丈上げ（length_up）の有無判定
 *    - API送信用のpayloadデータを生成
 * 5. PHP API連携（加工指示IDの採番）
 *    - 明細単位で加工指示IDを取得
 *    - transaction_line_id をキーにして明細と紐付け
 * 6. 出荷データ（ロジザード用JSON）の生成
 *    - ヘッダ情報の設定
 *    - 明細情報の生成（加工指示IDを含む）
 *    - 加工指示がない明細はスルー（ロジザードに登録しない）
 *    - 加工指示IDを明細およびヘッダに設定
 * 7. 各種指示書CSVの生成（店舗在庫のみ）
 */

let strTranId = "Unknown";
function clasicLzTriggerShipHmkOndemandD2cNew(isScreenOnly = false) {

  // --- 実行環境のガード ---
  //ログ・同時実行しないようにする。二重実行防止
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking();
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;

  // --- NetSuite API 接続設定 ---
  // SuiteQL（SQLライクな検索）用のエンドポイント
  strBaseURL =
    "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql";
  // strBaseURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql";

  // 配送先住所などの「レコード」を直接取得するためのエンドポイント
  strShippingAddressBaseURL =
    "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/salesOrder/";

  // --- スプレッドシートからの入力取得 ---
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

  // --- 各種識別子・ファイル名の生成 ---
  const today = new Date();
  const timezone = Session.getScriptTimeZone();

  // 1. ロジザードの出荷指示日（yyyyMMdd）用
  const strToday = Utilities.formatDate(today, timezone, "yyyyMMdd");

  // 2. 刺繍依頼No（yyyyMMddHHmm）用
  const strNP = Utilities.formatDate(today, timezone, "yyyyMMddHHmm");

  // 3. CSVファイル名（yyyyMMddHHmm）用
  const strTimestamp = strNP; // 同じ形式だから再利用しなさい！

  // #刺繍依頼No
  const strEmbKey = "1";


  // #刺繍データ
  let LstEmbroidery = [];

  // #丈上データ
  let LstLengthUp = [];

  // --- ロジザード送信データの「雛形」定義 ---
  // 出荷予定json
  // 出荷ヘッダー（注文全体の共通情報）
  const ObjShipBase = {
    //テスト用
    OWNER_ID: strOwnerID,
    AREA_ID: strAreaID,
    ORDER_SHIP_SLIP: "", // 後で「bat_addodr_ + 内部ID」で生成
    //卸登録用
    // OWNER_ID: "1",
    // AREA_ID: "1",
    DUTIES_TYP_ID: "9",
    CUST_ID: "10000",
    BRANCH_ID: "1000",
    SHIP_DATE: strToday,
    ORDER_DATE: strToday,
    DATA: {
      INPUTS: [],
    },
  };
// };

  // --- NetSuite抽出クエリ（SQL） ---
  // #NetSuite から [注文書] の概要を取得するクエリ
  const strGetSOBaseinfoSQL = `
  SELECT
    Transaction.Id AS tid ,
    Transaction.TranId AS tname ,
    Transaction.Trandate AS tdate ,
    Transaction.custbody_fb_ship_date AS sdate ,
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
    Transaction.memo ,
    Transaction.custbody_customer_note AS cmemo,
    TransactionLine.id AS transaction_line_id
  FROM InventoryAssignment
  INNER JOIN TransactionLine ON InventoryAssignment.Transaction = TransactionLine.transaction AND inventoryAssignment.Transactionline = TransactionLine.Id
  INNER JOIN InventoryNumber ON InventoryAssignment.InventoryNumber = InventoryNumber.Id
  INNER JOIN Transaction ON Transactionline.Transaction = Transaction.id
  INNER JOIN Item ON TransactionLine.Item = Item.Id
  WHERE TransactionLine.Transaction = `;

  // --- 処理実行フェーズ（ExecuteShipOrder） ---
  function ExecuteShipOrder(soid, strTranId) {

    //初期化
    let InsShip = JSON.parse(JSON.stringify(ObjShipBase));

    //注文書のアイテム明細
    let LstSOItemLine = [];
    let AddrData = null;

    RetVal = ExecuteSuiteQL(strGetSOBaseinfoSQL + String(soid), 0);
    Logger.log("RetVal: " + RetVal);
    text = RetVal.getContentText();
    Logger.log("RetVal.getContentText(): " + text);
    data = JSON.parse(text);
    Logger.log(data);

    // 注文書の概要情報をヘッダーにセット
    InsShip["SHIP_DATE"] = strToday;
    InsShip["ORDER_DATE"] = strToday;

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
    let allItems = [];
    for (let i2 = 0; i2 < LstURL.length; i2++) {
      const RetVal = ExecuteSuiteQLWithPagination(strGetSOItemLineSQL + soid, LstURL[i2]);
      const pageData = JSON.parse(RetVal.getContentText());
      if (pageData.items) {
        allItems = allItems.concat(pageData.items);
      }
    }
    data.items = allItems;
    allItems.sort((a, b) => {
      return Number(a.transaction_line_id) - Number(b.transaction_line_id);
    });

    strTranId =
      data && data.items && data.items.length > 0
        ? data.items[0].tranid
        : "Unknown";
    Logger.log("取得した注文番号(strTranId): " + strTranId);

    // 各ファイル名のベース
    const strLengthUpFile = "lengthup_" + strTranId + ".csv";
    const strEmbLogoFile = "embroidery_logo_" + strTranId + ".csv";
    const strEmbNameFile = "embroidery_name_" + strTranId + ".csv";


    // x
    // --- ループの直前（payloadの作成） ---
    // 完全一致させたい単語のリスト（ロゴ・アイコン判定用）
    const EMBROIDERY_ICON_EXACT = [
      "ペンギンの親子", "ドクターと子供たち", "メガネ", "注射器くん",
      "四葉のクローバー", "てんとう虫ちゃん", "ヤギさん", "ハリネズミちゃん",
      "カワウソくん", "ウサギちゃん", "クマくん", "アスクレピオスの杖",
      "エナメルくん", "お月様", "太陽"
    ];
    //　前後に文字が付いていても拾ってくるための部分一致リスト
    const EMBROIDERY_PARTIAL_WORDS = ['アイコン刺繍', 'ロゴ'];

    const itemsForApi = data.items.map(function (x) {
      // 1. 刺繍データの判定
      const checkFields = [
        x.text11, x.text12, x.text13,
        x.text21, x.text22, x.text23,
        x.text31, x.text32, x.text33
      ];
      const hasContent = checkFields.some(v => v && String(v).trim() !== "");
      let embData = null;
      if (hasContent) {
        const embFields = checkFields;

        // 値だけを抽出
        const activeTexts = embFields
          .map((v) => (v ? String(v).trim() : ""))
          .filter((v) => v !== "");

        // ロゴ・アイコン判定
        const isLogoOrIcon = activeTexts.some((text) => {
          const matchExact = EMBROIDERY_ICON_EXACT.includes(text);
          const matchPartial = EMBROIDERY_PARTIAL_WORDS.some(word => text.includes(word));
          return matchExact || matchPartial;
        });

        // 判定結果のセット
        embData = {
          type: isLogoOrIcon ? "1" : "2",
        };

        Logger.log(isLogoOrIcon ? "🚀 ロゴ/アイコン検知！" : "✏️ ネーム刺繍判定");
      }

      // 2. 丈上げデータの判定（文字が入っている時だけセット）
      let luData = null;
      if (x.length_up && String(x.length_up).trim() !== "") {
        Logger.log("📏 丈上げ検知: [" + x.length_up + "] SKU:" + x.skulot);
        luData = {
          has_it: true,
          value: x.length_up,
        };
      }

      return {
        transaction_line_id: x.transaction_line_id || 0,
        sku_lot: x.skulot,
        quantity: Math.abs(parseInt(x.quantity, 10)),
        embroidery_data: embData,
        length_up: luData,
        is_store_stock: 1,
      };
    });

    const payload = {
      transaction_id: TargetNSorder, // NetSuite内部ID
      tran_id: strTranId,
      items: itemsForApi,
    };

    Logger.log("--- PHP APIに投げる直前のpayload確認 ---");
    Logger.log(JSON.stringify(payload, null, 2));
    // --- API呼び出し ---
    apiResponse = callPhpApi("/api/processing/special-shipment", payload);
    // ❌ 通信エラー（レスポンスなし）
    if (!apiResponse) {
      throw new Error("通信エラー：PHP APIから応答がありません");
    }
    // ❌ PHP側でエラー発生
    if (apiResponse.status === 'error') {
      const msg = apiResponse.message || "不明なエラー";
      const debug = apiResponse.debug || "";
      throw new Error(msg + (debug ? "\n\n[DEBUG]\n" + debug : ""));
    }
    Logger.log("📡 [PHPレスポンス内容]: " + JSON.stringify(apiResponse));
    Logger.log("📡 PHP APIレスポンス受信完了");
    if (apiResponse && apiResponse.instructions) {
      Logger.log(
        "✅ 取得した指示数: " + apiResponse.instructions.length + "件",
      );
      apiResponse.instructions.forEach((inst) => {
        Logger.log(
          "   👉 指示詳細: ID=" +
            inst.instruction_num +
            ", Type=" +
            inst.type +
            ", SKU=" +
            inst.sku,
        );
      });
    }
    // --- SKUごとに加工指示IDをまとめておく ---
    const instructionsBySku = {};
    apiResponse.instructions.forEach((inst) => {
      if (!instructionsBySku[inst.sku]) instructionsBySku[inst.sku] = [];
      instructionsBySku[inst.sku].push(inst.instruction_num);
    });
    // ここでcombinedIdsをループの外で作る
    const combinedIds = Array.from(
      new Set(apiResponse.instructions.map((inst) => inst.instruction_num)),
    ).join(",");

    const embroideryInstruction = apiResponse.instructions.find(
      (i) => i.type === "embroidery",
    );
    const lengthupInstruction = apiResponse.instructions.find(
      (i) => i.type === "lengthup",
    );
    if (!apiResponse || !apiResponse.order_ship_slip) {
      throw new Error("PHP APIからの採番に失敗。処理を中断する。");
    }
    Logger.log(
      "📢 PHPからの指示リスト: " + JSON.stringify(apiResponse.instructions),
    );

    //ロジザードの登録用ループ開始
    for (let i = 0; i < data.items.length; i++) {
      const x = data.items[i];
      // ここで「この明細専用」の指示を PHP のレスポンスから探し出す
      const instructions =
        apiResponse && apiResponse.instructions ? apiResponse.instructions : [];
      Logger.log(
        "🔎 照合開始: [LineID:" +
          x.transaction_line_id +
          "] [SKU:" +
          x.skulot +
          "]",
      );
      // transaction_line_id でピンポイントに探し出す
      const myEmbInst = instructions.find(
        (inst) =>
          inst.type === "embroidery" &&
          String(inst.line_id) === String(x.transaction_line_id),
      );
      const myLuInst = instructions.find(
        (inst) =>
          inst.type === "lengthup" &&
          String(inst.line_id) === String(x.transaction_line_id),
      );
      // 「加工指示ID」がなければ、この商品はロジザードに登録せず「スルー」する
      if (!myEmbInst && !myLuInst) {
          Logger.log("⏩ 加工指示がないのでスキップ: [SKU:" + x.skulot + "]");
          continue; // ← これで次の商品のループへジャンプ！
      }
      // ここまで来たら「この商品はロジザードに登録する」ということなので、明細を作る
      const InsShipDetails = {
        "ITEM_ID": x.skulot,
        "ORDER_QTY": String(Math.abs(parseInt(x.quantity, 10))),
        "DTL_RSV_COL010": (function() {
          let ids = [];
          if (myEmbInst) ids.push(myEmbInst.instruction_num);
          if (myLuInst) ids.push(myLuInst.instruction_num);
          return ids.join(",");
        })()
      };

      // 照合ロジックのログ
      if (myEmbInst) Logger.log("✅ 刺繍マッチ成功! 使用ID: " + myEmbInst.instruction_num);
      if (myLuInst) Logger.log("✅ 丈上げマッチ成功! 使用ID: " + myLuInst.instruction_num);

      // 加工があるかどうかの判定フラグ（ログ用）
      const hasProcessing = myEmbInst || myLuInst;
      Logger.log(
        "🔎 加工判定フラグ: " +
          (hasProcessing ? "加工あり" : "加工なし") +
          " [LineID:" +
          x.transaction_line_id +
          "]",
      );

      // 💥 ここで最終状態を確認する
      Logger.log("DTL_RSV_COL010確認: " + JSON.stringify(InsShipDetails));

      // 商品のアイテム明細に追加
      LstSOItemLine.push(InsShipDetails);
      Logger.log(LstSOItemLine);
      // --- ループ内：InsShipDetails 作成直後 ---
      Logger.log("🔎 [明細チェック] SKU: " + x.skulot + " の中身: " + JSON.stringify(InsShipDetails));

      // PHPからの指示に刺繍があれば、刺繍CSVリストに追加するロジック
      if (myEmbInst) {
        Logger.log("📝 刺繍CSVリストに追加する: " + x.skulot);
        const processId = myEmbInst.instruction_num;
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
      //　PHPからの指示に丈上げがあれば、同様にリストを生成
      if (myLuInst) {
        Logger.log("📏 丈上CSVリストに追加する: " + x.skulot);
        const processId = myLuInst.instruction_num;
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

    // 最終的な商品をヘッダーにセット
    InsShip["DATA"]["INPUTS"] = LstSOItemLine;
    // --- ExecuteShipOrder 関数の最後 ---
    InsShip["DATA"]["INPUTS"] = LstSOItemLine;
    Logger.log("📢 [関数出口チェック] 全体JSON: " + JSON.stringify(InsShip));

    // return InsShip;
    return {
      insShip: InsShip,
      apiResponse: apiResponse, // ループ内で使っていた PHPのレスポンス
      strTranId: strTranId // ループ内で使っていた注文番号
    };
  }

  // --- メインの実行部分（try-catch） ---
  let fullData;
  let apiResponse = null;

  try {
    fullData = ExecuteShipOrder(TargetNSorder, strTranId);
    apiResponse = fullData.apiResponse;
    strTranId = fullData.strTranId;
    if (!apiResponse) {
      throw new Error("PHP APIから応答がありません。");
    }

  } catch (e) {
    const msg = e.message || String(e);
    // ログはフル出力
    Logger.log("API実行エラー: " + msg);
    Logger.log("スタック:\n" + (e.stack || "なし"));
    let alertMsg;
    if (msg.includes("すでに登録済み")) {
      const hasAnyData = itemsForApi.some(item => item.embroidery_data !== null);
      if (!hasAnyData) {
        alertMsg = "刺繍データなし";
      } else {
      alertMsg = "二重登録をブロック\n\n注文ID: " + TargetNSorder;
      }
    } else {
      //メッセージ全文そのまま表示
      alertMsg = "APIエラーが発生しました。\n\n" + msg;
    }
    SpreadsheetApp.getUi().alert(alertMsg);
    return;
  }

  try {
    //let retVal;
    InsShip = fullData.insShip;
    // 採番チェック
    if (apiResponse.order_ship_slip) {
      InsShip["ORDER_SHIP_SLIP"] = apiResponse.order_ship_slip;
    } else {
      throw new Error("PHP側から採番結果(order_ship_slip)が届きません。");
    }
    Logger.log("PHPからの最終回答: " + JSON.stringify(apiResponse));

    // ロジザードログイン＆送信
    const retCke = loginLogizard(); // GAS側のログイン関数
    // const retVal = SendShipOrder_Bulk(InsShip, retCke); // GAS側の送信関数
    const retVal = SendShipOrderBulk(InsShip, retCke);

    Logger.log("送信結果: " + JSON.stringify(retVal, null, 2));
    if (!retVal || String(retVal.ERROR_CODE) !== "0") {
      const errMsg = `ロジザード出荷予定作成に失敗しました。\nERROR_CODE: ${retVal?.ERROR_CODE}\nレスポンス内容: ${JSON.stringify(retVal, null, 2)}`;        
      Logger.log(errMsg);
      throw new Error(errMsg);
    }

    let luFileName = "lengthup_" + strTimestamp + ".csv";
    let createdEmbLogo = false;
    let createdEmbName = false;
    let createdLengthUp = false;

    // ファイル名決定ロジックはループ内で行う（ロゴとネームで分けるため）
    const embHeader = [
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
    ];

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const activeSheet = spreadsheet.getActiveSheet();
    const activeSheetName = activeSheet.getName();
    const rangeNameNo = `荷主出荷NO_${activeSheetName}`;
    const range = spreadsheet.getRangeByName(rangeNameNo);

    if (!range) throw new Error(`名前付き範囲「${rangeNameNo}」が見つかりません`);
    range.setValue(InsShip.ORDER_SHIP_SLIP);

    // 刺繍加工明細（ロゴ or ネーム）を仕分けて出力
    if (LstEmbroidery.length > 0) {
      const types = [
        {
          prefix: "1",
          fileName: "embroidery_logo_" + strTranId + ".csv",
          func: showDownloadDialogLogo,
          title: "ロゴ加工明細",
        },
        {
          prefix: "2",
          fileName: "embroidery_name_" + strTranId + ".csv",
          func: showDownloadDialogName,
          title: "ネーム加工明細",
        },
      ];

      types.forEach((t) => {
        // 加工NO（row[1]）の先頭1文字でフィルタリング
        const filteredRows = LstEmbroidery.filter((row) =>
          String(row[1]).startsWith(t.prefix),
        );
        if (filteredRows.length > 0) {
          if (t.prefix === "1") createdEmbLogo = true;
          if (t.prefix === "2") createdEmbName = true;
          const outputData = [embHeader, ...filteredRows];
          const csvContent = outputData
            .map((row) =>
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
            )
            .join("\r\n");

            const blob = Utilities.newBlob("").setDataFromString(
              csvContent,
              "MS932",
            );
            blob.setName(t.fileName);
            blob.setContentType(MimeType.CSV);
            const file = DriveApp.createFile(blob);
            t.func(t.title, file.getUrl());
            Logger.log(`${t.title} を作成しました: ${t.fileName}`);
        }
      });
    }

    // 3. 丈上加工明細の出力
    if (LstLengthUp.length > 0) {
      createdLengthUp = true;
      const luHeader = [...embHeader]; // 丈上げも同じヘッダー使う
      const outputData = [luHeader, ...LstLengthUp];
      const csvContent = outputData
        .map((row) =>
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
        )
        .join("\r\n");

      const blob = Utilities.newBlob("").setDataFromString(
        csvContent,
        "MS932",
      );
      blob.setName(luFileName);
      blob.setContentType(MimeType.CSV);
      const file = DriveApp.createFile(blob);
      showDownloadDialogLength("丈上加工明細", file.getUrl());
    }
    // CSV生成チェック（全部のCSV生成処理が終わった直後）
    Logger.log("CSV生成フラグ確認: " +
      "logo=" + createdEmbLogo +
      ", name=" + createdEmbName +
      ", length=" + createdLengthUp
    );

    // 1件も生成されてない → 異常
    if (!createdEmbLogo && !createdEmbName && !createdLengthUp) {
      throw new Error("CSVが1件も生成されていません。処理異常の可能性あり");
    }

    // 必要なCSVが足りない場合（例：刺繍あるのに出てない）
    if (LstEmbroidery.length > 0 && (!createdEmbLogo && !createdEmbName)) {
      throw new Error("刺繍データがあるのにCSVが生成されていません");
    }

    if (LstLengthUp.length > 0 && !createdLengthUp) {
      throw new Error("丈上げデータがあるのにCSVが生成されていません");
    }
    // 成功メッセージ
    SpreadsheetApp.getUi().alert("すべての処理が正常に完了しました。");
  } catch (e) {
  // --- エラー集約（ログ出力、アラート表示、ロールバック） ---
  const finalErrorMsg = e.message;
  Logger.log("エラー発生： " + finalErrorMsg);
  Logger.log("スタック:\n" + (e.stack || "なし"));
    
  // 画面に通知
  SpreadsheetApp.getUi().alert("【処理中断】\n\n" + finalErrorMsg);
  //ロールバックDB削除処理
  if (apiResponse && apiResponse.status === 'success' && apiResponse.instructions) {
    const idsToDelete = apiResponse.instructions.map(inst => inst.instruction_num);
    Logger.log("DBを削除... IDs: " + idsToDelete.join(","));

    try {
      const deletePayload = { instruction_nums: idsToDelete };
      const res =callPhpApi("/api/processing/special-shipment/cancel", deletePayload);
      Logger.log("削除完了");
    } catch (delErr) {
      Logger.log("削除API実行中にエラー: " + delErr.message);
    }
  } else {
    Logger.log("PHP側で登録されてない削除も不要: " + JSON.stringify(apiResponse));
  }
  throw e;
  }
}

// ネーム加工用のダウンロードリンクを表示する関数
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
    throw err;
  }
}
// ロゴ加工用のダウンロードリンクを表示する関数
function showDownloadDialogLogo(title, downloadUrl) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const rangeName = `CSVロゴ加工_${sheet.getName()}`;
    const namedRange =
      SpreadsheetApp.getActiveSpreadsheet().getRangeByName(rangeName);
    if (namedRange) {
      namedRange.setFormula(
        `=HYPERLINK("${downloadUrl}", "${title} をダウンロード")`,
      );
    } else {
      Logger.log(`警告: 名前付き範囲 '${rangeName}' が見つかりません。`);
    }
  } catch (e) {
    Logger.log("ロゴ書き込み失敗: " + e.message);
    throw err;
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
    throw err;
  }
}