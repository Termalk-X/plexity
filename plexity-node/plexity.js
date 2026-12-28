#!/usr/bin/env node
"use strict";
/* Pelari PleXity untuk Node.js (tanpa dependensi). Pemakaian: node plexity.js berkas.pxy [argumen] */
const fs = require("fs"), path = require("path"), http = require("http"), https = require("https"), crypto = require("crypto"), readline = require("readline");
const Core = require("./plexity-core.js");
const USAGE = "PleXity " + Core.VERSION + " untuk Node.js\n\nPemakaian:\n  plexity berkas.pxy [argumen...]            jalankan program (.tyz = Tinyurz)\n  plexity repl                               konsol interaktif\n  plexity rapikan <berkas|folder> [--tulis|--periksa]   rapikan kode\n  plexity uji [berkas|folder] [--pantau]     jalankan blok uji (ulang otomatis dengan --pantau)\n  plexity apk <alamat-website> [--nama Nama] [--id com.nama.app] [--repo pemilik/repo]   bangun APK otomatis lewat GitHub Actions lalu unduh ke HP\n  plexity pulic-url <nama> [--folder <folder>] [--file <program.pxy>] [--ajukan]   jalankan program situs (bila ada --file), lalu terbitkan ke PlexWeb (plexweb.podu.dev/<nama>); --folder opsional\n  plexity terbitkan <folder> --plexweb <nama>   bangun ke <nama>/ di repo PlexWeb (plexweb.podu.dev/<nama>), lalu git add, commit, push (--ajukan: fork + pull request)\n  plexity bangun <folder> [--keluar dist] [--url https://situsku.id] [--pwa nama] [--plexweb nama]   siapkan folder situs (--pwa: offline, --plexweb: tulis ke plexweb/nama)\n  plexity baru <jenis> <nama>                buat proyek (konsol, web, peladen)\n  plexity layani [folder] [--port 8080]      peladen pratinjau dengan muat ulang otomatis\n  plexity info                               versi dan ringkasan\n\nSecara langsung dengan Node:\n  node plexity.js berkas.pxy [argumen...]   jalankan program (.tyz = Tinyurz)\n  node plexity.js --relay --domain contoh.dev [--port 8080] [--sertifikat c.pem --kunci k.pem]\n                                             jalankan relay terowongan (domain acak untuk peladen.terowongan)\n  node plexity.js --cek berkas.pxy          periksa sintaks saja\n  node plexity.js --versi                    tampilkan versi\n\nProgram yang memakai peladen.jalankan terus berjalan sampai kamu menekan Ctrl+C.";
// situs.terbitkan: memakai alur yang sama dengan "plexity terbitkan" (git add, commit, push; --ajukan: fork + pull request)
async function terbitkanHost(o, dasar) {
  const cp = require("child_process"), awal = dasar || process.cwd();
  const args = [path.resolve(awal, o.folder), "--plexweb", o.nama];
  if (o.pesan !== undefined) args.push("--pesan", o.pesan);
  if (o.ajukan) { args.push("--ajukan"); if (o.ke) args.push("--ke", o.ke); }
  else {
    if (o.tanpa_push) args.push("--tanpa-push");
    let repo = o.repo ? path.resolve(awal, o.repo) : null;
    if (!repo) { const r = cp.spawnSync("git", ["-C", awal, "rev-parse", "--show-toplevel"], { encoding: "utf8" }); if (!r.error && r.status === 0) repo = r.stdout.trim(); }
    if (repo) args.push("--repo", repo);
  }
  const alat = require("./alat.js"); alat.ajukanDilewati = false;
  const kode = await alat.terbitkan(args);
  if (kode) throw new Error("penerbitan gagal (lihat pesan di atas).");
  if (alat.ajukanDilewati) throw new Error("kamu pemilik repo itu, jadi tidak perlu pull request; panggil situs.terbitkan tanpa opsi ajukan.");
}
const args = process.argv.slice(2);
if (!args.length || args[0] === "--bantuan" || args[0] === "-h") { console.log(USAGE); process.exit(args.length ? 0 : 1); }
if (args[0] === "--versi" || args[0] === "-v") { console.log("PleXity " + Core.VERSION); process.exit(0); }
if (["repl", "rapikan", "uji", "bangun", "terbitkan", "pulic-url", "public-url", "apk", "baru", "layani", "info"].includes(args[0])) { require("./alat.js")(args).catch((e) => { console.error("Galat internal: " + (e && e.stack || e)); process.exitCode = 1; }); return; }
if (args[0] === "--relay") { require("./relay.js")(args.slice(1), { http, https, fs, path, crypto }); return; }
let cek = false; if (args[0] === "--cek") { cek = true; args.shift(); }
if (!args.length) { console.error("Sebutkan berkas .pxy yang ingin dijalankan."); process.exit(1); }
const file = path.resolve(args[0]);
let code;
try { code = fs.readFileSync(file, "utf8"); } catch (e) { console.error("Tidak bisa membaca berkas: " + args[0]); process.exit(1); }
if (/\.tyz$/i.test(file)) { try { code = Core.tyzBerkas(code); } catch (e) { console.error("Tinyurz Error: " + e.message); process.exit(1); } }
if (cek) { const err = Core.check(code); if (err) { console.error("PleXity Error: " + err); process.exit(1); } console.log("Sintaks valid."); process.exit(0); }
const base = path.dirname(file);
const io = {
  print: (s) => process.stdout.write(String(s) + "\n"),
  input: (p) => new Promise((res) => { const r = readline.createInterface({ input: process.stdin, output: process.stdout }); r.question(p ? String(p) : "", (ans) => { r.close(); res(ans); }); }),
  stopped: () => false,
  resolve: (b, p) => path.resolve(b || base, p),
  dirname: (p) => path.dirname(p),
  readFile: (p) => fs.promises.readFile(p, "utf8"),
  writeFile: async (p, t) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.writeFile(p, t); },
  appendFile: async (p, t) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.appendFile(p, t); },
  exists: async (p) => fs.existsSync(p),
};
Core.run(code, { io, baseDir: base, argv: args.slice(1), host: { node: { http, https, fs, path, crypto }, galat: (m) => console.error("PleXity Error: " + m), terbitkan: terbitkanHost } }).then((res) => {
  if (res.error) { console.error("PleXity Error: " + res.error); process.exitCode = 1; }
  else if (res.code) process.exitCode = res.code;
}, (e) => { console.error("Galat internal: " + (e && e.stack || e)); process.exitCode = 1; });
