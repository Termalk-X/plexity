"use strict";
/* Alat baris perintah PleXity 11 DF5: repl, rapikan, uji, baru, layani, info. Tanpa dependensi. */
const fs = require("fs"), path = require("path"), http = require("http"), readline = require("readline");
const Core = require("./plexity-core.js");
const ABAI = new Set(["node_modules", ".git", "dist", ".cache"]);
const EKS = /\.(pxy|tyz)$/i;

function kumpulkan(targets, re) {
  const hasil = [];
  const jalan = (p) => {
    let st; try { st = fs.statSync(p); } catch (e) { throw new Error("tidak ditemukan: " + p); }
    if (st.isDirectory()) { for (const n of fs.readdirSync(p).sort()) if (!ABAI.has(n)) jalan(path.join(p, n)); }
    else if (re.test(p)) hasil.push(p);
  };
  for (const t of targets) jalan(t);
  return hasil;
}

/* ---------- rapikan ---------- */
function bersihNode(k, v) { return (k === "line" || k === "col" || k === "ind" || k === "bol") ? undefined : v; }
function astDari(src, tyz) {
  const kode = tyz ? Core.tyzBerkas(src) : src;
  return JSON.stringify(new Core.Parser(new Core.Lexer(kode).tokens()).parse(), bersihNode);
}
function analisisBaris(s, triple) {
  /* mengembalikan {depth, triple, komentar} untuk satu baris, di luar teks dan komentar */
  let depth = 0, i = 0; const n = s.length;
  while (i < n) {
    if (triple) { const k = s.indexOf(triple, i); if (k < 0) return { depth, triple }; i = k + 3; triple = null; continue; }
    const c = s[i];
    if (c === "#") break;
    if (c === '"' || c === "'") {
      if (s.startsWith(c + c + c, i)) { triple = c + c + c; i += 3; continue; }
      const raw = i > 0 && /[rR]/.test(s[i - 1]) && (i < 2 || !/[\w]/.test(s[i - 2])); let j = i + 1;
      while (j < n && s[j] !== c) { if (!raw && s[j] === "\\") j++; j++; }
      i = j + 1; continue;
    }
    if ("([{".includes(c)) depth++; else if (")]}".includes(c)) depth--;
    i++;
  }
  return { depth, triple };
}
function rapikanTeks(src) {
  const lines = src.replace(/\r\n?/g, "\n").split("\n"), out = [], stack = [0];
  let triple = null, depth = 0;
  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    if (triple) { out.push(raw); const a = analisisBaris(raw, triple); triple = a.triple; depth += a.depth; continue; }
    const tegas = raw.replace(/^[ \t]*/, "");
    const lebar = (raw.match(/^[ \t]*/)[0]).replace(/\t/g, "    ").length;
    const a = analisisBaris(raw, null);
    if (tegas === "") { out.push(""); continue; }
    if (idx === 0 && raw.startsWith("#!")) { out.push(raw.replace(/[ \t]+$/, "")); depth += a.depth; triple = a.triple; continue; }
    let baris;
    if (depth > 0) baris = raw.replace(/^\t+/, (m) => "    ".repeat(m.length)).replace(/[ \t]+$/, a.triple ? "$&" : "");
    else {
      let level;
      if (tegas[0] === "#") { level = 0; for (let k = 0; k < stack.length; k++) if (stack[k] <= lebar) level = k; }
      else { while (stack.length > 1 && lebar < stack[stack.length - 1]) stack.pop(); if (lebar > stack[stack.length - 1]) stack.push(lebar); level = stack.length - 1; }
      baris = "    ".repeat(level) + tegas;
      if (!a.triple) baris = baris.replace(/[ \t]+$/, "");
    }
    out.push(baris); depth += a.depth; triple = a.triple; if (depth < 0) depth = 0;
  }
  while (out.length && out[0] === "") out.shift();
  const rapat = []; let kosong = 0;
  for (const l of out) { if (l === "") { kosong++; if (kosong <= 2) rapat.push(l); } else { kosong = 0; rapat.push(l); } }
  while (rapat.length && rapat[rapat.length - 1] === "") rapat.pop();
  return rapat.join("\n") + "\n";
}
function rapikanBerkas(p) {
  const asli = fs.readFileSync(p, "utf8"), tyz = /\.tyz$/i.test(p), baru = rapikanTeks(asli);
  if (baru === asli) return { status: "rapi", baru };
  let a, b;
  try { a = astDari(asli, tyz); } catch (e) { return { status: "galat", alasan: "berkas asli tidak valid: " + e.message.split("\n")[0] }; }
  try { b = astDari(baru, tyz); } catch (e) { return { status: "tidak-aman", alasan: "hasil rapikan tidak valid: " + e.message.split("\n")[0] }; }
  if (a !== b) return { status: "tidak-aman", alasan: "makna program berubah, dilewati" };
  return { status: "berubah", baru };
}
function cmdRapikan(args) {
  const tulis = args.includes("--tulis"), periksa = args.includes("--periksa"), t = args.filter((x) => !x.startsWith("--"));
  if (!t.length) { console.error("Pemakaian: plexity rapikan <berkas|folder...> [--tulis | --periksa]"); return 1; }
  let fl; try { fl = kumpulkan(t, EKS); } catch (e) { console.error(e.message); return 1; }
  if (!fl.length) { console.error("Tidak ada berkas .pxy atau .tyz."); return 1; }
  if (!tulis && !periksa && fl.length === 1) { const r = rapikanBerkas(fl[0]); if (r.baru !== undefined && r.status !== "tidak-aman" && r.status !== "galat") { process.stdout.write(r.baru); return 0; } console.error(fl[0] + ": " + r.alasan); return 1; }
  let perlu = 0, gagal = 0;
  for (const f of fl) {
    const r = rapikanBerkas(f);
    if (r.status === "rapi") console.log("  rapi      " + f);
    else if (r.status === "berubah") { perlu++; if (tulis) { fs.writeFileSync(f, r.baru); console.log("  dirapikan " + f); } else console.log("  perlu     " + f); }
    else { gagal++; console.log("  dilewati  " + f + " (" + r.alasan + ")"); }
  }
  console.log("\n" + fl.length + " berkas: " + (tulis ? perlu + " dirapikan" : perlu + " perlu dirapikan") + ", " + gagal + " dilewati.");
  return (periksa && perlu) || gagal ? 1 : 0;
}

/* ---------- uji ---------- */
async function ujiSekali(args) {
  const t = args.filter((x) => !x.startsWith("--")); if (!t.length) t.push(".");
  let fl; try { fl = kumpulkan(t, EKS); } catch (e) { console.error(e.message); return 1; }
  fl = fl.filter((f) => /^\s*uji\s/m.test(fs.readFileSync(f, "utf8")));
  if (!fl.length) { console.log("Tidak ada berkas dengan blok 'uji'."); return 0; }
  let lulus = 0, gagal = 0, galat = 0;
  for (const f of fl) {
    const keluar = []; const base = path.dirname(path.resolve(f));
    const io = { print: (s) => keluar.push(String(s)), input: async () => "", stopped: () => false, resolve: (b, p) => path.resolve(b || base, p), dirname: (p) => path.dirname(p), readFile: (p) => fs.promises.readFile(p, "utf8"), writeFile: async (p, x) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.writeFile(p, x); }, appendFile: async (p, x) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.appendFile(p, x); }, exists: async (p) => fs.existsSync(p) };
    let kode = fs.readFileSync(f, "utf8"); if (/\.tyz$/i.test(f)) kode = Core.tyzBerkas(kode);
    const r = await Core.run(kode, { io, baseDir: base, argv: [] });
    const m = /Hasil uji: (\d+) lulus, (\d+) gagal/.exec(keluar.join("\n")); const l = m ? +m[1] : 0, g = m ? +m[2] : 0;
    lulus += l; gagal += g;
    if (r.error) { galat++; console.log("  GALAT   " + f + "\n          " + r.error.split("\n")[0]); }
    else if (g) { console.log("  GAGAL   " + f + "  (" + l + " lulus, " + g + " gagal)"); for (const s of keluar) if (/gagal|GAGAL|✗|salah/i.test(s) && !/^Hasil uji/.test(s)) console.log("          " + s); }
    else console.log("  lulus   " + f + "  (" + l + " uji)");
  }
  console.log("\n" + fl.length + " berkas, " + lulus + " uji lulus, " + gagal + " gagal, " + galat + " galat.");
  return gagal || galat ? 1 : 0;
}


async function cmdUji(args) {
  if (!args.includes("--pantau")) return ujiSekali(args);
  const t = args.filter((x) => !x.startsWith("--")); if (!t.length) t.push(".");
  const cap = () => { let fl; try { fl = kumpulkan(t, EKS); } catch (e) { return ""; } return fl.map((f) => { try { const s = fs.statSync(f); return f + ":" + s.mtimeMs + ":" + s.size; } catch (e) { return f; } }).join("|"); };
  let jejak = cap(), jalan = false;
  console.log("Mode pantau: uji dijalankan ulang saat berkas .pxy/.tyz berubah (Ctrl+C untuk berhenti).");
  const putar = async () => { if (jalan) return; jalan = true; try { console.log("\n--- " + new Date().toLocaleTimeString("id-ID") + " ---"); await ujiSekali(args.filter((x) => x !== "--pantau")); } finally { jalan = false; } };
  await putar();
  await new Promise(() => { setInterval(() => { const n = cap(); if (n !== jejak) { jejak = n; putar(); } }, 500); });
  return 0;
}

/* ---------- bangun: siapkan folder situs untuk diterbitkan ---------- */
function ringkasHtml(h) {
  const terlindung = [];
  let s = h.replace(/<(pre|textarea|script|style)\b[\s\S]*?<\/\1\s*>/gi, (m) => { terlindung.push(m); return "\u0000" + (terlindung.length - 1) + "\u0000"; });
  s = s.replace(/<!--(?!\[if|<!)[\s\S]*?-->/g, "");
  s = s.replace(/(<[^>]*>)|([^<]+)/g, (m, tag, teks) => (tag ? tag : teks.replace(/\s+/g, " ")));
  s = s.trim();
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => terlindung[+i]);
}
function ringkasCss(c) { return c.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{};,])\s*/g, "$1").replace(/;}/g, "}").trim(); }
function cmdBangun(args) {
  const zlib = require("zlib");
  const opsi = { keluar: "dist", ringkas: true, timpa: false }, pos = [];
  for (let i = 0; i < args.length; i++) { if (args[i] === "--keluar") { opsi.keluar = args[++i]; opsi.keluarDiberi = true; } else if (args[i] === "--url") opsi.url = String(args[++i] || "").replace(/\/+$/, ""); else if (args[i] === "--pwa") opsi.pwa = String(args[++i] || ""); else if (args[i] === "--plexweb") opsi.plexweb = String(args[++i] || "").trim().toLowerCase(); else if (args[i] === "--tanpa-ringkas") opsi.ringkas = false; else if (args[i] === "--timpa") opsi.timpa = true; else if (args[i] === "--tanpa-petunjuk") opsi.tanpaPetunjuk = true; else if (!args[i].startsWith("--")) pos.push(args[i]); }
  if (opsi.plexweb !== undefined) {
    if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(opsi.plexweb)) { console.error("--plexweb membutuhkan nama 1-40 huruf, angka, atau tanda hubung (tidak diawali atau diakhiri tanda hubung), misalnya --plexweb plek"); return 1; }
    if (!opsi.keluarDiberi) opsi.keluar = path.join("plexweb", opsi.plexweb);
    if (opsi.url === undefined) opsi.url = "https://plexweb.podu.dev/" + opsi.plexweb;
  }
  if (opsi.url !== undefined && !/^https?:\/\/[^\s]+$/.test(opsi.url)) { console.error("--url harus berupa alamat lengkap, misalnya https://situsku.id"); return 1; }
  const src = path.resolve(pos[0] || "situs"), out = path.resolve(opsi.keluar || "dist");
  if (!fs.existsSync(src) || !fs.statSync(src).isDirectory()) { console.error("Folder sumber tidak ditemukan: " + (pos[0] || "situs") + "\nPemakaian: plexity bangun <folder> [--keluar dist] [--url https://situsku.id] [--pwa nama] [--plexweb nama] [--tanpa-ringkas] [--timpa]"); return 1; }
  if (out === src || out.startsWith(src + path.sep) || src.startsWith(out + path.sep)) { console.error("Folder keluaran tidak boleh sama dengan, di dalam, atau membungkus folder sumber."); return 1; }
  const tanda = path.join(out, ".plexity-bangun");
  if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(tanda) && !opsi.timpa) { console.error("Folder keluaran '" + opsi.keluar + "' sudah berisi berkas lain. Pakai --timpa jika memang ingin ditimpa."); return 1; }
  if (fs.existsSync(out) && (fs.existsSync(tanda) || opsi.timpa)) fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(tanda, "dibuat oleh plexity bangun\n");
  if (opsi.pwa !== undefined && !/^[a-z0-9-]{2,30}$/i.test(opsi.pwa)) { console.error("--pwa membutuhkan nama 2-30 huruf, angka, atau tanda hubung, misalnya --pwa situsku"); return 1; }
  if (opsi.pwa !== undefined && fs.existsSync(path.join(src, "sw.js"))) { console.error("Folder sumber sudah punya sw.js; pindahkan atau hapus dulu agar tidak tertimpa."); return 1; }
  let awal = 0, akhir = 0, gz = 0, n = 0; const halaman = [], semua = [];
  const salin = (d, rel) => {
    for (const nm of fs.readdirSync(d).sort()) {
      if (ABAI.has(nm) || nm.startsWith(".")) continue;
      const p = path.join(d, nm), r = path.join(rel, nm), st = fs.statSync(p);
      if (st.isDirectory()) { salin(p, r); continue; }
      let buf = fs.readFileSync(p); awal += buf.length;
      if (opsi.ringkas && /\.html?$/i.test(nm)) buf = Buffer.from(ringkasHtml(buf.toString("utf8")), "utf8");
      else if (opsi.ringkas && /\.css$/i.test(nm)) buf = Buffer.from(ringkasCss(buf.toString("utf8")), "utf8");
      if (opsi.plexweb && /\.html?$/i.test(nm)) buf = Buffer.from(buf.toString("utf8").replace(/(\bsrc=)(["'])(?:\.\/|(?:\.\.\/)*)?plexity-runtime\.js\2/gi, "$1$2/plexity-runtime.js$2"), "utf8");
      const tujuan = path.join(out, r); fs.mkdirSync(path.dirname(tujuan), { recursive: true }); fs.writeFileSync(tujuan, buf);
      semua.push(r.split(path.sep).join("/"));
      if (/\.html?$/i.test(nm) && !/^404\.html?$/i.test(nm)) halaman.push(r.split(path.sep).join("/"));
      akhir += buf.length; if (/\.(html?|css|js|json|svg|txt|xml)$/i.test(nm)) gz += zlib.gzipSync(buf).length; else gz += buf.length; n++;
      if (/\.(html?|css)$/i.test(nm)) console.log("  " + r.padEnd(32) + st.size + " -> " + buf.length + " bayt");
    }
  };
  salin(src, "");
  if (opsi.pwa) {
    const daftar = ["./"].concat(semua.filter((f) => /\.(html?|css|js|json|svg|png|jpe?g|webp|gif|ico|webmanifest|txt|xml)$/i.test(f) && f !== "sitemap.xml"));
    const v = opsi.pwa + "-v1";
    const sw = "/* dibuat oleh plexity bangun --pwa */\nconst VERSI = " + JSON.stringify(v) + ";\nconst BERKAS = " + JSON.stringify(daftar) + ";\nself.addEventListener(\"install\", (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(BERKAS)).then(() => self.skipWaiting())); });\nself.addEventListener(\"activate\", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI && k.indexOf(" + JSON.stringify(opsi.pwa + "-") + ") === 0).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });\nself.addEventListener(\"fetch\", (e) => {\n  if (e.request.method !== \"GET\") return;\n  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const salinan = res.clone(); caches.open(VERSI).then((c) => c.put(e.request, salinan)); return res; }).catch(() => caches.match(BERKAS[0]))));\n});\n";
    fs.writeFileSync(path.join(out, "sw.js"), sw);
    let sisip = 0;
    for (const h of semua.filter((f) => /\.html?$/i.test(f))) {
      const p = path.join(out, h); let t = fs.readFileSync(p, "utf8");
      if (/serviceWorker\.register/.test(t)) continue;
      const naik = "../".repeat(h.split("/").length - 1), tag = '<script>if("serviceWorker"in navigator)navigator.serviceWorker.register(' + JSON.stringify(naik + "sw.js") + ")</script>";
      const i = t.toLowerCase().lastIndexOf("</body>"); t = i >= 0 ? t.slice(0, i) + tag + t.slice(i) : t + tag; fs.writeFileSync(p, t); sisip++;
    }
    console.log("  sw.js                           " + daftar.length + " berkas di-cache, pendaftaran dipasang di " + sisip + " halaman");
  }
  if (opsi.url) {
    const esc = (x) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const loc = (h) => opsi.url + "/" + (h === "index.html" ? "" : h.replace(/\/index\.html$/, "/"));
    fs.writeFileSync(path.join(out, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + halaman.map((h) => "  <url><loc>" + esc(loc(h)) + "</loc></url>").join("\n") + "\n</urlset>\n");
    console.log("  sitemap.xml                     " + halaman.length + " alamat");
  }
  console.log("\n" + n + " berkas ke '" + path.relative(process.cwd(), out) + "'. Ukuran " + awal + " -> " + akhir + " bayt (perkiraan terkompres gzip: " + gz + ").");
  if (opsi.plexweb && opsi.tanpaPetunjuk) console.log("\nAlamat situs: https://plexweb.podu.dev/" + opsi.plexweb);
  else if (opsi.plexweb) console.log("\nAlamat situs: https://plexweb.podu.dev/" + opsi.plexweb + "\nSitus baru tayang setelah folder '" + path.relative(process.cwd(), out) + "' diunggah ke akar repo PlexWeb (Termalk-X/plexweb) sebagai folder " + opsi.plexweb + "/ (git add, commit, push, atau cukup: plexity terbitkan " + (pos[0] || "situs") + " --plexweb " + opsi.plexweb + "); sebelum itu alamatnya masih 404.");
  return 0;
}


/* ---------- terbitkan: bangun ke PlexWeb lalu git add, commit, push ---------- */


/* ---------- pulic-url: jalankan program situs (opsional) lalu terbitkan ke PlexWeb ---------- */
const USAGE_PULIC = "Pemakaian: plexity pulic-url <nama> [--folder <folder>] [--file <program.pxy>] [--ajukan]\n  Contoh: plexity pulic-url plekz --folder situs --file main.pxy\n  --file     program .pxy yang dijalankan lebih dulu untuk membuat isi situs (programnya sendiri tidak ikut diterbitkan)\n  --folder   folder isi situs (opsional). Tanpa --folder: folder situs di samping program, atau folder program itu sendiri; tanpa --file juga: folder situs di folder saat ini\n  --ajukan   untuk repo orang lain: fork + pull request (token di GITHUB_TOKEN)\n  Opsi lain: --pesan \"teks\", --repo <folder klon plexweb>, --ke pemilik/repo@cabang, --pwa nama, --tanpa-push\n  Sintaks lama tetap jalan: plexity terbitkan <folder> --plexweb <nama>\nNama berisi 1-40 huruf kecil, angka, atau tanda hubung.";
function salinTanpaProgram(dari, ke) {
  let n = 0;
  const jalan = (d, r) => { for (const nm of fs.readdirSync(d).sort()) { if (ABAI.has(nm) || nm.startsWith(".")) continue; const p = path.join(d, nm), t = path.join(r, nm); if (fs.statSync(p).isDirectory()) jalan(p, t); else if (!EKS.test(nm)) { fs.mkdirSync(path.dirname(path.join(ke, t)), { recursive: true }); fs.copyFileSync(p, path.join(ke, t)); n++; } } };
  jalan(dari, ""); return n;
}
async function cmdPulicUrl(args) {
  const os = require("os"), https = require("https"), crypto = require("crypto");
  const pos = [], teruskan = []; let folder, file;
  for (let i = 0; i < args.length; i++) {
    const x = args[i];
    if (x === "--folder") folder = args[++i]; else if (x === "--file") file = args[++i];
    else if (["--pesan", "--repo", "--pwa", "--ke", "--url"].includes(x)) { teruskan.push(x, args[++i]); }
    else if (x.startsWith("--")) teruskan.push(x); else pos.push(x);
  }
  let nama = pos[0] === undefined ? "" : String(pos[0]).toLowerCase();
  if (pos.length > 1 && folder === undefined && file === undefined) { folder = pos[0]; nama = String(pos[1]).toLowerCase(); }
  if (folder === "" || file === "" || (args.includes("--folder") && folder === undefined) || (args.includes("--file") && file === undefined)) { console.error("--folder dan --file membutuhkan nilai.\n" + USAGE_PULIC); return 1; }
  if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(nama)) { console.error(USAGE_PULIC); return 1; }
  let sumber, stage = null;
  try {
    if (file !== undefined) {
      const cand = []; if (folder !== undefined) cand.push(path.resolve(folder, file)); cand.push(path.resolve(file));
      const fAbs = cand.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
      if (!fAbs) { console.error("Berkas program tidak ditemukan: " + file + (folder !== undefined ? " (dicari di " + folder + " dan folder saat ini)" : "") + "\n" + USAGE_PULIC); return 1; }
      let code = fs.readFileSync(fAbs, "utf8");
      if (/\.tyz$/i.test(fAbs)) { try { code = Core.tyzBerkas(code); } catch (e) { console.error("Tinyurz Error: " + e.message); return 1; } }
      const base = path.dirname(fAbs);
      const io = { print: (s) => process.stdout.write(String(s) + "\n"), input: (p) => new Promise((res) => { const r = readline.createInterface({ input: process.stdin, output: process.stdout }); r.question(p ? String(p) : "", (ans) => { r.close(); res(ans); }); }), stopped: () => false, resolve: (b, p) => path.resolve(b || base, p), dirname: (p) => path.dirname(p), readFile: (p) => fs.promises.readFile(p, "utf8"), writeFile: async (p, t) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.writeFile(p, t); }, appendFile: async (p, t) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.appendFile(p, t); }, exists: async (p) => fs.existsSync(p) };
      console.log("Menjalankan " + path.relative(process.cwd(), fAbs) + " ...");
      const res = await Core.run(code, { io, baseDir: base, argv: [], host: { node: { http, https, fs, path, crypto }, galat: (m) => console.error("PleXity Error: " + m) } });
      if (res.error) { console.error("PleXity Error: " + res.error); return 1; }
      if (res.code) { console.error("Program berhenti dengan kode " + res.code + "; penerbitan dibatalkan."); return 1; }
      if (folder !== undefined) { sumber = [path.resolve(folder), path.resolve(base, folder)].find((p) => fs.existsSync(p) && fs.statSync(p).isDirectory()); if (!sumber) { console.error("Folder '" + folder + "' tidak ditemukan setelah program dijalankan (dicari di folder saat ini dan di samping program)."); return 1; } }
      else { const s = path.join(base, "situs"); sumber = fs.existsSync(s) && fs.statSync(s).isDirectory() ? s : base; }
      stage = fs.mkdtempSync(path.join(os.tmpdir(), "pulic-url-"));
      const n = salinTanpaProgram(sumber, stage);
      if (!n) { console.error("Folder '" + path.relative(process.cwd(), sumber) + "' tidak berisi berkas situs (selain program .pxy/.tyz). Pastikan program menulis isi situs, misalnya tulis_file(\"index.html\", ...)."); return 1; }
      console.log("Folder situs: " + (path.relative(process.cwd(), sumber) || ".") + " (" + n + " berkas, program tidak ikut)");
      sumber = stage;
    } else {
      sumber = path.resolve(folder === undefined ? "situs" : folder);
      if (!fs.existsSync(sumber) || !fs.statSync(sumber).isDirectory()) { console.error("Folder tidak ditemukan: " + (folder === undefined ? "situs" : folder) + "\n" + USAGE_PULIC); return 1; }
    }
    return await cmdTerbitkan([sumber, "--plexweb", nama].concat(teruskan));
  } finally { if (stage) fs.rmSync(stage, { recursive: true, force: true }); }
}


/* ---------- apk: bangun APK otomatis lewat GitHub Actions ---------- */
const APK_WORKFLOW = "# ============================================================\n#  BANGUN APK: ubah website jadi aplikasi Android (.apk)\n#  Cara pakai: Actions -> Bangun APK -> Run workflow -> isi form -> Run\n#  Hasil: file .apk muncul di menu Releases repo kamu\n# ============================================================\nname: Bangun APK\n\non:\n  workflow_dispatch:          # dijalankan manual lewat tombol \"Run workflow\"\n    inputs:\n      url_situs:\n        description: \"Alamat website (harus diawali https://)\"\n        required: true\n        default: \"https://plexity.podu.dev\"\n      nama_aplikasi:\n        description: \"Nama aplikasi yang tampil di HP\"\n        required: true\n        default: \"PleXity\"\n      id_paket:\n        description: \"ID paket, huruf kecil, contoh: com.namamu.app\"\n        required: true\n        default: \"dev.podu.plexity\"\n      warna_latar:\n        description: \"Warna latar saat aplikasi dibuka (kode hex)\"\n        required: true\n        default: \"#0b0f1a\"\n\npermissions:\n  contents: write             # izin untuk membuat Release\n\njobs:\n  apk:\n    runs-on: ubuntu-latest    # komputer gratis dari GitHub\n    env:\n      URL_SITUS: ${{ inputs.url_situs }}\n      NAMA_APP: ${{ inputs.nama_aplikasi }}\n      ID_PAKET: ${{ inputs.id_paket }}\n      WARNA_LATAR: ${{ inputs.warna_latar }}\n    steps:\n      # 1. Ambil isi repo kamu\n      - name: 1. Ambil isi repo\n        uses: actions/checkout@v4\n\n      # 2. Periksa isian form supaya tidak salah ketik\n      - name: 2. Periksa isian form\n        run: |\n          set -e\n          case \"$URL_SITUS\" in\n            https://*) ;;\n            *) echo \"::error::Alamat website harus diawali https://\"; exit 1 ;;\n          esac\n          if ! [[ \"$ID_PAKET\" =~ ^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$ ]]; then\n            echo \"::error::ID paket harus huruf kecil dan minimal dua bagian dipisah titik, contoh: com.namamu.app\"\n            exit 1\n          fi\n\n      # 3-4. Pasang alat yang dibutuhkan (Node.js dan Java)\n      - name: 3. Pasang Node.js\n        uses: actions/setup-node@v4\n        with:\n          node-version: 20\n\n      - name: 4. Pasang Java\n        uses: actions/setup-java@v4\n        with:\n          distribution: temurin\n          java-version: 17\n\n      # 5. Terima lisensi Android SDK (wajib, kalau tidak build berhenti)\n      - name: 5. Terima lisensi Android SDK\n        run: yes | \"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager\" --licenses > /dev/null || true\n\n      # 6. Buat proyek aplikasi Android dari websitemu (pakai Capacitor)\n      - name: 6. Buat proyek Android\n        run: |\n          set -e\n          mkdir -p \"$RUNNER_TEMP/apk/www\"\n          cd \"$RUNNER_TEMP/apk\"\n          echo '<!doctype html><meta charset=\"utf-8\"><title>Memuat</title><p>Memuat ...</p>' > www/index.html\n          npm init -y\n          npm install @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6\n          node -e '\n            const host = new URL(process.env.URL_SITUS).hostname;\n            const cfg = {\n              appId: process.env.ID_PAKET,\n              appName: process.env.NAMA_APP,\n              webDir: \"www\",\n              server: { url: process.env.URL_SITUS, cleartext: false, allowNavigation: [host, \"*.\" + host] },\n              android: { backgroundColor: process.env.WARNA_LATAR }\n            };\n            require(\"fs\").writeFileSync(\"capacitor.config.json\", JSON.stringify(cfg, null, 2));\n          '\n          npx cap add android\n          npx cap sync android\n\n      # 7. Pasang ikon (opsional): taruh icon.png atau icon-512.png di repo\n      - name: 7. Pasang ikon aplikasi\n        continue-on-error: true\n        run: |\n          set -e\n          res=\"$RUNNER_TEMP/apk/android/app/src/main/res\"\n          src=\"\"\n          for f in icon.png icon-512.png; do\n            if [ -f \"$GITHUB_WORKSPACE/$f\" ]; then src=\"$GITHUB_WORKSPACE/$f\"; break; fi\n          done\n          if [ -z \"$src\" ]; then echo \"Tidak ada icon.png, pakai ikon bawaan.\"; exit 0; fi\n          for d in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do\n            IFS=: read -r nama kecil besar <<< \"$d\"\n            convert \"$src\" -resize \"${kecil}x${kecil}\" \"$res/mipmap-$nama/ic_launcher.png\"\n            convert \"$src\" -resize \"${kecil}x${kecil}\" \"$res/mipmap-$nama/ic_launcher_round.png\"\n            isi=$((besar * 66 / 100))\n            convert \"$src\" -resize \"${isi}x${isi}\" -background none -gravity center -extent \"${besar}x${besar}\" \"$res/mipmap-$nama/ic_launcher_foreground.png\"\n          done\n\n      # 8. Bangun file APK (langkah terlama, sekitar 3-5 menit)\n      - name: 8. Bangun file APK\n        run: |\n          cd \"$RUNNER_TEMP/apk/android\"\n          chmod +x gradlew\n          ./gradlew assembleDebug --no-daemon\n\n      # 9. Taruh APK di menu Releases supaya mudah diunduh dari HP\n      - name: 9. Simpan APK ke Releases\n        env:\n          GH_TOKEN: ${{ github.token }}\n        run: |\n          cp \"$RUNNER_TEMP/apk/android/app/build/outputs/apk/debug/app-debug.apk\" \"$RUNNER_TEMP/aplikasi.apk\"\n          gh release create \"apk-${{ github.run_number }}\" \"$RUNNER_TEMP/aplikasi.apk#aplikasi.apk\" \\\n            --repo \"$GITHUB_REPOSITORY\" \\\n            --title \"$NAMA_APP APK #${{ github.run_number }}\" \\\n            --notes \"APK debug yang membuka $URL_SITUS. Pembaruan website langsung terlihat tanpa memasang ulang.\"\n\n      # 10. Simpan juga sebagai file unduhan di halaman run (cadangan)\n      - name: 10. Simpan cadangan\n        uses: actions/upload-artifact@v4\n        with:\n          name: apk-aplikasi\n          path: ${{ runner.temp }}/apk/android/app/build/outputs/apk/debug/app-debug.apk\n";
const KATA_JAVA = new Set(["abstract","assert","boolean","break","byte","case","catch","char","class","const","continue","default","do","double","else","enum","extends","final","finally","float","for","goto","if","implements","import","instanceof","int","interface","long","native","new","package","private","protected","public","return","short","static","strictfp","super","switch","synchronized","this","throw","throws","transient","try","void","volatile","while","true","false","null"]);
const USAGE_APK = "Pemakaian: plexity apk <alamat-website> [--nama \"Nama App\"] [--id com.nama.app] [--warna '#0b0f1a'] [--repo pemilik/repo] [--keluar folder-atau-berkas]\n  Contoh: plexity apk https://tutor.devs.surf\n  Membuat APK yang membuka website itu: workflow GitHub Actions dipasang ke repomu, dijalankan, ditunggu, lalu APK diunduh.\n  --nama     nama aplikasi (bawaan: dari nama domain)\n  --id       ID paket (bawaan: domain dibalik, tutor.devs.surf menjadi surf.devs.tutor)\n  --warna    warna latar saat aplikasi dibuka (bawaan #0b0f1a); tulis dalam tanda kutip karena # dianggap komentar oleh shell\n  --repo     repo GitHub tempat APK dibangun (bawaan: remote origin repo git saat ini)\n  --cabang   cabang tujuan workflow (bawaan: cabang utama repo)\n  --keluar   tempat menyimpan APK (bawaan: ~/storage/downloads bila ada, selain itu folder saat ini)\n  --perbarui timpa workflow apk.yml yang sudah ada di repo dengan versi terbaru\n  --tanpa-git  tulis workflow lewat API GitHub, bukan lewat git commit + push (bawaan: git bila dijalankan di klon repo itu)\n  --tanpa-tunggu  hanya menjalankan workflow, tidak menunggu dan tidak mengunduh\n  --tanpa-unduh   menunggu sampai selesai, tetapi tidak mengunduh APK\n  Token GitHub di variabel GITHUB_TOKEN (scope repo dan workflow).";
function apkIdDariDomain(host) {
  const bagian = host.toLowerCase().replace(/^www\./, "").split(".").filter(Boolean).reverse().map((s) => s.replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "")).filter(Boolean).map((s) => (/^[0-9]/.test(s) ? "a" + s : s)).map((s) => (KATA_JAVA.has(s) ? s + "_" : s));
  return bagian.length >= 2 ? bagian.join(".") : null;
}
function apkNamaDariDomain(host) {
  const h = host.toLowerCase().split(".").filter(Boolean);
  const n = (h.length > 2 && h[0] === "www" ? h[1] : h[0]) || "Aplikasi";
  return n.split(/[-_]+/).filter(Boolean).map((s) => s[0].toUpperCase() + s.slice(1)).join(" ") || "Aplikasi";
}
async function cmdApk(args) {
  const pos = []; const o = { tunggu: true, unduh: true, perbarui: false };
  for (let i = 0; i < args.length; i++) {
    const x = args[i];
    if (x === "--nama") o.nama = args[++i]; else if (x === "--id") o.id = args[++i]; else if (x === "--warna") o.warna = args[++i];
    else if (x === "--repo") o.repo = args[++i]; else if (x === "--cabang") o.cabang = args[++i]; else if (x === "--keluar") o.keluar = args[++i];
    else if (x === "--perbarui") o.perbarui = true; else if (x === "--tanpa-git") o.tanpaGit = true; else if (x === "--tanpa-tunggu") o.tunggu = false; else if (x === "--tanpa-unduh") o.unduh = false;
    else if (x.startsWith("--")) { console.error("Opsi tidak dikenal: " + x + "\n" + USAGE_APK); return 1; } else pos.push(x);
  }
  const url = pos[0];
  let host;
  try { const u = new URL(url || ""); if (u.protocol !== "https:") throw new Error("x"); host = u.hostname; } catch (e) { console.error("Alamat website harus lengkap dan diawali https://\n" + USAGE_APK); return 1; }
  const nama = (o.nama || apkNamaDariDomain(host)).trim(), idPaket = (o.id || apkIdDariDomain(host) || "").trim(), warna = (o.warna || "#0b0f1a").trim();
  if (!nama || /[\r\n"]/.test(nama)) { console.error("--nama tidak boleh kosong atau memuat tanda kutip."); return 1; }
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(idPaket)) { console.error("ID paket '" + idPaket + "' tidak valid. Pakai huruf kecil dengan minimal dua bagian dipisah titik, misalnya com.namamu.app (--id)."); return 1; }
  if (!/^#[0-9a-fA-F]{6}$/.test(warna)) { console.error("--warna harus berupa kode hex seperti #0b0f1a."); return 1; }
  const token = process.env.GITHUB_TOKEN || process.env.PLEXITY_TOKEN;
  if (!token) { console.error("Isi token GitHub lewat variabel lingkungan, jangan di baris perintah:\n  export GITHUB_TOKEN=ghp_xxx   (token klasik dengan scope repo dan workflow)\nlalu jalankan perintah ini lagi."); return 1; }
  let repo = o.repo;
  if (!repo) {
    const r = require("child_process").spawnSync("git", ["config", "--get", "remote.origin.url"], { encoding: "utf8" });
    const m = r.status === 0 && /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\s*$/.exec(r.stdout);
    if (!m) { console.error("Repo GitHub tidak ditemukan. Jalankan di dalam folder repo git, atau pakai --repo pemilik/repo."); return 1; }
    repo = m[1] + "/" + m[2];
  }
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { console.error("--repo berbentuk pemilik/repo."); return 1; }
  const base = (process.env.PLEXITY_GITHUB_API || "https://api.github.com").replace(/\/+$/, ""), jeda = Number(process.env.PLEXITY_APK_JEDA) || 10000;
  const tidur = (ms) => new Promise((res) => setTimeout(res, ms)), mulai = Date.now();
  const mnt = () => { const s = Math.floor((Date.now() - mulai) / 1000); return "[" + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + "]"; };
  const gh = async (met, jalur, badan, opsi) => {
    opsi = opsi || {};
    const r = await fetch(jalur.startsWith("http") ? jalur : base + jalur, { method: met, redirect: "follow", headers: Object.assign({ Authorization: "Bearer " + token, Accept: opsi.accept || "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json", "User-Agent": "plexity-cli" }, opsi.headers || {}), body: badan ? JSON.stringify(badan) : undefined });
    if (opsi.mentah) return r;
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* bukan JSON */ }
    if (!r.ok && !(opsi.boleh || []).includes(r.status)) { let msg = j && j.message ? j.message : "HTTP " + r.status; if (r.status === 401) msg = "token ditolak (tidak valid atau kedaluwarsa)"; if (r.status === 403) msg += " (token belum punya izin yang cukup. Token klasik: centang scope repo dan workflow. Token fine-grained: beri izin Actions, Contents, dan Workflows = Read and write untuk repo ini)"; const e = new Error(msg); e.status = r.status; throw e; }
    return { status: r.status, json: j, text: t };
  };
  try {
    const info = (await gh("GET", "/repos/" + repo, null, { boleh: [404] }));
    if (info.status === 404) { console.error("Repo " + repo + " tidak ditemukan, atau token tidak punya akses ke sana."); return 1; }
    const cabang = o.cabang || info.json.default_branch || "main";
    console.log("Repo: " + repo + " (cabang " + cabang + ")\nWebsite: " + url + "\nAplikasi: " + nama + " (" + idPaket + ")");
    const jalurWf = ".github/workflows/apk.yml";
    const ada = await gh("GET", "/repos/" + repo + "/contents/" + jalurWf + "?ref=" + encodeURIComponent(cabang), null, { boleh: [404] });
    let pasang = false, sha;
    if (ada.status === 404) pasang = true;
    else { sha = ada.json.sha; const lama = Buffer.from(ada.json.content || "", "base64").toString("utf8"); if (lama !== APK_WORKFLOW) { if (o.perbarui) pasang = true; else console.log("Workflow apk.yml di repo berbeda dari bawaan; dipakai apa adanya (--perbarui untuk menimpa)."); } }
    if (pasang) {
      const cp = require("child_process");
      const git = (a) => cp.spawnSync("git", a, { encoding: "utf8" });
      let lokal = null;
      if (!o.tanpaGit) {
        const top = git(["rev-parse", "--show-toplevel"]);
        if (top.status === 0) {
          const t = top.stdout.trim(), asal = git(["-C", t, "config", "--get", "remote.origin.url"]), m = asal.status === 0 && /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\s*$/.exec(asal.stdout);
          const br = git(["-C", t, "rev-parse", "--abbrev-ref", "HEAD"]).stdout.trim();
          if (m && (m[1] + "/" + m[2]).toLowerCase() === repo.toLowerCase() && br === cabang) lokal = t;
        }
      }
      console.log((sha ? "Memperbarui" : "Memasang") + " workflow " + jalurWf + (lokal ? " lewat git (commit + push) ..." : " lewat API GitHub ..."));
      if (lokal) {
        const tujuanBerkas = path.join(lokal, jalurWf);
        fs.mkdirSync(path.dirname(tujuanBerkas), { recursive: true }); fs.writeFileSync(tujuanBerkas, APK_WORKFLOW);
        let r = git(["-C", lokal, "add", "--", jalurWf]); if (r.status !== 0) throw new Error("git add gagal: " + (r.stderr || "").trim());
        const dif = git(["-C", lokal, "diff", "--cached", "--quiet", "--", jalurWf]);
        if (dif.status !== 0) { r = cp.spawnSync("git", ["-C", lokal, "commit", "-m", "Workflow bangun APK (plexity apk)", "--", jalurWf], { stdio: "inherit" }); if (r.status !== 0) throw new Error("git commit gagal."); }
        r = cp.spawnSync("git", ["-C", lokal, "push", "origin", cabang], { stdio: "inherit" });
        if (r.status !== 0) throw new Error("git push gagal. Jalankan git pull lebih dulu, lalu ulangi perintah ini (atau pakai --tanpa-git untuk menulis lewat API).");
        let sama = false;
        for (let k = 0; k < 15 && !sama; k++) { const c2 = await gh("GET", "/repos/" + repo + "/contents/" + jalurWf + "?ref=" + encodeURIComponent(cabang), null, { boleh: [404] }); sama = c2.status === 200 && Buffer.from(c2.json.content || "", "base64").toString("utf8") === APK_WORKFLOW; if (!sama) await tidur(Math.min(jeda, 3000)); }
        if (!sama) throw new Error("workflow sudah di-push, tetapi belum terbaca di GitHub. Coba lagi sebentar lagi.");
      } else {
        try { await gh("PUT", "/repos/" + repo + "/contents/" + jalurWf, { message: "Workflow bangun APK (plexity apk)", content: Buffer.from(APK_WORKFLOW, "utf8").toString("base64"), branch: cabang, sha }); }
        catch (e) { if (e.status === 403 || e.status === 404 || e.status === 409 || e.status === 422) throw new Error("gagal menulis workflow lewat API (HTTP " + e.status + ": " + e.message.split(" (token belum")[0] + "). Penyebab umum: akun pemilik token tidak punya izin tulis ke " + repo + ", atau token tanpa scope repo dan workflow. Alternatif: jalankan di dalam folder klon repo itu supaya workflow ditulis lewat git push."); throw e; }
      }
    }
    const daftarId = async () => { const r = await gh("GET", "/repos/" + repo + "/actions/workflows/apk.yml/runs?event=workflow_dispatch&branch=" + encodeURIComponent(cabang) + "&per_page=5", null, { boleh: [404] }); return r.status === 404 ? [] : (r.json.workflow_runs || []); };
    const idAwal = Math.max(0, ...(await daftarId()).map((r) => r.id));
    let terkirim = false;
    for (let k = 0; k < 8 && !terkirim; k++) {
      const r = await gh("POST", "/repos/" + repo + "/actions/workflows/apk.yml/dispatches", { ref: cabang, inputs: { url_situs: url, nama_aplikasi: nama, id_paket: idPaket, warna_latar: warna } }, { boleh: [404, 422] });
      if (r.status === 404) { if (k === 7) throw new Error("workflow apk.yml belum terbaca GitHub di cabang " + cabang + "."); await tidur(Math.min(jeda, 5000)); continue; }
      if (r.status === 422) throw new Error("workflow ditolak: " + ((r.json && r.json.message) || "isian tidak cocok") + ". Jika apk.yml di repo versi lama, jalankan lagi dengan --perbarui.");
      terkirim = true;
    }
    console.log(mnt() + " Workflow dijalankan.");
    if (!o.tunggu) { console.log("Pantau di https://github.com/" + repo + "/actions"); return 0; }
    let run = null;
    for (let k = 0; k < 60 && !run; k++) { await tidur(jeda); run = (await daftarId()).find((r) => r.id > idAwal) || null; }
    if (!run) throw new Error("run baru tidak muncul di GitHub Actions. Cek https://github.com/" + repo + "/actions");
    console.log(mnt() + " Run #" + run.run_number + ": " + run.html_url);
    let terakhir = "";
    for (let k = 0; k < 400; k++) {
      run = (await gh("GET", "/repos/" + repo + "/actions/runs/" + run.id)).json;
      const jobs = (await gh("GET", "/repos/" + repo + "/actions/runs/" + run.id + "/jobs")).json.jobs || [];
      const langkah = jobs.length ? (jobs[0].steps || []).find((s) => s.status === "in_progress") : null;
      const teks = run.status === "completed" ? "selesai" : (langkah ? langkah.name : run.status === "queued" ? "mengantre" : "menyiapkan");
      if (teks !== terakhir) { console.log(mnt() + " " + (run.status === "completed" ? "Selesai: " + run.conclusion : "Sedang: " + teks)); terakhir = teks; }
      if (run.status === "completed") break;
      await tidur(jeda);
    }
    if (run.status !== "completed") throw new Error("waktu tunggu habis; pantau di " + run.html_url);
    if (run.conclusion !== "success") {
      const jobs = (await gh("GET", "/repos/" + repo + "/actions/runs/" + run.id + "/jobs")).json.jobs || [], j = jobs.find((x) => x.conclusion === "failure") || jobs[0];
      const sg = j && (j.steps || []).find((s) => s.conclusion === "failure");
      console.error("\nBuild gagal" + (sg ? " di langkah: " + sg.name : "") + ".");
      try { const lg = await gh("GET", "/repos/" + repo + "/actions/jobs/" + j.id + "/logs", null, { mentah: true }); if (lg.ok) { const baris = (await lg.text()).split("\n").filter((l) => l.trim()); console.error("--- 25 baris terakhir ---\n" + baris.slice(-25).join("\n")); } } catch (e) { /* log tidak tersedia */ }
      console.error("\nLog lengkap: " + run.html_url); return 1;
    }
    const rel = await gh("GET", "/repos/" + repo + "/releases/tags/apk-" + run.run_number, null, { boleh: [404] });
    if (rel.status === 404) throw new Error("rilis apk-" + run.run_number + " tidak ditemukan. APK juga tersedia sebagai artifact di " + run.html_url);
    const aset = (rel.json.assets || []).find((a) => /\.apk$/i.test(a.name));
    if (!aset) throw new Error("berkas APK tidak ada di rilis " + rel.json.html_url);
    console.log(mnt() + " APK siap: " + rel.json.html_url);
    if (!o.unduh) return 0;
    const slug = nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "aplikasi";
    let tujuan = o.keluar;
    if (!tujuan) { const dl = path.join(require("os").homedir(), "storage", "downloads"); tujuan = fs.existsSync(dl) ? dl : process.cwd(); }
    tujuan = path.resolve(tujuan);
    if (fs.existsSync(tujuan) && fs.statSync(tujuan).isDirectory()) tujuan = path.join(tujuan, slug + ".apk");
    else fs.mkdirSync(path.dirname(tujuan), { recursive: true });
    const r = await gh("GET", "/repos/" + repo + "/releases/assets/" + aset.id, null, { mentah: true, accept: "application/octet-stream" });
    if (!r.ok) throw new Error("gagal mengunduh APK (HTTP " + r.status + ").");
    const buf = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(tujuan, buf);
    console.log(mnt() + " Tersimpan: " + tujuan + " (" + Math.round(buf.length / 1024) + " KB)\nBuka berkasnya di HP dan izinkan pemasangan dari sumber tidak dikenal.");
    return 0;
  } catch (e) { console.error("apk gagal: " + (e && e.message || e)); return 1; }
}

/* ---------- terbitkan --ajukan: fork + pull request ke repo orang lain ---------- */
const PINDAH = "PlexWeb pindah! Sejak PleXity 14.3 GE, situs komunitas diterbitkan di https://plexweb.podu.dev/<nama> (repo Termalk-X/plexweb), bukan lagi di plexity.podu.dev/plexweb/<nama>. Situs yang sudah terbit di alamat lama tetap bisa dibuka selama foldernya belum dihapus dari repo PleXity.";
const NAMA_DICADANGKAN = ["admin", "api", "www", "plexweb", "plexity", "podu", "root", "index", "sw", "static", "assets", "login", "akun", "docs", "dokumentasi", "terminal", "compiler", "tinyurz", "cname", "readme", "github", "nojekyll", "robots", "404", "favicon"];
const EKS_PLEXWEB = /\.(html?|css|js|json|svg|txt|xml|md|webmanifest|png|jpe?g|gif|webp|ico)$/i;
async function ajukanKeGitHub({ nama, sumber, ke, pwa }) {
  const os = require("os");
  const m = /^([\w.-]+)\/([\w.-]+)(?:@([\w./-]+))?$/.exec(ke);
  if (!m) { console.error("--ke berbentuk pemilik/repo atau pemilik/repo@cabang, misalnya Termalk-X/plexweb@main"); return 1; }
  const up = m[1] + "/" + m[2], cab = m[3] || "main", uo = m[1];
  if (/^Termalk-X\/plexity$/i.test(up)) { console.error(PINDAH + "\nJalankan tanpa --ke, atau pakai --ke Termalk-X/plexweb@main."); return 1; }
  if (NAMA_DICADANGKAN.includes(nama)) { console.error("Nama '" + nama + "' dicadangkan. Pilih nama lain."); return 1; }
  const token = process.env.GITHUB_TOKEN || process.env.PLEXITY_TOKEN;
  if (!token) { console.error("Isi token GitHub lewat variabel lingkungan, jangan di baris perintah:\n  export GITHUB_TOKEN=ghp_xxx   (token klasik dengan scope public_repo)\nlalu jalankan perintah ini lagi."); return 1; }
  const base = (process.env.PLEXITY_GITHUB_API || "https://api.github.com").replace(/\/+$/, "");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "plexweb-"));
  try {
    const keluar = path.join(tmp, "plexweb", nama), arg = [sumber, "--plexweb", nama, "--keluar", keluar, "--tanpa-petunjuk"]; if (pwa) arg.push("--pwa", pwa);
    const k = cmdBangun(arg); if (k) return k;
    const berkas = []; let total = 0;
    const kumpul = (d, rel) => { for (const nm of fs.readdirSync(d).sort()) { if (nm === ".plexity-bangun") continue; const p = path.join(d, nm), r = rel ? rel + "/" + nm : nm; if (fs.statSync(p).isDirectory()) kumpul(p, r); else { const buf = fs.readFileSync(p); total += buf.length; berkas.push({ path: nama + "/" + r, buf }); } } };
    kumpul(keluar, "");
    const salah = berkas.filter((b) => !EKS_PLEXWEB.test(b.path));
    if (salah.length) { console.error("Jenis berkas tidak diizinkan di PlexWeb: " + salah.slice(0, 5).map((b) => b.path).join(", ") + "\nDiizinkan: html, css, js, json, svg, txt, xml, md, webmanifest, dan gambar."); return 1; }
    if (!berkas.length || berkas.length > 200 || total > 5 * 1024 * 1024) { console.error("Situs harus berisi 1-200 berkas dan tidak lebih dari 5 MB (sekarang " + berkas.length + " berkas, " + total + " bita)."); return 1; }
    const gh = async (met, jalur, badan, boleh404) => {
      const r = await fetch(base + jalur, { method: met, headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json", "User-Agent": "plexity-cli" }, body: badan ? JSON.stringify(badan) : undefined });
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* bukan JSON */ }
      if (r.status === 404 && boleh404) return null;
      if (!r.ok) { let msg = j && j.message ? j.message : "HTTP " + r.status; if (j && j.errors && j.errors.length) msg += " (" + j.errors.map((x) => x.message || x.code || x).join("; ") + ")"; if (r.status === 401) msg = "token ditolak (tidak valid atau kedaluwarsa)"; const e = new Error(msg); e.status = r.status; throw e; }
      return j;
    };
    const tidur = (ms) => new Promise((res) => setTimeout(res, ms));
    const login = (await gh("GET", "/user")).login;
    if (login.toLowerCase() === uo.toLowerCase()) { module.exports.ajukanDilewati = true; console.log("Kamu pemilik repo " + up + ", jadi tidak perlu pull request. Pakai: plexity pulic-url " + nama + " --folder " + sumber + " --repo <folder klon plexweb>"); return 0; }
    if (await gh("GET", "/repos/" + up + "/contents/" + nama + "?ref=" + encodeURIComponent(cab), null, true)) { console.error("Nama '" + nama + "' sudah dipakai di PlexWeb. Pilih nama lain."); return 1; }
    console.log("Nama '" + nama + "' tersedia. Menyiapkan fork di akunmu (" + login + ") ...");
    const fk = await gh("POST", "/repos/" + up + "/forks", { default_branch_only: true }), forkFull = fk.full_name;
    let siap = false; for (let i = 0; i < 20; i++) { if (await gh("GET", "/repos/" + forkFull, null, true)) { siap = true; break; } await tidur(1500); }
    if (!siap) { console.error("Fork belum siap setelah menunggu; coba lagi sebentar lagi."); return 1; }
    const induk = (await gh("GET", "/repos/" + up + "/git/ref/heads/" + encodeURIComponent(cab))).object.sha, cm = await gh("GET", "/repos/" + up + "/git/commits/" + induk), entri = [];
    for (const b of berkas) { const bl = await gh("POST", "/repos/" + forkFull + "/git/blobs", { content: b.buf.toString("base64"), encoding: "base64" }); entri.push({ path: b.path, mode: "100644", type: "blob", sha: bl.sha }); }
    const tr = await gh("POST", "/repos/" + forkFull + "/git/trees", { base_tree: cm.tree.sha, tree: entri }), judul = "Situs PlexWeb: " + nama;
    const nc = await gh("POST", "/repos/" + forkFull + "/git/commits", { message: judul, tree: tr.sha, parents: [induk] }), cabangPR = "plexweb-" + nama;
    try { await gh("POST", "/repos/" + forkFull + "/git/refs", { ref: "refs/heads/" + cabangPR, sha: nc.sha }); } catch (e) { if (e.status === 422) await gh("PATCH", "/repos/" + forkFull + "/git/refs/heads/" + cabangPR, { sha: nc.sha, force: true }); else throw e; }
    const badan = "Mengajukan situs baru di PlexWeb.\n\n- Alamat setelah digabung: https://plexweb.podu.dev/" + nama + "\n- Jumlah berkas: " + berkas.length + "\n- Ukuran: " + total + " bita\n- Dibuat dengan `plexity pulic-url " + nama + " --folder " + path.basename(sumber) + " --ajukan`\n\nPemilik repo: tinjau isi `" + nama + "/` sebelum menggabungkan.";
    let pr; try { pr = await gh("POST", "/repos/" + up + "/pulls", { title: judul, head: login + ":" + cabangPR, base: cab, body: badan, maintainer_can_modify: true }); }
    catch (e) { if (e.status === 422 && /already exists/i.test(e.message)) { const l = await gh("GET", "/repos/" + up + "/pulls?state=open&head=" + encodeURIComponent(login + ":" + cabangPR)); pr = l && l[0]; if (!pr) throw e; console.log("Pull request untuk nama ini sudah ada; isinya diperbarui dengan versi terbaru."); } else throw e; }
    console.log("\nPull request siap: " + pr.html_url + "\nSitusmu tayang di https://plexweb.podu.dev/" + nama + " setelah pemilik repo menggabungkannya dan GitHub Pages selesai membangun (sekitar 1-2 menit).");
    return 0;
  } catch (e) { console.error("ajukan gagal: " + (e.message || e)); return 1; }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

async function cmdTerbitkan(args) {
  const cp = require("child_process");
  const pos = []; let nama, pesan, repo, tanpaPush = false, pwa, ajukan = false, ke = "Termalk-X/plexweb@main";
  for (let i = 0; i < args.length; i++) { const x = args[i]; if (x === "--plexweb") nama = String(args[++i] || "").trim().toLowerCase(); else if (x === "--pesan") pesan = String(args[++i] || ""); else if (x === "--repo") repo = args[++i]; else if (x === "--pwa") pwa = args[++i]; else if (x === "--tanpa-push") tanpaPush = true; else if (x === "--ajukan") ajukan = true; else if (x === "--ke") ke = String(args[++i] || ""); else if (!x.startsWith("--")) pos.push(x); }
  if (nama === undefined && pos.length > 1) nama = pos[1].toLowerCase();
  if (!nama || !/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(nama)) { console.error("Pemakaian: plexity pulic-url <nama> [--folder <folder>] [--file <program.pxy>] [--ajukan]\n        (sintaks lama) plexity terbitkan <folder> --plexweb <nama> [--pesan \"teks\"] [--repo folder] [--pwa nama] [--tanpa-push]\n        plexity terbitkan <folder> --plexweb <nama> --ajukan [--ke pemilik/repo@cabang]   (fork + pull request, token di GITHUB_TOKEN)\nContoh: plexity terbitkan situs --plexweb plek\nNama berisi 1-40 huruf, angka, atau tanda hubung."); return 1; }
  if (ajukan) return ajukanKeGitHub({ nama, sumber: pos[0] || "situs", ke, pwa });
  const git = (a, o) => cp.spawnSync("git", a, Object.assign({ encoding: "utf8" }, o || {}));
  let top = repo ? path.resolve(repo) : null;
  if (!top) { const r = git(["rev-parse", "--show-toplevel"]); if (r.error || r.status !== 0) { console.error("Jalankan perintah ini di dalam folder repo git PleXity, atau tambahkan --repo <folder repo>."); return 1; } top = r.stdout.trim(); }
  else if (!fs.existsSync(path.join(top, ".git"))) { console.error("Folder bukan repo git: " + top); return 1; }
  if (NAMA_DICADANGKAN.includes(nama)) { console.error("Nama '" + nama + "' dicadangkan. Pilih nama lain."); return 1; }
  const asal = git(["-C", top, "remote", "get-url", "origin"]);
  if (asal.status === 0 && /[:/]Termalk-X\/plexity(\.git)?\s*$/i.test(asal.stdout)) { console.error(PINDAH + "\nRepo ini (" + asal.stdout.trim() + ") bukan lagi tempat PlexWeb. Jalankan dari klon Termalk-X/plexweb, atau tambahkan --repo <folder klon plexweb>."); return 1; }
  const keluar = path.join(top, nama), arg = [pos[0] || "situs", "--plexweb", nama, "--keluar", keluar, "--timpa", "--tanpa-petunjuk"]; if (pwa) arg.push("--pwa", pwa);
  const k = cmdBangun(arg); if (k) return k;
  const rel = nama;
  const penanda = ":(exclude)" + rel.split(path.sep).join("/") + "/.plexity-bangun", ruang = [rel.split(path.sep).join("/"), penanda];
  let r = git(["-C", top, "add", "-A", "--", ...ruang]); if (r.status !== 0) { console.error("git add gagal: " + (r.stderr || "").trim()); return 1; }
  const diff = git(["-C", top, "diff", "--cached", "--quiet", "--", ...ruang]);
  if (diff.status === 0) { console.log("\nTidak ada perubahan untuk di-commit; situs sudah sama dengan yang ada di repo."); }
  else { r = git(["-C", top, "commit", "-m", pesan || ("situs " + nama), "--", ...ruang], { stdio: "inherit" }); if (r.status !== 0) { console.error("git commit gagal."); return 1; } }
  if (tanpaPush) { console.log("\nDilewati: git push (--tanpa-push). Jalankan sendiri: git -C " + top + " push"); return 0; }
  console.log("\nMengirim ke GitHub (git push)...");
  r = git(["-C", top, "push"], { stdio: "inherit" }); if (r.status !== 0) { console.error("git push gagal. Situs sudah di-commit lokal; perbaiki masalahnya lalu jalankan: git -C " + top + " push"); return 1; }
  console.log("\nSelesai. GitHub Pages butuh sekitar 1-2 menit untuk memperbarui situs:\nhttps://plexweb.podu.dev/" + nama);
  return 0;
}

/* ---------- baru ---------- */
const TEMPLAT = {
  konsol: (n) => ({
    "alat.pxy": '# Fungsi-fungsi program ' + n + '\nfungsi sapa(nama)\n    kembali "Halo, {nama}!"\n\nfungsi jumlahkan(daftar)\n    total = 0\n    untuk x dalam daftar\n        total += x\n    kembali total\n',
    "utama.pxy": '# Program utama ' + n + '\ndari "alat.pxy" ambil sapa, jumlahkan\n\nnama = masukan("Siapa namamu? ")\ntulis sapa(nama)\ntulis "Jumlah 1 sampai 5:", jumlahkan([1, 2, 3, 4, 5])\n',
    "uji-alat.pxy": 'dari "alat.pxy" ambil sapa, jumlahkan\n\nuji "sapa menyebut nama"\n    pastikan sapa("Ani") adalah "Halo, Ani!"\n\nuji "jumlahkan daftar"\n    pastikan jumlahkan([1, 2, 3]) adalah 6\n    pastikan jumlahkan([]) adalah 0\n',
    "README.md": "# " + n + "\n\nProyek konsol PleXity.\n\n```sh\nplexity utama.pxy     # jalankan\nplexity uji           # jalankan uji\nplexity rapikan . --tulis\n```\n",
  }),
  web: (n) => ({
    "bangun.pxy": '# Membuat situs ' + n + ': plexity bangun.pxy lalu plexity layani situs\nnavigasi = situs.navigasi_responsif("' + n + '", {Beranda: "index.html", Tentang: "tentang.html"})\nhalaman = {\n    "index.html": situs.halaman("' + n + '", [navigasi, situs.hero("' + n + '", "Situs buatan PleXity.", "Tentang", "tentang.html")], "biru", {deskripsi: "Situs ' + n + '"}),\n    "tentang.html": situs.halaman("Tentang", [navigasi, situs.judul("Tentang", 1), situs.paragraf("Halaman kedua.")], "biru", {deskripsi: "Tentang ' + n + '"})\n}\nproyek = situs.proyek("' + n + '", halaman)\nuntuk jalur dalam proyek.kunci()\n    tulis_file("situs/" + jalur, proyek[jalur])\ntulis "Situs dibuat di folder situs/"\n',
    "README.md": "# " + n + "\n\nSitus PleXity.\n\n```sh\nplexity bangun.pxy       # membuat folder situs/\nplexity layani situs     # pratinjau dengan muat ulang otomatis\n```\n",
  }),
  peladen: (n) => ({
    "server.pxy": '# Peladen ' + n + '\ns = peladen.buat()\n\npeladen.ambil(s, "/", fungsi(p) = "Halo dari ' + n + '!")\npeladen.ambil(s, "/halo/:nama", fungsi(p) = "Halo, " + p["parameter"]["nama"] + "!")\npeladen.kirim(s, "/pesan", fungsi(p) = peladen.json({diterima: p["json"]}))\n\ntulis "Buka http://localhost:8080/"\npeladen.jalankan(s, 8080)\n',
    "README.md": "# " + n + "\n\n```sh\nplexity server.pxy\n```\n",
  }),
};
function cmdBaru(args) {
  const [jenis, nama] = args.filter((x) => !x.startsWith("--"));
  if (!jenis || !Object.prototype.hasOwnProperty.call(TEMPLAT, jenis) || !nama) { console.error("Pemakaian: plexity baru <jenis> <nama>\nJenis: " + Object.keys(TEMPLAT).join(", ")); return 1; }
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(nama)) { console.error("Nama proyek hanya boleh huruf, angka, titik, garis bawah, dan tanda hubung."); return 1; }
  const dir = path.resolve(nama); if (fs.existsSync(dir) && fs.readdirSync(dir).length) { console.error("Folder '" + nama + "' sudah ada dan tidak kosong."); return 1; }
  fs.mkdirSync(dir, { recursive: true }); const berkas = TEMPLAT[jenis](nama);
  for (const [f, isi] of Object.entries(berkas)) fs.writeFileSync(path.join(dir, f), isi);
  console.log("Proyek '" + nama + "' (" + jenis + ") dibuat:"); for (const f of Object.keys(berkas)) console.log("  " + nama + "/" + f);
  console.log("\nLangkah berikutnya: cd " + nama + " dan baca README.md"); return 0;
}

/* ---------- layani (peladen pengembangan dengan muat ulang otomatis) ---------- */
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".tyz": "text/plain; charset=utf-8", ".pxy": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };
const SKRIP_MUAT = '<script>(function(){try{var e=new EventSource("/__muat");e.onmessage=function(){location.reload()}}catch(x){}})()</script>';
function cmdLayani(args) {
  const opsi = {}; const pos = [];
  for (let i = 0; i < args.length; i++) { if (args[i] === "--port") opsi.port = parseInt(args[++i], 10); else if (args[i] === "--host") opsi.host = args[++i]; else if (!args[i].startsWith("--")) pos.push(args[i]); }
  const root = path.resolve(pos[0] || "."), port = opsi.port || 8080, host = opsi.host || "127.0.0.1";
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) { console.error("Folder tidak ditemukan: " + (pos[0] || ".")); return 1; }
  if (!(port > 0 && port < 65536)) { console.error("Port tidak valid."); return 1; }
  let versi = 0, klien = []; const ingat = new Map();
  const pindai = (d) => { for (const n of fs.readdirSync(d)) { if (ABAI.has(n)) continue; const p = path.join(d, n); let st; try { st = fs.statSync(p); } catch (e) { continue; } if (st.isDirectory()) pindai(p); else { const k = st.mtimeMs + ":" + st.size, b = ingat.get(p); if (b !== undefined && b !== k) versi++; ingat.set(p, k); } } };
  const siap = () => { try { pindai(root); } catch (e) {} }; siap();
  let terakhir = versi; setInterval(() => { siap(); if (versi !== terakhir) { terakhir = versi; for (const r of klien) r.write("data: muat\n\n"); } }, 400).unref();
  const kirimBerkas = (res, p, status) => {
    let isi; try { isi = fs.readFileSync(p); } catch (e) { return false; }
    const ext = path.extname(p).toLowerCase(); res.writeHead(status || 200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
    if (ext === ".html") { let t = isi.toString("utf8"); t = /<\/body>/i.test(t) ? t.replace(/<\/body>/i, SKRIP_MUAT + "</body>") : t + SKRIP_MUAT; res.end(t); } else res.end(isi);
    return true;
  };
  const server = http.createServer((req, res) => {
    let u; try { u = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) { res.writeHead(400); return res.end("Permintaan tidak valid"); }
    if (u === "/__muat") { res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" }); res.write("retry: 1000\n\n"); klien.push(res); req.on("close", () => { klien = klien.filter((x) => x !== res); }); return; }
    const p = path.normalize(path.join(root, u)); if (p !== root && !p.startsWith(root + path.sep)) { res.writeHead(403); return res.end("Dilarang"); }
    let st = null; try { st = fs.statSync(p); } catch (e) {}
    const cand = [];
    if (st && st.isDirectory()) cand.push(path.join(p, "index.html")); else if (st) cand.push(p); else { cand.push(p + ".html"); cand.push(path.join(p, "index.html")); }
    for (const c of cand) { if (fs.existsSync(c) && fs.statSync(c).isFile() && kirimBerkas(res, c)) { console.log("  200 " + req.method + " " + u); return; } }
    console.log("  404 " + req.method + " " + u);
    if (!kirimBerkas(res, path.join(root, "404.html"), 404)) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("404 Tidak ditemukan"); }
  });
  server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? "Port " + port + " sudah dipakai. Pakai --port lain." : "Galat peladen: " + e.message); process.exit(1); });
  server.listen(port, host, () => { console.log("Melayani " + root + "\nBuka http://" + (host === "0.0.0.0" ? "localhost" : host) + ":" + port + "/  (Ctrl+C untuk berhenti)\nHalaman dimuat ulang otomatis saat berkas berubah."); });
  return null;
}

/* ---------- info ---------- */
function cmdInfo() {
  const m = Core.meta();
  console.log("PleXity " + Core.VERSION + "\nNode " + process.version + " (" + process.platform + ")\nKata kunci: " + m.keywords.length + "\nFungsi bawaan: " + m.builtins.length);
  return 0;
}

/* ---------- repl ---------- */
async function cmdRepl() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false });
  const antri = []; let menunggu = null, tutup = false;
  rl.on("line", (l) => { if (menunggu) { const m = menunggu; menunggu = null; m(l); } else antri.push(l); });
  rl.on("close", () => { tutup = true; if (menunggu) { const m = menunggu; menunggu = null; m(null); } });
  const baca = (p) => new Promise((res) => { process.stdout.write(p); if (antri.length) return res(antri.shift()); if (tutup) return res(null); menunggu = res; });
  const keluarIO = { print: (s) => console.log(String(s)), input: async (p) => { const l = await baca(p ? String(p) : ""); return l === null ? "" : l; }, stopped: () => false, resolve: (b, p) => path.resolve(b || process.cwd(), p), dirname: (p) => path.dirname(p), readFile: (p) => fs.promises.readFile(p, "utf8"), writeFile: async (p, t) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.writeFile(p, t); }, appendFile: async (p, t) => { await fs.promises.mkdir(path.dirname(p), { recursive: true }); await fs.promises.appendFile(p, t); }, exists: async (p) => fs.existsSync(p) };
  const buat = () => new Core.Interpreter({ io: keluarIO, baseDir: process.cwd(), argv: [], host: { node: { http, https: require("https"), fs, path, crypto: require("crypto") }, galat: (m) => console.error("PleXity Error: " + m) } });
  let interp = buat();
  console.log("PleXity " + Core.VERSION + " REPL. Ketik .bantuan untuk bantuan, .keluar untuk keluar.");
  const BLOK = /^\s*(jika|lain|ataujika|selama|ulang|untuk|fungsi|kelas|coba|tangkap|pilih|dengan|akhirnya|sukses|uji|ketika|serentak|kasus|bawaan)\b/;
  for (;;) {
    const b = await baca("> "); if (b === null) { console.log(""); break; }
    if (b.trim() === ".keluar") break;
    if (b.trim() === ".bantuan") { console.log("  .keluar   keluar\n  .reset    hapus semua variabel\n  .bantuan  tampilkan bantuan\nBlok (jika, fungsi, untuk ...) diakhiri baris kosong."); continue; }
    if (b.trim() === ".reset") { interp = buat(); console.log("Variabel dihapus."); continue; }
    if (!b.trim()) continue;
    let src = b;
    if (BLOK.test(b) || /[{(\[,]\s*$/.test(b)) { for (;;) { const l = await baca("... "); if (l === null || l.trim() === "") break; src += "\n" + l; } }
    try {
      const st = new Core.Parser(new Core.Lexer(src).tokens()).parse();
      if (st.length === 1 && st[0].type === "ExprStmt") { const v = await interp.evaluate(st[0].expr, interp.globals); if (v !== null && v !== undefined) console.log(Core.toText(v)); }
      else await interp.run(st);
    } catch (e) { console.log("PleXity Error: " + String((e && e.message) || e).split("\n")[0]); }
  }
  rl.close(); return 0;
}

module.exports = async function (args) {
  const cmd = args[0], sisa = args.slice(1);
  const peta = { repl: cmdRepl, rapikan: cmdRapikan, uji: cmdUji, bangun: cmdBangun, terbitkan: cmdTerbitkan, "pulic-url": cmdPulicUrl, "public-url": cmdPulicUrl, apk: cmdApk, baru: cmdBaru, layani: cmdLayani, info: cmdInfo };
  if (!Object.prototype.hasOwnProperty.call(peta, cmd)) return false;
  const kode = await peta[cmd](sisa);
  if (kode !== null && kode !== undefined) process.exitCode = kode;
  return true;
};
module.exports.rapikanTeks = rapikanTeks;
module.exports.terbitkan = cmdTerbitkan;
module.exports.pulicUrl = cmdPulicUrl;
module.exports.apk = cmdApk;
module.exports.publicUrl = cmdPulicUrl;
