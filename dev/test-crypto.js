// Known-answer tests for js/crypto.js  →  node dev/test-crypto.js
const C = require('../js/crypto.js');
let fail = 0;
function t(name, got, want) {
  const ok = got === want;
  if (!ok) fail++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : `\n  got  ${got}\n  want ${want}`));
}
const h = C.unhex, x = C.hex;

// FIPS-197 Appendix C.1
const k = h('000102030405060708090a0b0c0d0e0f'), p = h('00112233445566778899aabbccddeeff');
const rk = C.aes.expandKey(k);
t('AES-128 encrypt', x(C.aes.encryptBlock(p, rk)), '69c4e0d86a7b0430d8cdb78070b4c55a');
t('AES-128 decrypt', x(C.aes.decryptBlock(h('69c4e0d86a7b0430d8cdb78070b4c55a'), rk)), x(p));
const tr = C.aes.trace(p, k);
t('AES trace last', x(tr[tr.length - 1].state), '69c4e0d86a7b0430d8cdb78070b4c55a');
t('AES trace r1 sub', x(tr.find((s) => s.round === 1 && s.op === 'sub').state), '63cab7040953d051cd60e0e7ba70e18c');
t('AES trace r1 shift', x(tr.find((s) => s.round === 1 && s.op === 'shift').state), '6353e08c0960e104cd70b751bacad0e7');
t('AES trace r1 mix', x(tr.find((s) => s.round === 1 && s.op === 'mix').state), '5f72641557f5bc92f7be3b291db9f91a');
t('AES trace steps', String(tr.length), String(2 + 9 * 4 + 3));
t('S-box[0x53]', C.aes.SBOX[0x53].toString(16), 'ed');
t('inv ops', x(C.aes.invMixColumns(C.aes.mixColumns(p))) + x(C.aes.invShiftRows(C.aes.shiftRows(p))), x(p) + x(p));

// NIST SP 800-38A (AES-128)
const nk = h('2b7e151628aed2a6abf7158809cf4f3c');
const np = h('6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e51');
t('ECB', x(C.ecb.encrypt(np, nk)), '3ad77bb40d7a3660a89ecaf32466ef97f5d3d58503b9699de785895a96fdbaaf');
t('ECB dec', x(C.ecb.decrypt(C.ecb.encrypt(np, nk), nk)), x(np));
const iv = h('000102030405060708090a0b0c0d0e0f');
t('CBC', x(C.cbc.encrypt(np, nk, iv)), '7649abac8119b246cee98e9b12e9197d5086cb9b507219ee95db113a917678b2');
t('CBC dec', x(C.cbc.decrypt(C.cbc.encrypt(np, nk, iv), nk, iv)), x(np));
t('CTR', x(C.ctr.xcrypt(np, nk, h('f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff'))), '874d6191b620e3261bef6864990db6ce9806f66b7970fdff8617187bb9fffdff');

// IEEE 1619 XTS-AES-128 vectors 1 and 2
const z = new Uint8Array(16);
t('XTS v1', x(C.xts.encrypt(new Uint8Array(32), z, z, 0)), '917cf69ebd68b2ec9b9fe9a3eadda692cd43d2f59598ed858c02c2652fbf922e');
const k1 = h('11111111111111111111111111111111'), k2 = h('22222222222222222222222222222222');
const p2 = h('4444444444444444444444444444444444444444444444444444444444444444');
t('XTS v2', x(C.xts.encrypt(p2, k1, k2, 0x3333333333)), 'c454185e6a16936e39334038acef838bfb186fff7480adc4289382ecd6d394f0');
t('XTS dec', x(C.xts.decrypt(C.xts.encrypt(p2, k1, k2, 0x3333333333), k1, k2, 0x3333333333)), x(p2));
const disk = C.rng(7).bytes(1024);
t('XTS disk roundtrip', x(C.xts.decryptDisk(C.xts.encryptDisk(disk, k1, k2), k1, k2)), x(disk));

// SHA-256 / HMAC (RFC 4231 #2) / PBKDF2
t('SHA-256 abc', x(C.sha256(C.utf8('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
t('SHA-256 empty', x(C.sha256(new Uint8Array(0))), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
t('SHA-256 2-block', x(C.sha256(C.utf8('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'))), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
t('HMAC', x(C.hmac(C.utf8('Jefe'), C.utf8('what do ya want for nothing?'))), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
t('PBKDF2 c=1', x(C.pbkdf2(C.utf8('password'), C.utf8('salt'), 1, 32)), '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b');
t('PBKDF2 c=2', x(C.pbkdf2(C.utf8('password'), C.utf8('salt'), 2, 32)), 'ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43');

// helpers
t('bitDiff', String(C.bitDiff(h('ff00'), h('0f01'))), '5');
t('flipBit', x(C.flipBit(h('0000'), 9)), '0040');
t('rng deterministic', x(C.rng(42).bytes(8)), x(C.rng(42).bytes(8)));
t('entropy flat', C.entropy(new Uint8Array(64)).toFixed(1), '0.0');

const t0 = Date.now();
C.xts.encryptDisk(new Uint8Array(16384), k1, k2);
console.log('XTS 16KB: ' + (Date.now() - t0) + 'ms');
console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
