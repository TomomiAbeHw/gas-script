// グローバル定義：KJURhttp名前空間 + ASN1Util最低限実装
var KJUR = KJUR || {};
KJUR.asn1 = KJUR.asn1 || {};
KJUR.asn1.ASN1Util = KJUR.asn1.ASN1Util || {};//あとで削除？とりあえず通すために追加したやつ3.17
KJUR.asn1.ASN1Util.getVbyList = function(hex, list, tag) {
  Logger.log('🛠 getVbyListにはいった');

  try {
    let h = hex;

    for (let i = 0; i < list.length; i++) {
      Logger.log(`🔁 getVbyList: i=${i}, list[${i}]=${list[i]}, h先頭=${h.slice(0, 20)}...`);

      const idxs = KJUR.asn1.ASN1Util.getChildIdx(h, 0);
      Logger.log("🧩 構造インデックス: " + JSON.stringify(idxs));

      const targetIdx = list[i];
      if (typeof idxs[targetIdx] === 'undefined') {
        throw new Error(`📛 list[${i}]=${targetIdx} に対応するインデックスが idxs に存在しません（長さ=${idxs.length}）`);
      }

      const idx = idxs[targetIdx];
      const currentTag = h.substr(idx, 2);
      Logger.log(`➡️ 対象 index=${targetIdx} → tag=${currentTag}`);

      const lenByteHex = h.substr(idx + 2, 2);

      if (!lenByteHex) throw new Error("📛 長さバイトが取得できません");
      // const lenByte = parseInt(lenByteHex, 16);
      const lenByte = parseInt(h.substr(idx + 2, 2), 16);
      Logger.log(`📏 lenByte: ${lenByte}（10進数）`);

      let len = 0;
      let contentStart = 0;

      if (lenByte <= 0x7f) {
        len = lenByte;
        contentStart = idx + 4;
        Logger.log(`✅ 短い形式（<= 0x7f）: len=${len}, contentStart=${contentStart}`);
      } else if (lenByte === 0x81) {
        const hexLen = h.substr(idx + 4, 2);
        len = parseInt(hexLen, 16);
        contentStart = idx + 6;
        Logger.log(`✅ 1バイト拡張（0x81）: hexLen=${hexLen}, len=${len}, contentStart=${contentStart}`);
      } else if (lenByte === 0x82) {
        const hexLen = h.substr(idx + 4, 4);
        len = parseInt(hexLen, 16);
        contentStart = idx + 8;
        Logger.log(`✅ 2バイト拡張（0x82）: hexLen=${hexLen}, len=${len}, contentStart=${contentStart}`);
      } else {
        Logger.log("❌ 不正な長さ形式: lenByte=" + lenByte);
        throw new Error("Invalid length format");
      }

      Logger.log(`🧪 hを切り出す前: contentStart=${contentStart}, len=${len}`);
      Logger.log(`📦 切り出し対象: ${h.substr(contentStart, 60)}...`);

      // 最後のループなら、切り出した構造体に対してタグ確認＋値抽出
      if (i === list.length - 1) {
        const targetHex = h.substr(idx, (contentStart - idx) + len * 2);

        const foundTag = targetHex.substr(0, 2);
        Logger.log(`🔎 最終タグ: ${foundTag}（期待: ${tag}）`);
        if (foundTag !== tag) {
          throw new Error("Tag mismatch: expected " + tag + ", got " + foundTag);
        }

        const finalLenByte = parseInt(targetHex.substr(2, 2), 16);
        let finalLen = 0;
        let finalStart = 0;

        if (finalLenByte <= 0x7f) {
          finalLen = finalLenByte;
          finalStart = 4;
        } else if (finalLenByte === 0x81) {
          finalLen = parseInt(targetHex.substr(4, 2), 16);
          finalStart = 6;
        } else if (finalLenByte === 0x82) {
          finalLen = parseInt(targetHex.substr(4, 4), 16);
          finalStart = 8;
        }

        const value = targetHex.substr(finalStart, finalLen * 2);
        Logger.log(`✅ getVbyList: found value (tag=${tag}) length=${finalLen}`);
        Logger.log(`📦 抜き出された値 head: ${value.slice(0, 60)}...`);
        return value;
      }

      // 最後でなければ h を次の対象で上書きして掘り下げる
      // h = h.substr(contentStart, len * 2);
      if (i < list.length - 1) {
        h = h.substr(idx, (contentStart - idx) + len * 2);
     
      }

    }

    // 到達しないはず
    return "";
  } catch (e) {
    Logger.log("❌ getVbyList error: " + e);
    return "";
  }
};

function BigInteger(hex, radix) {
  if (radix !== 16) throw new Error("Only radix 16 is supported.");
  this.value = BigInt("0x" + hex);
}

BigInteger.prototype.modPow = function (exp, mod) {
  let base = this.value;
  let result = BigInt("1");
  let exponent = exp.value;
  const modulus = mod.value;

  base = base % modulus;

  while (exponent > BigInt("0")) {
    if (exponent % BigInt("2") === BigInt("1")) {
      result = (result * base) % modulus;
    }
    exponent = exponent / BigInt("2");
    base = (base * base) % modulus;
  }

  return result;
};



BigInteger.prototype.toString = function (radix) {
  return this.value.toString(radix);
};


BigInteger.prototype.bitLength = function () {
  const hex = this.toString(16); // 16進文字列
  const bin = BigInt("0x" + hex).toString(2);
  return bin.length;
};



// === PEM → HEX ===　この中身も大丈夫そう
function pemToHex(pem) {
  Logger.log("📄 入力PEM（先頭100文字）: " + pem.slice(0, 100));

  // PEMのヘッダー・フッター・改行を除去
  const b64 = pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\s+/g, '');

  Logger.log("🧬 Base64内容（先頭100文字）: " + b64.slice(0, 100));

  const bytes = Utilities.base64Decode(b64);

  const hex = Array.from(bytes)
    .map(b => ('0' + (b & 0xff).toString(16)).slice(-2))
    .join('');

  Logger.log("🔢 出力HEX（先頭100文字）: " + hex.slice(0, 100));

  return hex;
}

// === SHA256ハッシュ（Hex） ===
function sha256Hex(str) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, str);
  return raw.map(b => ("0" + (b & 0xff).toString(16)).slice(-2)).join("");
}

// === HEX → Base64 ===
function hextob64(hex) {
  const bytes = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.substr(i, 2), 16));
  }
  return Utilities.base64Encode(Uint8Array.from(bytes));
}

// === 署名関数（Amazon Pay仕様：RSA-PSS + SHA256 + saltlen=20）===
// ここに入るのが正しい
function signSignature(stringToSign, privateKeyPem) {
  Logger.log('ここに入るのが正しい');
  // ここ修正
  const rsa = new RSAKey();
  const hex = pemToHex(privateKeyPem);
  Logger.log("🔍 HEX先頭: " + hex.slice(0, 60));

  // 1. PKCS#8 → OCTET STRING を取得（index=2）
  Logger.log('1回目');
  const outerOctetHex = KJUR.asn1.ASN1Util.getVbyList(hex, [2], "04");

  // 2. OCTET STRING内が再度SEQUENCEになっている場合に対応
  // ここでエラーが起きてる
  // Logger.log('2回目');
  // let innerKeyHex = outerOctetHex;
  // if (!outerOctetHex.startsWith("30")) {
  //   Logger.log("🌀 OCTET STRING内に再度構造体があるので再抽出");
  //   innerKeyHex = KJUR.asn1.ASN1Util.getVbyList(outerOctetHex, [0], "30");
  // }
  const innerKeyHex = outerOctetHex;

  // 3. 読み込み
  Logger.log("🔑 privateKey SEQUENCE (hex head): " + innerKeyHex.slice(0, 60));
  rsa.readPrivateKeyHex(innerKeyHex);


  Logger.log("rsaの結果ここから");
  Logger.log(rsa.n.toString(16));
  Logger.log(rsa.e);
  Logger.log(rsa.d.toString(16));
  Logger.log("rsaの結果ここまで");

  const hashHex = sha256Hex(stringToSign);
  Logger.log("🧾 stringToSign: " + stringToSign);
  Logger.log("🔐 hashHex: " + hashHex);

  const sigHex = rsa.signPSS(hashHex, 'sha256', 32);
  
  return hextob64(sigHex);
}


// 軽量version
RSAKey.prototype.readPKCS8PrvKeyHex = function(h) {
  Logger.log("🔍 軽量version入力されたPKCS#8 HEX (先頭100文字): " + h.slice(0, 100));

  const keyHex = KJUR.asn1.ASN1Util.getVbyList(h, [1], "04");

  if (!keyHex || keyHex.length < 100 || !keyHex.startsWith("30")) {
    throw new Error("❌ 鍵本体の OCTET STRING が見つかりません（または形式が不正）");
  }

  Logger.log("🔑 抽出されたPrivateKey SEQUENCE (Hex head): " + keyHex.slice(0, 100));
  this.readPrivateKeyHex(keyHex);
};


// RSAKey コンストラクタ本体
function RSAKey() {
  this.n = null;
  this.e = 0;
  this.d = null;
  this.p = null;
  this.q = null;
  this.dmp1 = null;
  this.dmq1 = null;
  this.coeff = null;
}



RSAKey.prototype.readPrivateKeyHex = function(h) {
  Logger.log("🔑 privateKey SEQUENCE (hex head): " + h.slice(0, 100));

  const aIdx = KJUR.asn1.ASN1Util.getChildIdx(h, 0);
  Logger.log("📍 子要素のIndexリスト: " + JSON.stringify(aIdx));
  this.n = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [1], "02"), 16);
  this.e = parseInt(KJUR.asn1.ASN1Util.getVbyList(h, [2], "02"), 16);
  this.d = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [3], "02"), 16);
  this.p = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [4], "02"), 16);
  this.q = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [5], "02"), 16);
  this.dmp1 = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [6], "02"), 16);
  this.dmq1 = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [7], "02"), 16);
  this.coeff = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [8], "02"), 16);
};

RSAKey.prototype.signPSS = function(hashHex, hashAlg, saltLenInput) {
  Logger.log('amazonPayの方のsignPSS');
  // const hHash = sha256HexBytes(hashHex); // Uint8Array
  const mHash = hexToBytes(hashHex); 
  const emBits = this.n.bitLength() - 1;
  const emLen = Math.ceil(emBits / 8);

  // const hashLen = hHash.length;
  const hashLen = mHash.length; 
  const maxSaltLen = emLen - hashLen - 2;
  if (maxSaltLen < 0) {
    throw new Error(`❌ 鍵長が短すぎてPSS署名に対応できません。emLen=${emLen}, hashLen=${hashLen}`);
  }

  const saltLen = Math.min(saltLenInput, maxSaltLen);  // ← ここで調整！

  const salt = new Uint8Array(saltLen);
  for (let i = 0; i < saltLen; i++) salt[i] = Math.floor(Math.random() * 256);

  // const mPrime = new Uint8Array(8 + hashLen + saltLen);
  const mPrime = new Uint8Array(8 + hashLen + saltLen);
  mPrime.set(new Uint8Array(8).fill(0x00), 0);
  // mPrime.set(hHash, 8);
  // mPrime.set(salt, 8 + hashLen);

  mPrime.set(mHash, 8);
  mPrime.set(salt, 8 + hashLen);

  const H = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, mPrime);

  const PS = new Uint8Array(emLen - saltLen - hashLen - 2).fill(0x00);
  const DB = new Uint8Array(PS.length + 1 + salt.length);
  DB.set(PS, 0);
  DB[PS.length] = 0x01;
  DB.set(salt, PS.length + 1);

  const dbMask = mgf1(H, DB.length);
  for (let i = 0; i < DB.length; i++) DB[i] ^= dbMask[i];
  DB[0] &= 0xff >> (8 * emLen - emBits);

  const EM = new Uint8Array(DB.length + H.length + 1);
  EM.set(DB, 0);
  EM.set(H, DB.length);
  EM[EM.length - 1] = 0xbc;

  const emHex = Array.from(EM).map(b => ('0' + b.toString(16)).slice(-2)).join('');
  Logger.log(`🔍 emLen=${emLen} bytes`);
  Logger.log(`🔍 emHex length=${emHex.length} hexchars = ${(emHex.length / 2)} bytes`);
  Logger.log(`🔍 d.bitLength=${this.d.bitLength()}`);
  Logger.log(`🔍 n.bitLength=${this.n.bitLength()}`);

  const sigBigInt = (new BigInteger(emHex, 16)).modPow(this.d, this.n);
  const sigHex = sigBigInt.toString(16).padStart(emLen * 2, '0');
  return sigHex;
};



function sha256HexBytes(hex) {
  const bin = hexToBytes(hex);
  return new Uint8Array(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bin));
}

function hexToBytes(hex) {
  const bytes = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.substr(i, 2), 16));
  }
  return bytes;
}

function mgf1(seed, length) {
  const mask = new Uint8Array(length);
  let counter = 0;
  for (let i = 0; i < length; i += 32) {
    const c = new Uint8Array(4);
    c[0] = (counter >>> 24) & 0xff;
    c[1] = (counter >>> 16) & 0xff;
    c[2] = (counter >>> 8) & 0xff;
    c[3] = counter & 0xff;
    const data = new Uint8Array(seed.length + 4);
    data.set(seed);
    data.set(c, seed.length);
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, data);
    mask.set(digest.slice(0, Math.min(32, length - i)), i);
    counter++;
  }
  return mask;
}
