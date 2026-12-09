// Sinh cặp khoá VAPID (EC P-256) chuẩn RFC 8292 bằng node:crypto (0 thư viện ngoài).
// Chạy: node tools/gen-vapid.mjs
import crypto from 'node:crypto';

const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const pubJwk = publicKey.export({ format: 'jwk' });
const privJwk = privateKey.export({ format: 'jwk' });

const x = Buffer.from(pubJwk.x, 'base64url');
const y = Buffer.from(pubJwk.y, 'base64url');
const pubRaw = Buffer.concat([Buffer.from([0x04]), x, y]).toString('base64url');
const privRaw = privJwk.d;
const cronSecret = crypto.randomBytes(24).toString('base64url');

console.log('# Dán 3 biến môi trường này vào Vercel -> Project Settings -> Environment Variables:');
console.log(`VAPID_PUBLIC_KEY=${pubRaw}`);
console.log(`VAPID_PRIVATE_KEY=${privRaw}`);
console.log(`CRON_SECRET=${cronSecret}`);
