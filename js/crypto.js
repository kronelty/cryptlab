/* CryptLab · C — small synchronous crypto for teaching (real AES-128 / SHA-256 / PBKDF2 / XTS).
   Not constant-time, not for production. Works in browsers (window.C) and Node (module.exports). */
(function (root) {
  'use strict';

  // ───────── bytes ─────────
  const u8 = (n) => new Uint8Array(n);
  const enc = new TextEncoder(), dec = new TextDecoder();
  const hex = (a, sep = '') => Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(sep);
  function unhex(s) {
    s = s.replace(/[^0-9a-f]/gi, '');
    const o = u8(s.length >> 1);
    for (let i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16);
    return o;
  }
  const utf8 = (s) => enc.encode(s);
  const str = (a) => dec.decode(a);
  const ascii = (a) => Array.from(a, (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '·')).join('');
  function xor(a, b) {
    const o = u8(a.length);
    for (let i = 0; i < a.length; i++) o[i] = a[i] ^ b[i % b.length];
    return o;
  }
  function concat(...xs) {
    let n = 0;
    for (const x of xs) n += x.length;
    const o = u8(n);
    let p = 0;
    for (const x of xs) { o.set(x, p); p += x.length; }
    return o;
  }
  function eq(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  /** zero-pad to a multiple of n bytes */
  function pad(a, n = 16) {
    const len = Math.max(n, Math.ceil(a.length / n) * n);
    const o = u8(len);
    o.set(a);
    return o;
  }
  /** number of differing bits */
  function bitDiff(a, b) {
    let n = 0;
    for (let i = 0; i < a.length; i++) { let x = a[i] ^ b[i]; while (x) { n += x & 1; x >>= 1; } }
    return n;
  }
  /** Shannon entropy, bits per byte (0..8) */
  function entropy(a) {
    if (!a.length) return 0;
    const c = new Array(256).fill(0);
    for (const b of a) c[b]++;
    let h = 0;
    for (const n of c) if (n) { const p = n / a.length; h -= p * Math.log2(p); }
    return h;
  }
  const getBit = (a, i) => (a[i >> 3] >> (7 - (i & 7))) & 1;          // bit 0 = MSB of byte 0
  function flipBit(a, i) { const o = a.slice(); o[i >> 3] ^= 0x80 >> (i & 7); return o; }

  // ───────── random ─────────
  /** seeded deterministic generator (mulberry32) — for reproducible demos */
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    const u32 = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (t ^ (t >>> 14)) >>> 0;
    };
    const float = () => u32() / 4294967296;
    const int = (n) => Math.floor(float() * n);
    return {
      u32, float, int,
      bytes(n) { const o = u8(n); for (let i = 0; i < n; i++) o[i] = u32() & 0xff; return o; },
      pick: (arr) => arr[int(arr.length)],
      shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    };
  }
  /** true random bytes */
  function rand(n) {
    const o = u8(n);
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(o);
    else for (let i = 0; i < n; i++) o[i] = Math.floor(Math.random() * 256);
    return o;
  }

  // ───────── AES-128 ─────────
  // state layout: byte i sits at row (i % 4), column (i >> 2)  → input fills the 4×4 grid column by column
  const SBOX = u8(256), INV_SBOX = u8(256);
  (function () {
    const rotl = (x, n) => ((x << n) | (x >> (8 - n))) & 0xff;
    let p = 1, q = 1;
    do {
      p = (p ^ (p << 1) ^ (p & 0x80 ? 0x1b : 0)) & 0xff;
      q = (q ^ (q << 1)) & 0xff; q = (q ^ (q << 2)) & 0xff; q = (q ^ (q << 4)) & 0xff;
      if (q & 0x80) q ^= 0x09;
      SBOX[p] = (q ^ rotl(q, 1) ^ rotl(q, 2) ^ rotl(q, 3) ^ rotl(q, 4) ^ 0x63) & 0xff;
    } while (p !== 1);
    SBOX[0] = 0x63;
    for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;
  })();
  const xt = (x) => ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 0xff;
  function gmul(a, b) { let r = 0; while (b) { if (b & 1) r ^= a; a = xt(a); b >>= 1; } return r; }

  /** 16-byte key → 176 bytes (11 round keys) */
  function expandKey(key) {
    const rk = u8(176);
    rk.set(key.subarray(0, 16));
    let rcon = 1;
    for (let i = 16; i < 176; i += 4) {
      let t0 = rk[i - 4], t1 = rk[i - 3], t2 = rk[i - 2], t3 = rk[i - 1];
      if (i % 16 === 0) {
        const a = t0;
        t0 = SBOX[t1] ^ rcon; t1 = SBOX[t2]; t2 = SBOX[t3]; t3 = SBOX[a];
        rcon = xt(rcon);
      }
      rk[i] = rk[i - 16] ^ t0; rk[i + 1] = rk[i - 15] ^ t1; rk[i + 2] = rk[i - 14] ^ t2; rk[i + 3] = rk[i - 13] ^ t3;
    }
    return rk;
  }
  const roundKey = (rk, r) => rk.subarray(r * 16, r * 16 + 16);
  // pure round operations (each returns a new 16-byte state)
  const subBytes = (s) => s.map((b) => SBOX[b]);
  const invSubBytes = (s) => s.map((b) => INV_SBOX[b]);
  function shiftRows(s) {
    const o = u8(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[r + 4 * c] = s[r + 4 * ((c + r) % 4)];
    return o;
  }
  function invShiftRows(s) {
    const o = u8(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[r + 4 * ((c + r) % 4)] = s[r + 4 * c];
    return o;
  }
  function mixColumns(s) {
    const o = u8(16);
    for (let c = 0; c < 16; c += 4) {
      const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
      o[c] = xt(a0) ^ xt(a1) ^ a1 ^ a2 ^ a3;
      o[c + 1] = a0 ^ xt(a1) ^ xt(a2) ^ a2 ^ a3;
      o[c + 2] = a0 ^ a1 ^ xt(a2) ^ xt(a3) ^ a3;
      o[c + 3] = xt(a0) ^ a0 ^ a1 ^ a2 ^ xt(a3);
    }
    return o;
  }
  function invMixColumns(s) {
    const o = u8(16);
    for (let c = 0; c < 16; c += 4) {
      const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
      o[c] = gmul(a0, 14) ^ gmul(a1, 11) ^ gmul(a2, 13) ^ gmul(a3, 9);
      o[c + 1] = gmul(a0, 9) ^ gmul(a1, 14) ^ gmul(a2, 11) ^ gmul(a3, 13);
      o[c + 2] = gmul(a0, 13) ^ gmul(a1, 9) ^ gmul(a2, 14) ^ gmul(a3, 11);
      o[c + 3] = gmul(a0, 11) ^ gmul(a1, 13) ^ gmul(a2, 9) ^ gmul(a3, 14);
    }
    return o;
  }
  const addRoundKey = (s, rk, r) => xor(s, roundKey(rk, r));

  /** step-by-step trace of one block encryption.
      → [{round, op:'in'|'ark'|'sub'|'shift'|'mix', state, key?}]  (rounds ≤ 10; last round skips 'mix') */
  function trace(block, key, rounds = 10) {
    const rk = expandKey(key);
    const steps = [];
    let s = block.slice(0, 16);
    steps.push({ round: 0, op: 'in', state: s });
    s = addRoundKey(s, rk, 0); steps.push({ round: 0, op: 'ark', state: s, key: roundKey(rk, 0).slice() });
    for (let r = 1; r <= rounds; r++) {
      s = subBytes(s); steps.push({ round: r, op: 'sub', state: s });
      s = shiftRows(s); steps.push({ round: r, op: 'shift', state: s });
      if (r < rounds) { s = mixColumns(s); steps.push({ round: r, op: 'mix', state: s }); }
      s = addRoundKey(s, rk, r); steps.push({ round: r, op: 'ark', state: s, key: roundKey(rk, r).slice() });
    }
    return steps;
  }
  /** rk = expandKey(key). `rounds` < 10 gives a deliberately weakened cipher (for demos). */
  function encryptBlock(block, rk, rounds = 10) {
    let s = addRoundKey(block, rk, 0);
    for (let r = 1; r <= rounds; r++) {
      s = shiftRows(subBytes(s));
      if (r < rounds) s = mixColumns(s);
      s = addRoundKey(s, rk, r);
    }
    return s;
  }
  function decryptBlock(block, rk, rounds = 10) {
    let s = block;
    for (let r = rounds; r >= 1; r--) {
      s = addRoundKey(s, rk, r);
      if (r < rounds) s = invMixColumns(s);
      s = invSubBytes(invShiftRows(s));
    }
    return addRoundKey(s, rk, 0);
  }
  const aes = {
    SBOX, INV_SBOX, expandKey, roundKey, trace, encryptBlock, decryptBlock,
    subBytes, shiftRows, mixColumns, addRoundKey, invSubBytes, invShiftRows, invMixColumns, gmul,
  };

  // ───────── modes (data length must be a multiple of 16; use C.pad) ─────────
  function eachBlock(data, fn) {
    const o = u8(data.length);
    for (let i = 0; i < data.length; i += 16) o.set(fn(data.subarray(i, i + 16), i >> 4), i);
    return o;
  }
  const ecb = {
    encrypt(data, key) { const rk = expandKey(key); return eachBlock(data, (b) => encryptBlock(b, rk)); },
    decrypt(data, key) { const rk = expandKey(key); return eachBlock(data, (b) => decryptBlock(b, rk)); },
  };
  const cbc = {
    encrypt(data, key, iv) {
      const rk = expandKey(key);
      let prev = iv;
      return eachBlock(data, (b) => (prev = encryptBlock(xor(b, prev), rk)));
    },
    decrypt(data, key, iv) {
      const rk = expandKey(key);
      let prev = iv;
      return eachBlock(data, (b) => { const p = xor(decryptBlock(b, rk), prev); prev = b.slice(); return p; });
    },
  };
  /** CTR: same call encrypts and decrypts. counter block = nonce(16) + block index (big-endian, low 4 bytes).
      Nonces that differ only in their low bytes give overlapping keystreams — for a per-sector nonce use ctr.sectorNonce(n). */
  const ctr = {
    sectorNonce(sector) { const n = u8(16); for (let i = 7, s = sector; i >= 0 && s > 0; i--) { n[i] = s % 256; s = Math.floor(s / 256); } return n; },
    keystream(n, key, nonce) {
      const rk = expandKey(key);
      const o = u8(Math.ceil(n / 16) * 16);
      for (let i = 0; i < o.length; i += 16) {
        const cb = nonce.slice(0, 16);
        let c = i >> 4;
        for (let j = 15; j >= 12 && c; j--) { c += cb[j]; cb[j] = c & 0xff; c >>= 8; }
        o.set(encryptBlock(cb, rk), i);
      }
      return o.subarray(0, n);
    },
    xcrypt(data, key, nonce) { return xor(data, ctr.keystream(data.length, key, nonce)); },
  };
  /** XTS-AES-128 (IEEE 1619, no ciphertext stealing). key1 encrypts data, key2 encrypts the tweak. */
  function sectorTweak(sector) {
    const t = u8(16);
    let n = sector;
    for (let i = 0; i < 8 && n > 0; i++) { t[i] = n % 256; n = Math.floor(n / 256); }
    return t;
  }
  function gfDouble(t) {            // multiply by α in GF(2^128), little-endian
    const o = u8(16);
    let carry = 0;
    for (let i = 0; i < 16; i++) { o[i] = ((t[i] << 1) | carry) & 0xff; carry = t[i] >> 7; }
    if (carry) o[0] ^= 0x87;
    return o;
  }
  const xts = {
    sectorTweak, gfDouble,
    /** per-block tweak values T_0..T_{n-1} for a sector (for visualising) */
    tweaks(key2, sector, nBlocks) {
      let t = encryptBlock(sectorTweak(sector), expandKey(key2));
      const out = [];
      for (let i = 0; i < nBlocks; i++) { out.push(t); t = gfDouble(t); }
      return out;
    },
    encrypt(data, key1, key2, sector) {
      const rk = expandKey(key1), T = xts.tweaks(key2, sector, data.length >> 4);
      return eachBlock(data, (b, j) => xor(encryptBlock(xor(b, T[j]), rk), T[j]));
    },
    decrypt(data, key1, key2, sector) {
      const rk = expandKey(key1), T = xts.tweaks(key2, sector, data.length >> 4);
      return eachBlock(data, (b, j) => xor(decryptBlock(xor(b, T[j]), rk), T[j]));
    },
    /** whole disk image: sectors of `sectorSize` bytes, sector numbers 0..n-1 */
    encryptDisk(data, key1, key2, sectorSize = 256) {
      const o = u8(data.length);
      for (let s = 0; s * sectorSize < data.length; s++) o.set(xts.encrypt(data.subarray(s * sectorSize, (s + 1) * sectorSize), key1, key2, s), s * sectorSize);
      return o;
    },
    decryptDisk(data, key1, key2, sectorSize = 256) {
      const o = u8(data.length);
      for (let s = 0; s * sectorSize < data.length; s++) o.set(xts.decrypt(data.subarray(s * sectorSize, (s + 1) * sectorSize), key1, key2, s), s * sectorSize);
      return o;
    },
  };

  // ───────── SHA-256 / HMAC / PBKDF2 ─────────
  const K256 = new Uint32Array(64);
  (function () {
    const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0;
    let n = 0;
    for (let p = 2; n < 64; p++) {
      let prime = true;
      for (let d = 2; d * d <= p; d++) if (p % d === 0) { prime = false; break; }
      if (prime) K256[n++] = frac(Math.cbrt(p));
    }
  })();
  function sha256(msg) {
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const len = msg.length, total = ((len + 9 + 63) >> 6) << 6;
    const m = u8(total);
    m.set(msg); m[len] = 0x80;
    const dv = new DataView(m.buffer);
    dv.setUint32(total - 8, Math.floor(len / 536870912)); dv.setUint32(total - 4, (len << 3) >>> 0);
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = u8(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, H[i]);
    return out;
  }
  function hmac(key, msg) {
    if (key.length > 64) key = sha256(key);
    const k = u8(64); k.set(key);
    return sha256(concat(k.map((b) => b ^ 0x5c), sha256(concat(k.map((b) => b ^ 0x36), msg))));
  }
  /** PBKDF2-HMAC-SHA256. Synchronous — keep `iters` small (≤ ~2000) on the UI thread and animate the rest. */
  function pbkdf2(pass, salt, iters, len = 32) {
    const out = u8(len);
    for (let blk = 1, pos = 0; pos < len; blk++) {
      let u = hmac(pass, concat(salt, new Uint8Array([blk >>> 24, (blk >>> 16) & 255, (blk >>> 8) & 255, blk & 255])));
      const t = u.slice();
      for (let i = 1; i < iters; i++) { u = hmac(pass, u); for (let j = 0; j < 32; j++) t[j] ^= u[j]; }
      out.set(t.subarray(0, Math.min(32, len - pos)), pos);
      pos += 32;
    }
    return out;
  }

  const C = {
    hex, unhex, utf8, str, ascii, xor, concat, eq, pad, bitDiff, entropy, getBit, flipBit,
    rng, rand, aes, ecb, cbc, ctr, xts, sha256, hmac, pbkdf2,
  };
  root.C = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
