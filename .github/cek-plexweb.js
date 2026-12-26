#!/usr/bin/env node
"use strict";
/* Pemeriksa pull request PlexWeb. Pemakaian: node .github/cek-plexweb.js <cabang-dasar>  (contoh: origin/main) */
const cp = require("child_process");
const dasar = process.argv[2] || "origin/main";
const NAMA = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const DICADANGKAN = new Set(["admin", "api", "www", "plexweb", "plexity", "podu", "root", "index", "sw", "static", "assets", "login", "akun", "docs", "dokumentasi", "terminal", "compiler", "tinyurz"]);
const EKS = /\.(html?|css|js|json|svg|txt|xml|md|webmanifest|png|jpe?g|gif|webp|ico)$/i;
const BATAS_BERKAS = 200, BATAS_FILE = 2 * 1024 * 1024, BATAS_TOTAL = 5 * 1024 * 1024;
const git = (a) => { const r = cp.spawnSync("git", a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); if (r.status !== 0) { console.error("git " + a.join(" ") + " gagal: " + (r.stderr || "").trim()); process.exit(2); } return r.stdout; };
const salah = [], peringatan = [];
const baris = git(["diff", "--raw", "--no-renames", "--no-abbrev", dasar + "...HEAD"]).split("\n").filter(Boolean);
if (!baris.length) { console.log("Tidak ada perubahan berkas."); process.exit(0); }
const namaSitus = new Set(); let total = 0, jumlah = 0;
for (const b of baris) {
  const m = /^:(\d{6}) (\d{6}) [0-9a-f]+ [0-9a-f]+ ([A-Z])\t(.+)$/.exec(b);
  if (!m) { salah.push("Baris diff tidak dikenali: " + b); continue; }
  const [, , modeBaru, status, p] = m;
  const bagian = p.split("/");
  if (bagian[0] !== "plexweb" || bagian.length < 3) { salah.push("Pull request situs hanya boleh mengubah berkas di plexweb/<nama>/..., ditemukan: " + p); continue; }
  const nama = bagian[1];
  if (!NAMA.test(nama)) salah.push("Nama situs '" + nama + "' tidak valid (1-40 huruf kecil, angka, atau tanda hubung; tidak diawali atau diakhiri tanda hubung).");
  if (DICADANGKAN.has(nama)) salah.push("Nama situs '" + nama + "' dicadangkan.");
  namaSitus.add(nama);
  if (status === "D") { peringatan.push("Menghapus berkas situs: " + p + " (butuh tinjauan pemilik repo)"); continue; }
  if (modeBaru === "120000" || modeBaru === "160000") { salah.push("Symlink atau submodule tidak diizinkan: " + p); continue; }
  if (!EKS.test(p) && bagian[bagian.length - 1] !== ".plexity-bangun") salah.push("Jenis berkas tidak diizinkan: " + p);
  if (bagian.slice(2).some((s) => s === "" || s === "." || s === "..")) salah.push("Jalur tidak valid: " + p);
  const ukuran = parseInt(git(["cat-file", "-s", "HEAD:" + p]).trim(), 10);
  if (ukuran > BATAS_FILE) salah.push("Berkas terlalu besar (" + ukuran + " bita, batas " + BATAS_FILE + "): " + p);
  total += ukuran; jumlah++;
  if (status === "M") peringatan.push("Mengubah berkas yang sudah ada: " + p + " (pastikan pengirim memang pemilik situs ini)");
}
if (namaSitus.size > 1) salah.push("Satu pull request hanya boleh berisi satu situs, ditemukan: " + [...namaSitus].join(", "));
if (jumlah > BATAS_BERKAS) salah.push("Terlalu banyak berkas: " + jumlah + " (batas " + BATAS_BERKAS + ").");
if (total > BATAS_TOTAL) salah.push("Ukuran total terlalu besar: " + total + " bita (batas " + BATAS_TOTAL + ").");
for (const n of namaSitus) { const r = cp.spawnSync("git", ["cat-file", "-e", dasar + ":plexweb/" + n], { encoding: "utf8" }); if (r.status === 0) peringatan.push("Folder plexweb/" + n + " sudah ada di cabang dasar: ini pembaruan situs yang sudah ada, bukan situs baru."); }
for (const w of peringatan) console.log("::warning::" + w);
if (salah.length) { for (const e of salah) console.log("::error::" + e); console.log("\nPemeriksaan GAGAL (" + salah.length + " masalah)."); process.exit(1); }
console.log("Pemeriksaan lulus: situs " + [...namaSitus].join(", ") + ", " + jumlah + " berkas, " + total + " bita." + (peringatan.length ? " Ada " + peringatan.length + " peringatan untuk ditinjau." : ""));
