// amazonpayのステージング環境
// // DB設定を取得
// // function getDbConfig() {
// //   const props = PropertiesService.getScriptProperties();
// //   return {
// //     host: props.getProperty("mysql_host"),
// //     user: props.getProperty("mysql_user"),
// //     password: props.getProperty("mysql_password")
// //   };
// // }

// // SELECTして1件取得
// /**
//  * MySQLから1行データを取得する関数（GAS版）
//  * @param {string} strTargetDB - データベース名
//  * @param {string} strSQL - 実行するSQL文
//  * @return {Object|null} - 結果行（オブジェクト）または null
//  */
// /**
//  * GAS版 MySQL SELECT 1件取得関数
//  * @param {string} strTargetDB - データベース名
//  * @param {string} strSQL - 実行するSQL文
//  * @return {Object|null} 結果行（オブジェクト）または null
//  */
// function GetTableRow(strTargetDB, strSQL) {
//   const strDBServer   = 'clasic-jp-test-migrated-cluster.cluster-c5du4mbvt5pf.ap-northeast-1.rds.amazonaws.com';
//   const strDBUser     = 'clasic_jp_test';
//   const strDBPassword = 'clasic891ok';

//   Logger.log("📡 接続先ホスト: " + strDBServer);
//   Logger.log("👤 ユーザー名: " + strDBUser);
//   Logger.log("📘 データベース: " + strTargetDB);
//   Logger.log("🔎 実行SQL: " + strSQL);

//   const url = `jdbc:mysql://${strDBServer}:3306/${strTargetDB}?useSSL=false&characterEncoding=UTF-8`;

//   let conn, stmt, result;
//   try {
//     conn = Jdbc.getConnection(url, strDBUser, strDBPassword);
//     Logger.log("✅ 接続成功");

//     stmt = conn.createStatement();
//     result = stmt.executeQuery(strSQL);

//     if (result.next()) {
//       const meta = result.getMetaData();
//       const columnCount = meta.getColumnCount();
//       const row = {};

//       for (let i = 1; i <= columnCount; i++) {
//         const colName = meta.getColumnLabel(i);
//         row[colName] = result.getString(i);
//       }

//       Logger.log("🎯 結果取得: " + JSON.stringify(row));
//       return row;
//     } else {
//       Logger.log("ℹ️ 該当する行がありません");
//       return null;
//     }

//   } catch (e) {
//     Logger.log("❌ エラー発生: " + e);
//     return null;

//   } finally {
//     if (result) result.close();
//     if (stmt) stmt.close();
//     if (conn) conn.close();
//     Logger.log("🔚 接続終了");
//   }
// }

// // SELECTして複数件取得
// function GetTableRows(strTargetDB, strSQL) {
//   const config = getDbConfig();

//   const conn = Jdbc.getConnection(
//     `jdbc:mysql://${config.host}/${strTargetDB}?useSSL=false&characterEncoding=UTF-8`,
//     config.user,
//     config.password
//   );

//   const stmt = conn.createStatement();
//   const result = stmt.executeQuery(strSQL);

//   const rows = [];
//   const meta = result.getMetaData();
//   const columnCount = meta.getColumnCount();

//   while (result.next()) {
//     const row = {};
//     for (let i = 1; i <= columnCount; i++) {
//       row[meta.getColumnLabel(i)] = result.getString(i);
//     }
//     rows.push(row);
//   }

//   result.close();
//   stmt.close();
//   conn.close();

//   return rows;
// }

// // 更新系クエリ（INSERT / UPDATE / DELETE）
// function ExecuteUpdateQuery(strTargetDB, strSQL) {
//   const config = getDbConfig();

//   const conn = Jdbc.getConnection(
//     `jdbc:mysql://${config.host}/${strTargetDB}?useSSL=false&characterEncoding=UTF-8`,
//     config.user,
//     config.password
//   );

//   const stmt = conn.createStatement();
//   try {
//     stmt.execute(strSQL);
//     conn.commit();
//     return 0;
//   } catch (e) {
//     conn.rollback();
//     Logger.log("エラー: " + e);
//     return 1;
//   } finally {
//     stmt.close();
//     conn.close();
//   }
// }

