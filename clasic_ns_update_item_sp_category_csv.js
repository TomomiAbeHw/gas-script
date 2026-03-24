//SPカテゴリセット
function clasicNsUpdateItemSpCategoryCsv() {
  //ログ・同時実行しないようにする
  //作業中かどうか、作業中でなければ作業中という文字を書き込む
  abortIfSomeoneWorking()
  markNowWorking();
  getName();
  
  //明示的にVPNに接続しているかを確認
  if (!mainWithVpnCheck()) return;
  
  const strInputFileName = "input_sp_category";
  const strInventoryItemURL = "https://6234719.suitetalk.api.netsuite.com/services/rest/record/v1/inventoryItem/"; //本番環境
  // const strInventoryItemURL = "https://6234719-sb1.suitetalk.api.netsuite.com/services/rest/record/v1/inventoryItem/";  //ステージング環境
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(strInputFileName);

  if (!sheet) {
    const msg = "シートが見つかりません: " + strInputFileName;
    Logger.log(msg);
    SpreadsheetApp.getUi().alert(msg);
    return;
  }

  const data = sheet.getDataRange().getValues();
  const ui = SpreadsheetApp.getUi();

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const itemId = row[0];
    const category = row[1];

    const payload = {
      custitem_sp_item_category: String(category)
    };

    const url = strInventoryItemURL + String(itemId);

    try {
      const response = ExecutePatchNS(url, payload);
      const statusCode = response.getResponseCode();
      const responseText = response.getContentText();

      if (statusCode >= 200 && statusCode < 300) {
        Logger.log("✅ 更新成功 itemId: " + itemId);
        Logger.log("レスポンス: " + responseText);
      } else {
        // ❌ ステータスコードが 200番台以外 → エラーとして扱う
        const errmsg = "❌ 更新失敗 itemId: " + itemId + "\nHTTP " + statusCode + "\nレスポンス: " + responseText;
        Logger.log(errmsg);
        SpreadsheetApp.getUi().alert(errmsg);
        return;  // または continue;
      }
    } catch (e) {
      const errmsg = "❌ 通信エラー itemId: " + itemId + "\nエラー: " + e.message;
      Logger.log(errmsg);
      SpreadsheetApp.getUi().alert(errmsg);
      return;
    }
  }

  ui.alert("すべての更新が完了しました。");
  Logger.log("✅ 全件更新完了");
}
