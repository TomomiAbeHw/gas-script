//同時使用
//作業しているのを記載する
function markNowWorking() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const workStatusSheet = ss.getSheetByName("作業中シート") || ss.insertSheet("作業中シート");
  const user = Session.getActiveUser().getEmail();

  workStatusSheet.getRange("B1").setValue(user);
  workStatusSheet.getRange("B2").setValue("使用中");
}

//作業中かどうかを確認
function abortIfSomeoneWorking() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("作業中シート");
  if (!sheet) return; // シートがなければ何もしない

  const worker = sheet.getRange("B1").getValue();
  const status = sheet.getRange("B2").getValue();
  const currentUser = Session.getActiveUser().getEmail();

  if (worker && status && worker !== currentUser) {
    SpreadsheetApp.getUi().alert(`現在、他の作業者（${worker}）が作業中です。しばらくしてから再実行してください。`);
    throw new Error("作業中のため処理を中断しました。");
  }

  // 自分が作業中であればそのまま通過
}







//ログ
function getName(){
  var email = Session.getActiveUser().getEmail();
  // var self = ContactsApp.getContact(email);
  // var userFirst = self.getGivenName();
  // var userLast = self.getFamilyName();
  var wholeName =  Session.getEffectiveUser().getUsername();//userFirst +" "+ userLast;  
  
  Logger.log("Email: " + email);
  Logger.log("Effective Username: " + wholeName);
 
  return wholeName;
}
//名前セルの中身削除
function clearNamedRangesInActiveSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const namedRanges = ss.getNamedRanges();

  for (const namedRange of namedRanges) {
    const range = namedRange.getRange();
    if (range.getSheet().getName() === sheet.getName()) {
      range.clearContent(); 
    }
  }
  deleteTargetSheetsWithNotice();
}

//値を削除　シート　作業中シートを削除
function deleteTargetSheetsWithNotice() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();
  const sheetNamesToDelete = ["input_sample_cs2", "input_sp_category"];
  const deletedSheets = [];

  for (const name of sheetNamesToDelete) {
    const sheet = ss.getSheetByName(name);
    if (sheet) {
      ss.deleteSheet(sheet);
      deletedSheets.push(name);
    }
  }

  // 削除したシートがあったときだけ表示
  if (deletedSheets.length > 0) {
    const msg = deletedSheets.join("・") + " を削除しました。";
    ui.alert(msg);
  }

  // 作業中シートのB1・B2をクリアする
  const workStatusSheet = ss.getSheetByName("作業中シート");
  if (workStatusSheet) {
    workStatusSheet.getRange("B1").clearContent();
    workStatusSheet.getRange("B2").clearContent();
  }

}

//VPNの接続
function mainWithVpnCheck() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.alert(
    'VPN接続確認',
    '現在 VPN に接続していますか？（未接続だと DB アクセスに失敗します）',
    ui.ButtonSet.YES_NO
  );

  if (resp === ui.Button.NO || resp === ui.Button.CLOSE) {
    ui.alert('処理を中断しました。VPN 接続後に再実行してください。');
    Logger.log('⛔ VPN 未接続またはダイアログを閉じたため処理を中断');
    return false;
  }

  Logger.log('✅ VPN 接続を確認');
  return true;
}





