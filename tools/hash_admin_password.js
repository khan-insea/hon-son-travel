#!/usr/bin/env node
/* Tạo bản băm mật khẩu quản trị cho biến môi trường ADMIN_PASSWORD_HASH trên Vercel.
   Chạy:  node tools/hash_admin_password.js
   Nhập mật khẩu (không hiện trên màn hình), dán dòng kết quả vào Vercel. Không lưu mật khẩu ở đâu cả.
   Kèm theo in ra một ADMIN_SESSION_SECRET ngẫu nhiên để ký cookie phiên. */
"use strict";
const crypto = require("crypto"), readline = require("readline");

function hash(pw) {
  const N = 32768, r = 8, p = 1, salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 32, { N, r, p, maxmem: 256 * N * r });
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64url")}$${h.toString("base64url")}`;
}

function ask(q) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = s => { if (s.startsWith(q)) process.stdout.write(s); };
    rl.question(q, a => { rl.close(); process.stdout.write("\n"); resolve(a); });
  });
}

(async () => {
  const a = await ask("Mật khẩu quản trị (ít nhất 12 ký tự): ");
  if (a.length < 12) { console.error("Mật khẩu quá ngắn, cần ít nhất 12 ký tự."); process.exit(1); }
  const b = await ask("Nhập lại mật khẩu: ");
  if (a !== b) { console.error("Hai lần nhập không khớp."); process.exit(1); }
  console.log("\nADMIN_PASSWORD_HASH =\n" + hash(a));
  console.log("\nADMIN_SESSION_SECRET =\n" + crypto.randomBytes(32).toString("base64url"));
  console.log("\nDán hai giá trị trên vào Vercel > Settings > Environment Variables (Production), rồi Redeploy.");
})();
