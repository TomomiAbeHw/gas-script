/**
 * Minimal jsrsasign loader (for RSA-PSS SHA256 signatures on GAS)
 * Includes: RSAKey, BigInteger, MessageDigest, ASN1Util, signSignature()
 */

// ==================== HEX to Base64 ====================
function hextob64(hex) {
  const bytes = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.substr(i, 2), 16));
  }
  return Utilities.base64Encode(Uint8Array.from(bytes));
}

// ==================== BigInteger (minimal GAS-compatible) ====================
function BigInteger(hex, radix) {
  if (radix !== 16) throw new Error("Only radix 16 is supported");
  this.value = BigInt("0x" + hex);
}
BigInteger.prototype.modPow = function (exp, mod) {
  return new BigInteger((this.value ** exp.value % mod.value).toString(16), 16);
};
BigInteger.prototype.toString = function (radix) {
  return this.value.toString(radix);
};
BigInteger.prototype.bitLength = function () {
  return this.value.toString(2).length;
};

// ==================== ASN1Util (dummy minimal) ====================
// var KJUR = KJUR || {};
// KJUR.asn1 = KJUR.asn1 || {};
// KJUR.asn1.ASN1Util = {
//   getChildIdx: function (hex, idx) {
//     return [0, 1, 2];
//   },
//   getVbyList: function (hex, list, tag) {
//     return "00"; // Dummy
//   }
// };
var KJUR = KJUR || {};
KJUR.asn1 = KJUR.asn1 || {};
KJUR.asn1.ASN1Util = {
  // 子要素のオフセットを取得
  getChildIdx: function (hex, startIdx) {
  const idxList = [];
  let idx = startIdx;

  Logger.log("🔍 getChildIdx 開始");
  Logger.log("📦 入力HEXの先頭: " + hex.slice(0, 60));
  Logger.log("📍 開始位置: " + startIdx);

  if (hex.substr(idx, 2) !== "30") {
    Logger.log("❌ SEQUENCEで始まっていない: " + hex.substr(idx, 2));
    throw new Error("Not a SEQUENCE");
  } else {
    Logger.log("✅ SEQUENCE で開始確認 OK");
  }

  const lenByte = parseInt(hex.substr(idx + 2, 2), 16);
  let len = 0;
  let headerLen = 0;
  Logger.log(`📏 lenByte = ${lenByte}`);

  if (lenByte <= 0x7f) {
    Logger.log('lenByte1');
    len = lenByte;
    headerLen = 4;
    Logger.log(`📏 SEQUENCE 短縮形式 → len=${len}, headerLen=${headerLen}`);
  } else if (lenByte === 0x81) {
    Logger.log('lenByte2');
    len = parseInt(hex.substr(idx + 4, 2), 16);
    headerLen = 6;
    Logger.log(`📏 SEQUENCE 長さ1バイト拡張 → len=${len}, headerLen=${headerLen}`);
  } else if (lenByte === 0x82) {
    Logger.log('lenByte3');
    len = parseInt(hex.substr(idx + 4, 4), 16);
    headerLen = 8;
    Logger.log(`📏 SEQUENCE 長さ2バイト拡張 → len=${len}, headerLen=${headerLen}`);
  } else {
    Logger.log("❌ SEQUENCE 長さの形式が不正");
    throw new Error("Invalid length format in SEQUENCE");
  }

  let contentStart = idx + headerLen;
  const end = contentStart + len * 2;

  Logger.log("🔚 解析対象終了位置: " + end);
  Logger.log("🔎 子要素の抽出開始");

  while (contentStart < end) {
    idxList.push(contentStart);
    const tag = hex.substr(contentStart, 2);
    Logger.log(`🔖 子要素 tag=${tag} at offset=${contentStart}（バイト=${contentStart / 2}）`);


    const lenByte = parseInt(hex.substr(contentStart + 2, 2), 16);
    let l = 0;
    let offset = 0;

    if (lenByte <= 0x7f) {
        Logger.log('lenByte4');
      l = lenByte;
      offset = 4 + l * 2;
      Logger.log(`  📏 len(short)= ${l} → offset=${offset}`);
    } else if (lenByte === 0x81) {
       Logger.log('lenByte5');
      l = parseInt(hex.substr(contentStart + 4, 2), 16);
      offset = 6 + l * 2;
      Logger.log(`  📏 len(0x81)= ${l} → offset=${offset}`);
    } else if (lenByte === 0x82) {
       Logger.log('lenByte6');
      l = parseInt(hex.substr(contentStart + 4, 4), 16);
      offset = 8 + l * 2;
      Logger.log(`  📏 len(0x82)= ${l} → offset=${offset}`);
    } else {
      Logger.log("❌ 子要素の長さ形式が不正");
      throw new Error("Invalid child length format");
    }

    contentStart += offset;
  }

  Logger.log("✅ getChildIdx 完了: " + JSON.stringify(idxList));
  return idxList;
}
,


  // 子要素のタグをたどって値を取得
  getVbyList: function (hex, list, expectedTag) {
    Logger.log('子要素のタグをたどって値を取得 getVbyList');
    let h = hex;
    for (let i = 0; i < list.length; i++) {
      const children = KJUR.asn1.ASN1Util.getChildIdx(h, 0);
      const idx = children[list[i]];
      if (idx === undefined) throw new Error(`Child index ${list[i]} not found`);
      const tag = h.substr(idx, 2);
      if (i === list.length - 1) {
        if (tag !== expectedTag) {
          throw new Error(`Tag mismatch: expected ${expectedTag}, got ${tag}`);
        }
        const lenByte = parseInt(h.substr(idx + 2, 2), 16);
        if (lenByte < 0x80) {
          return h.substr(idx + 4, lenByte * 2);
        } else {
          const lenLen = lenByte - 0x80;
          const len = parseInt(h.substr(idx + 4, lenLen * 2), 16);
          return h.substr(idx + 4 + lenLen * 2, len * 2);
        }
      } else {
        const lenByte = parseInt(h.substr(idx + 2, 2), 16);
        if (lenByte < 0x80) {
          h = h.substr(idx + 4, lenByte * 2);
        } else {
          const lenLen = lenByte - 0x80;
          const len = parseInt(h.substr(idx + 4, lenLen * 2), 16);
          h = h.substr(idx + 4 + lenLen * 2, len * 2);
        }
      }
    }
    throw new Error("Unexpected error in getVbyList");
  }
};


// ==================== MessageDigest mock ====================
KJUR.crypto = KJUR.crypto || {};
KJUR.crypto.MessageDigest = function (params) {
  this.alg = params.alg || 'sha256';
  this.msgHex = "";
  this.updateString = function (s) {
    const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s);
    this.msgHex = Array.from(bytes).map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
  };
  this.digest = function () {
    return this.msgHex;
  };
};

// ==================== RSAKey Minimal ====================
function RSAKey() {
  this.n = null; this.e = 0; this.d = null;
  this.readPKCS8PrvKeyHex = function (h) {
    const keyHex = KJUR.asn1.ASN1Util.getVbyList(h, [1], "04");
    this.readPrivateKeyHex(keyHex);
  };
  this.readPrivateKeyHex = function (h) {
    const aIdx = KJUR.asn1.ASN1Util.getChildIdx(h, 0);
    this.n = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [1], "02"), 16);
    this.e = parseInt(KJUR.asn1.ASN1Util.getVbyList(h, [2], "02"), 16);
    this.d = new BigInteger(KJUR.asn1.ASN1Util.getVbyList(h, [3], "02"), 16);
  };
  this.signPSS = function (hashHex, hashAlg, saltLen) {
      Logger.log('jsrsasign_libの方のsignPSS');
    const hHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, hexToBytes(hashHex));
    const emBits = this.n.bitLength() - 1;
    const emLen = Math.ceil(emBits / 8);
    const salt = new Uint8Array(saltLen).map(() => Math.floor(Math.random() * 256));
    const mPrime = new Uint8Array(8 + hHash.length + saltLen);
    mPrime.set(new Uint8Array(8).fill(0x00));
    mPrime.set(hHash, 8);
    mPrime.set(salt, 8 + hHash.length);
    const H = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, mPrime);
    const PS = new Uint8Array(emLen - saltLen - H.length - 2).fill(0x00);
    const DB = new Uint8Array(PS.length + 1 + salt.length);
    DB.set(PS); DB[PS.length] = 0x01; DB.set(salt, PS.length + 1);
    const dbMask = mgf1(H, DB.length);
    for (let i = 0; i < DB.length; i++) DB[i] ^= dbMask[i];
    DB[0] &= 0x7f >> (8 * emLen - emBits);
    const EM = new Uint8Array(DB.length + H.length + 1);
    EM.set(DB); EM.set(H, DB.length); EM[EM.length - 1] = 0xbc;
    const emHex = Array.from(EM).map(b => ('0' + b.toString(16)).slice(-2)).join('');
    const sigBigInt = new BigInteger(emHex, 16).modPow(this.d, this.n);
    return sigBigInt.toString(16).padStart(emLen * 2, '0');
  };
}

// ==================== MGF1 function ====================
function mgf1(seed, length) {
  const mask = new Uint8Array(length);
  let counter = 0;
  for (let i = 0; i < length; i += 32) {
    const c = new Uint8Array([counter >>> 24, counter >>> 16 & 0xff, counter >>> 8 & 0xff, counter & 0xff]);
    const data = new Uint8Array(seed.length + 4);
    data.set(seed); data.set(c, seed.length);
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, data);
    mask.set(digest.slice(0, Math.min(32, length - i)), i);
    counter++;
  }
  return mask;
}

function hexToBytes(hex) {
  const bytes = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.substr(i, 2), 16));
  }
  return bytes;
}

// ==================== Sign function ====================
function signSignature(stringToSign, privateKeyPem) {
  Logger.log('ここに入ったよ');
  const rsa = new RSAKey();

  const pemHex = _pemToHex(privateKeyPem);
  // ここの中でエラー？
  const keyHex = KJUR.asn1.ASN1Util.getVbyList(pemHex, [1], "04"); 
  Logger.log("📥 keyHex from getVbyList(04): " + keyHex.slice(0, 100));

  rsa.readPrivateKeyHex(keyHex);  // ← これに渡す
  const hashHex = sha256Hex(stringToSign);
  const sigHex = rsa.signPSS(hashHex, 'sha256', 20);
  return hextob64(sigHex);
}


function sha256Hex(str) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, str);
  return bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

// // ==================== Signature constructor ====================
// KJUR.crypto.Signature = function(params) {
//   const alg = params.alg || "SHA256withRSAandMGF1";
//   const saltlen = params.saltlen || 20;
//   let rsa = null;
//   let md = null;

//   this.init = function(pem) {
//     rsa = new RSAKey();
//     const hex = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
//     Logger.log("🔍 PEM→HEX変換結果（先頭100文字）: " + hex.slice(0, 100));
//     rsa.readPKCS8PrvKeyHex(hex);
//   };

//   this.updateString = function(s) {
//     const mdObj = new KJUR.crypto.MessageDigest({ alg: 'sha256' });
//     mdObj.updateString(s);
//     md = mdObj;
//   };

//   this.sign = function() {
//     return rsa.signPSS(md.digest(), 'sha256', saltlen);
//   };
// };

