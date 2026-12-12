// Szyfruje stronę aplikacji hasłem i składa stronę logowania.
// Użycie: FORMA_PASS=haslo node tools/lock.mjs app.html index.html
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as c } from 'node:crypto';
const [src, out] = process.argv.slice(2);
const pass = process.env.FORMA_PASS;
if (!src || !out || !pass) { console.error('FORMA_PASS=... node lock.mjs app.html index.html'); process.exit(1); }
const ITER = 600000;
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, readFileSync(src)));
const b64 = u => Buffer.from(u).toString('base64');
const tpl = readFileSync(new URL('./login.html', import.meta.url), 'utf8');
writeFileSync(out, tpl.replace('__SALT__', b64(salt)).replace('__IV__', b64(iv)).replace('__ITER__', ITER).replace('__DATA__', b64(ct)));
console.log('ok', out, ct.length);
