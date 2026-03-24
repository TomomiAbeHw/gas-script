// amazonpayの本番環境
const strDBServer = "clasic-aurora.cluster-crxi198bsvse.ap-northeast-1.rds.amazonaws.com"
const strDBUser = "classico_user"
const strDBPassword = "QrmK7Lft"
// #\const strDBSchema = "management_accounting"



// SELECT して結果を１件取得
/**
 * 本番Auroraに接続して 1行だけ取得（SSLなし）
 * @param {string} strTargetDB - 例: 'classico_db' / 'fracta_a'
 * @param {string} strSQL - 任意のSELECT（;はあってもOK）
 * @return {Object|null} 1行目を {col: value, ...} で返す／該当なしは null
 */
// === PROD: AmazonPay 本番Aurora ===
function GetTableRow(strTargetDB, strSQL) {
  const strDBServer   = 'clasic-aurora.cluster-crxi198bsvse.ap-northeast-1.rds.amazonaws.com';
  const strDBUser     = 'classico_user';
  const strDBPassword = 'QrmK7Lft';

  Logger.log("📡 接続先ホスト: " + strDBServer);
  Logger.log("👤 ユーザー名: " + strDBUser);
  Logger.log("📘 データベース: " + strTargetDB);
  Logger.log("🔎 実行SQL: " + strSQL);

  // STGと同じノリでまずは非SSL
  const url = `jdbc:mysql://${strDBServer}:3306/${strTargetDB}?useSSL=false`;

  let conn, stmt, result;
  try {
    conn = Jdbc.getConnection(url, strDBUser, strDBPassword);
    Logger.log("✅ 接続成功");

    // 必要なら
    conn.createStatement().execute("SET time_zone = '+09:00'");
    conn.createStatement().execute("SET NAMES utf8mb4");

    stmt = conn.createStatement();
    result = stmt.executeQuery(strSQL);

    if (result.next()) {
      const meta = result.getMetaData();
      const columnCount = meta.getColumnCount();
      const row = {};
      for (let i = 1; i <= columnCount; i++) {
        const colName = meta.getColumnLabel(i);
        row[colName] = result.getString(i); // STGに合わせて getString
      }
      Logger.log("🎯 結果取得: " + JSON.stringify(row));
      return row;
    } else {
      Logger.log("ℹ️ 該当する行がありません");
      return null;
    }

  } catch (e) {
    Logger.log("❌ エラー発生: " + e);
    return null;

  } finally {
    try { if (result) result.close(); } catch (_) {}
    try { if (stmt) stmt.close(); } catch (_) {}
    try { if (conn) conn.close(); } catch (_) {}
    Logger.log("🔚 接続終了");
  }
}

//チェックする
function CheckDbConnection() {
  const sql = 'SELECT 1 AS ok';
  Logger.log('🔄 [CheckDbConnection] START  — SQL: %s', sql);

  try {
    const row = GetTableRow('classico_db', sql);
    const result = !!(row && row.ok);

    Logger.log('✅ [CheckDbConnection] row=%s, result=%s',
               JSON.stringify(row), result);
    return result;

  } catch (e) {
    Logger.log('❌ [CheckDbConnection] ERROR: %s', e);
    return false;

  } finally {
    Logger.log('🔚 [CheckDbConnection] END');
  }
}

// function GetTableRow(strTargetDB, strSQL) {
//   const url = `jdbc:mysql://${strDBServer}/${strTargetDB}?useSSL=false&characterEncoding=UTF-8`;
//   const conn = Jdbc.getConnection(url, strDBUser, strDBPassword);

//   let stmt, results;

//   try {
//     stmt = conn.createStatement();
//     results = stmt.executeQuery(strSQL);

//     if (results.next()) {
//       const meta = results.getMetaData();
//       const columnCount = meta.getColumnCount();
//       const row = {};

//       for (let i = 1; i <= columnCount; i++) {
//         const colName = meta.getColumnLabel(i);
//         row[colName] = results.getString(i);
//       }

//       return row;
//     } else {
//       return null;
//     }

//   } finally {
//     if (results) results.close();
//     if (stmt) stmt.close();
//     if (conn) conn.close();
//   }
// }

// #更新系のクエリを実行
function ExecuteUpdateQuery(strTargetDB, strSQL) {
  const url = `jdbc:mysql://${strDBServer}/${strTargetDB}?useSSL=false&characterEncoding=UTF-8`;
  const conn = Jdbc.getConnection(url, strDBUser, strDBPassword);

  let stmt;

  try {
    conn.setAutoCommit(false); // トランザクション開始
    stmt = conn.createStatement();
    stmt.executeUpdate(strSQL);
    conn.commit(); 
    return 0;
  } catch (e) {
    conn.rollback(); // 失敗時ロールバック
    Logger.log("SQL実行エラー: " + e.message);
    throw e; 
  } finally {
    if (stmt) stmt.close();
    if (conn) conn.close();
  }
}
