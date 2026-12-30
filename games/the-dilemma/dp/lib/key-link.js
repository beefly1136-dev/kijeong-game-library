/* 다른 컴퓨터에서 제미나이를 잇는 개인 링크. 키를 선생님의 비밀번호로 잠가(PBKDF2 60만 번, AES-GCM 256) 주소의 # 뒤에 담는다.
   # 뒤는 서버로 보내지지 않고, 이 사이트나 저장소 어디에도 키를 두지 않는다. 비밀번호가 없으면 링크만으로는 열 수 없다. */
(function (root) {
  'use strict';
  const C = root.crypto && root.crypto.subtle, E = new TextEncoder(), N = 600000;
  const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), raw = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const lock = async (pw, salt, use) => C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: N }, await C.importKey('raw', E.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [use]);
  root.KeyLink = {
    can: !!C, has: h => /^#gm=[\w-]{60,400}$/.test(h || ''),
    weak: pw => pw.length < 8 ? '비밀번호를 8자 이상으로 정하세요.' : /^\d+$/.test(pw) || /^(.)\1+$/.test(pw) ? '숫자만으로는 쉽게 풀립니다. 글자를 섞으세요.' : '',
    async make(key, pw, base) { const r = root.crypto.getRandomValues(new Uint8Array(28)), c = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv: r.subarray(16) }, await lock(pw, r.subarray(0, 16), 'encrypt'), E.encode(key))), u = new Uint8Array(28 + c.length); u.set(r); u.set(c, 28); return base + '#gm=' + b64(u); },
    /* 비밀번호가 틀리면 null */
    async open(hash, pw) { try { const u = raw(hash.slice(4)); return new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: u.subarray(16, 28) }, await lock(pw, u.subarray(0, 16), 'decrypt'), u.subarray(28))); } catch (_) { return null; } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
