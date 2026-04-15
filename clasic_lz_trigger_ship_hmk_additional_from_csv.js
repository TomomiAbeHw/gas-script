//店舗非在庫　d2c_it_追加加工入出荷データ_jp_rshop　再発送 出荷データ作成　　toc
//sd_it_追加加工入出荷データ依頼_toC
//d2c_it_追加加工入出荷データ_jp_rshop

function clasicLzTriggerShipHmkAdditionlFromCsv() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();

  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;

  // --- 固定設定 ---
  //const strBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql";
  //const strShippingAddressBaseURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/salesOrder/";
  // const strLogizardBaseURL = "https://api001-partner.logizard.net/zeroapi004";
  const strChannel = "#api-test";
  const strMessageBody = "";
  const strInputFilePath = "input_sample_cs2";

  LimitCount = 1000
  LstURL = []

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

// 日付関連
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24*60*60*1000);
  const strToday = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strYesterday = Utilities.formatDate(yesterday, Session.getScriptTimeZone(), 'yyyyMMdd');
  const strNow = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const strTN = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyMMddHHmm');


// 出荷予定json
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
    "DATA": {
        "INPUTS": []
    }
  }

  //CSVファイルインポート
  const files = ss.getSheetByName(strInputFilePath);  // ← これはシート名（例："input_sample_cs2"）

  if (!files) {
    throw new Error("CSVシートが見つかりません: " + strInputFilePath);
  }

  // シートの全データを2次元配列として取得
  LstShipOrderDetail = files.getDataRange().getValues();
  Logger.log('LstShipOrderDetail: ' + JSON.stringify(LstShipOrderDetail))
  // 荷主出荷NO
  const tranid = LstShipOrderDetail[0][0];
  Logger.log("取得したtranid: " + tranid);

  let apiResponse = null;

  try {
    const itemsForApi = LstShipOrderDetail.map((x, index) => {
      const sku = x[1];
      const csvQty = Math.abs(parseInt(x[2], 10));
      const processTypeNum = String(x[3]).trim(); 
      const targetLineId = index + 1;// NS未使用のためCSV順で採番した疑似line_id

      return {
        transaction_line_id: targetLineId,
        sku_lot: sku,
        quantity: csvQty,
        // 1(ロゴ) or 2(ネーム) の時は embroidery_data を作る
        embroidery_data: (processTypeNum === "1" || processTypeNum === "2")
                        ? { type: processTypeNum }
                        : null,
        // 3(丈上げ) の時は length_up を作る
        length_up: (processTypeNum === "3")
                  ? { has_it: true }
                  : null,
        is_store_stock: 0
      };
    });

    const payload = {
      transaction_id: TargetNSorder,
      tran_id: String(LstShipOrderDetail[0][0]),
      items: itemsForApi,
    };
    if (!payload.transaction_id || !payload.tran_id) {
      const idEmptyMsg = "【入力エラー】内部IDまたはCSVの情報が正しく取得できていません。\n対象セルが誤っていないか確認してください。";
      Logger.log(idEmptyMsg);
      SpreadsheetApp.getUi().alert(idEmptyMsg);
      return;
    }

    apiResponse = callPhpApi("/api/processing/special-shipment", payload);
    if (!apiResponse || apiResponse.status === 'error') {
      throw new Error("PHP APIで採番に失敗: " + (apiResponse?.message || "応答なし"));
    }

    // ロジザード用データの組み立て
    const InsShip = JSON.parse(JSON.stringify(ObjShipBase));
    InsShip["ORDER_SHIP_SLIP"] = apiResponse.order_ship_slip;

    const LstSOItemLine = LstShipOrderDetail.map((x, index) => {
      const sku = x[1];
      const myInst = apiResponse.instructions.find(inst => 
        inst.sku === sku && String(inst.line_id) === String(index + 1)
      );

      return {
        "ITEM_ID": x[1],
        "ORDER_QTY": String(Math.abs(parseInt(x[2], 10))),
        "DTL_RSV_COL010": myInst ? myInst.instruction_num : ""
      };
    });

    InsShip.DATA.INPUTS = LstSOItemLine;

    // ロジザード送信
    const retCke = loginLogizard();
    const retVal = SendShipOrderBulk(InsShip, retCke);
    // const retVal = SendShipOrder_Bulk(InsShip, retCke); // GAS側の送信関数
    Logger.log("★★★ 送信データ確認 ★★★: " + JSON.stringify(InsShip, null, 2));
    if (!retVal || String(retVal.ERROR_CODE) !== "0") {
      const errMsg = `ロジザード出荷予定作成に失敗しました。\nERROR_CODE: ${retVal?.ERROR_CODE}\nレスポンス内容: ${JSON.stringify(retVal, null, 2)}`;        
      Logger.log(errMsg);
      throw new Error(errMsg);
    }

    // CSV用データ作成
    const csvData = LstShipOrderDetail.map((x, index) => {
      const sku = x[1];
      const myInst = apiResponse.instructions.find(inst => 
        inst.sku === sku && String(inst.line_id) === String(index + 1)
      );

      return [
        x[0],
        x[1],
        x[2],
        x[3],
        myInst ? myInst.instruction_num : ""
      ];
    });

    csvData.unshift(["tranid", "sku", "qty", "type", "加工指示NO"]);

    // --- CSV生成 ---
    const csvContent = csvData
      .map((row) =>
        row
          .map((col) => {
            const safeStr = col == null ? "" : String(col).replace(/"/g, '""');
            return safeStr.includes(",") ||
              safeStr.includes('"') ||
              safeStr.includes("\n")
              ? `"${safeStr}"`
              : safeStr;
          })
          .join(","),
      )
      .join("\r\n");

    const fileName = `加工指示付き_${tranid}_${strNow}.csv`;

    const blob = Utilities.newBlob("").setDataFromString(
      csvContent,
      "MS932",
    );
    blob.setName(fileName);
    blob.setContentType(MimeType.CSV);
    const file = DriveApp.createFile(blob);
    const fileUrl = file.getUrl();

    Logger.log("CSV作成完了: " + fileUrl);

    // ★ 名前付き範囲の取得準備
    const activeSheetName = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet().getName();

    // 1. 荷主出荷NOの書き込み
    const nameShipSlip = `荷主出荷NO_${activeSheetName}`;
    const rangeShipSlip = SpreadsheetApp.getActiveSpreadsheet().getRangeByName(nameShipSlip);
    
    if (!rangeShipSlip) {
      throw new Error(`名前付き範囲『${nameShipSlip}』が見つかりません。`);
    }
    rangeShipSlip.setValue(apiResponse.order_ship_slip);
    Logger.log(`荷主出荷NO書き込み完了: ${apiResponse.order_ship_slip}`);

    // 2. 加工指示CSVリンクの書き込み
    const nameCsvLink = `加工指示NO_${activeSheetName}`;
    const rangeCsvLink = SpreadsheetApp.getActiveSpreadsheet().getRangeByName(nameCsvLink);

    if (!rangeCsvLink) {
      throw new Error(`名前付き範囲『${nameCsvLink}』が見つかりません。`);
    }
    rangeCsvLink.setFormula(`=HYPERLINK("${fileUrl}", "加工指示CSV")`);
    Logger.log(`CSVリンク書き込み完了`);

    // 画面表示
    SpreadsheetApp.getUi().alert("荷主出荷NOとCSVリンクの書き込み完了");

  } catch (e) {
    Logger.log("エラー発生： " + e.message);
    let message = e.message;
    if (message.includes("transaction id field is required")) {
      message = "注文IDが未入力です（シートを確認して）";
    }
    SpreadsheetApp.getUi().alert(
      "【処理中断】エラーが発生しました\n\n" + e.message
    );
    if (apiResponse && apiResponse.status === 'success' && apiResponse.instructions) {
      const idsToDelete = apiResponse.instructions.map(inst => inst.instruction_num);
      Logger.log("DB削除... IDs: " + idsToDelete.join(","));
      try {
        const deletePayload = { instruction_nums: idsToDelete };
        const res =callPhpApi("/api/processing/special-shipment/cancel", deletePayload);
        Logger.log("DB削除完了");
      } catch (delErr) {
        Logger.log("削除API実行中にエラー: " + delErr.message);
      }

    } else {
      Logger.log("PHP側で登録されてない削除も不要: " + JSON.stringify(apiResponse));
    }

    throw e;
  }
}

