// PleXity Temp Mail untuk Cloudflare: Email Routing (catch-all) -> Worker ini -> KV.
// Tempel seluruh berkas ini di editor Worker. Pengikatan yang dibutuhkan:
//   KV namespace  : KOTAK
//   Variabel      : DOMAIN     = domain surel yang sudah memakai Email Routing, misalnya contoh.dev
//                   IZIN_ASAL  = (opsional) asal halaman yang boleh membaca API, misalnya https://plexity.podu.dev
//                   UMUR_DETIK = (opsional) lama surel disimpan, bawaan 3600, minimal 60
const BATAS_MENTAH = 2 * 1024 * 1024, BATAS_TEKS = 200000, MAKS_SURAT = 20;
const POLA_LOKAL = /^[a-z0-9][a-z0-9._+-]{1,63}$/;

function dekodeKata(s) {
  return s.replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (_, cs, enc, isi) => {
    try {
      let b;
      if (enc.toUpperCase() === "B") b = Uint8Array.from(atob(isi), (c) => c.charCodeAt(0));
      else b = qpBytes(isi.replace(/_/g, " "));
      return new TextDecoder(cs.trim().toLowerCase()).decode(b);
    } catch (_e) { return isi; }
  }).replace(/\?=\s+=\?/g, "");
}
function qpBytes(s) {
  s = s.replace(/=\r?\n/g, "");
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "=" && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) { out.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; }
    else out.push(s.charCodeAt(i) & 255);
  }
  return Uint8Array.from(out);
}
function ke8(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
function parseHeader(blok) {
  const h = {}, baris = blok.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/);
  for (const b of baris) { const i = b.indexOf(":"); if (i > 0) { const k = b.slice(0, i).trim().toLowerCase(); if (!(k in h)) h[k] = b.slice(i + 1).trim(); } }
  return h;
}
function param(nilai, nama) {
  const m = new RegExp(nama + '\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))', "i").exec(nilai || "");
  return m ? (m[1] !== undefined ? m[1] : m[2]) : "";
}
function pecah(mentah) {
  const m = /\r?\n\r?\n/.exec(mentah);
  return m ? [mentah.slice(0, m.index), mentah.slice(m.index + m[0].length)] : [mentah, ""];
}
function dekodeBadan(badan, enc, charset) {
  let bytes;
  const e = (enc || "").toLowerCase();
  if (e === "base64") { try { bytes = Uint8Array.from(atob(badan.replace(/\s+/g, "")), (c) => c.charCodeAt(0)); } catch (_e) { bytes = ke8(badan); } }
  else if (e === "quoted-printable") bytes = qpBytes(badan);
  else bytes = ke8(badan);
  try { return new TextDecoder((charset || "utf-8").toLowerCase()).decode(bytes); } catch (_e) { return new TextDecoder("utf-8").decode(bytes); }
}
function jelajah(mentah, hasil, kedalaman) {
  if (kedalaman > 6) return;
  const [hb, badan] = pecah(mentah), h = parseHeader(hb);
  const ct = (h["content-type"] || "text/plain").toLowerCase(), disp = (h["content-disposition"] || "").toLowerCase();
  if (ct.startsWith("multipart/")) {
    const bd = param(h["content-type"], "boundary"); if (!bd) return;
    const bagian = badan.split("--" + bd);
    for (let i = 1; i < bagian.length; i++) { let p = bagian[i]; if (p.startsWith("--")) break; p = p.replace(/^\r?\n/, ""); jelajah(p, hasil, kedalaman + 1); }
    return;
  }
  const nama = dekodeKata(param(h["content-disposition"], "filename") || param(h["content-type"], "name") || "");
  if (disp.startsWith("attachment") || (nama && !ct.startsWith("text/"))) { hasil.lampiran.push(nama || "lampiran"); return; }
  if (ct.startsWith("text/plain") || ct.startsWith("text/html")) {
    const teks = dekodeBadan(badan, h["content-transfer-encoding"], param(h["content-type"], "charset"));
    if (ct.startsWith("text/html")) hasil.html += teks; else hasil.teks += teks;
  } else if (nama) hasil.lampiran.push(nama);
}
function dariHtml(html) {
  return html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/p>|<\/div>|<\/tr>|<\/h[1-6]>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}
function parseSurat(mentah) {
  const [hb] = pecah(mentah), h = parseHeader(hb);
  const hasil = { teks: "", html: "", lampiran: [] };
  jelajah(mentah, hasil, 0);
  const dari = dekodeKata(h["from"] || ""), mm = /^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/.exec(dari);
  const teks = (hasil.teks || (hasil.html ? dariHtml(hasil.html) : "")).slice(0, BATAS_TEKS);
  return { subjek: dekodeKata(h["subject"] || ""), dariNama: mm ? (mm[1] || "").trim() : "", dariAlamat: mm ? mm[2].trim() : dari.trim(), teks, html: hasil.html.slice(0, BATAS_TEKS), lampiran: hasil.lampiran.slice(0, 20) };
}
const ttl = (env) => Math.max(60, parseInt(env.UMUR_DETIK || "3600", 10) || 3600);
const kunci = (a) => "kotak:" + a;
async function baca(env, a) { const j = await env.KOTAK.get(kunci(a), "json"); return j && Array.isArray(j.pesan) ? j : { pesan: [] }; }
async function tulis(env, a, k) { await env.KOTAK.put(kunci(a), JSON.stringify(k), { expirationTtl: ttl(env) }); }
function acakId() { const b = new Uint8Array(8); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); }

function cors(req, env) {
  const asal = req.headers.get("Origin") || "", izin = (env.IZIN_ASAL || "").split(",").map((s) => s.trim()).filter(Boolean);
  const h = { "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600", "Vary": "Origin" };
  if (!izin.length) h["Access-Control-Allow-Origin"] = "*"; else if (izin.includes(asal)) h["Access-Control-Allow-Origin"] = asal;
  return h;
}
function json(req, env, data, status) { return new Response(JSON.stringify(data), { status: status || 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(req, env) } }); }
function alamatValid(env, a) {
  a = String(a || "").toLowerCase(); const i = a.lastIndexOf("@");
  if (i < 0) return null;
  return (a.slice(i + 1) === String(env.DOMAIN || "").toLowerCase() && POLA_LOKAL.test(a.slice(0, i))) ? a : null;
}
const ringkas = (m) => ({ id: m.id, dari: m.dari, dari_nama: m.dariNama, subjek: m.subjek, intro: m.intro, waktu: m.waktu, dibaca: !!m.dibaca, lampiran: m.lampiran.length > 0 });

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req, env) });
    const u = new URL(req.url);
    try {
      if (u.pathname === "/api/info") return json(req, env, { domain: env.DOMAIN, umur_detik: ttl(env), layanan: "PleXity Temp Mail" });
      if (u.pathname === "/api/inbox") {
        const a = alamatValid(env, u.searchParams.get("address")); if (!a) return json(req, env, { galat: "alamat tidak valid untuk domain ini" }, 400);
        return json(req, env, { pesan: (await baca(env, a)).pesan.map(ringkas) });
      }
      if (u.pathname === "/api/message") {
        const a = alamatValid(env, u.searchParams.get("address")); if (!a) return json(req, env, { galat: "alamat tidak valid untuk domain ini" }, 400);
        const k = await baca(env, a), m = k.pesan.find((x) => x.id === u.searchParams.get("id"));
        if (!m) return json(req, env, { galat: "surel tidak ditemukan" }, 404);
        if (!m.dibaca) { m.dibaca = true; await tulis(env, a, k); }
        return json(req, env, { id: m.id, dari: m.dari, dari_nama: m.dariNama, kepada: [a], subjek: m.subjek, teks: m.teks, html: m.html, waktu: m.waktu, dibaca: true, lampiran: m.lampiran });
      }
      if (req.method === "POST" && (u.pathname === "/api/delete" || u.pathname === "/api/clear")) {
        let b = {}; try { b = await req.json(); } catch (_e) { b = {}; }
        const a = alamatValid(env, b.address); if (!a) return json(req, env, { galat: "alamat tidak valid untuk domain ini" }, 400);
        if (u.pathname === "/api/clear") { await env.KOTAK.delete(kunci(a)); return json(req, env, { ok: true }); }
        const k = await baca(env, a); k.pesan = k.pesan.filter((x) => x.id !== b.id); await tulis(env, a, k); return json(req, env, { ok: true });
      }
      return json(req, env, { galat: "tidak ditemukan" }, 404);
    } catch (e) { return json(req, env, { galat: "kesalahan internal" }, 500); }
  },
  async email(message, env, ctx) {
    const a = alamatValid(env, message.to);
    if (!a) { message.setReject("alamat tidak dikenal"); return; }
    if (message.rawSize > BATAS_MENTAH) { message.setReject("pesan terlalu besar"); return; }
    const buf = await new Response(message.raw).arrayBuffer();
    const mentah = Array.from(new Uint8Array(buf), (x) => String.fromCharCode(x)).join("");
    const s = parseSurat(mentah);
    const intro = s.teks.replace(/\s+/g, " ").trim().slice(0, 120);
    const k = await baca(env, a);
    k.pesan.unshift({ id: acakId(), dari: s.dariAlamat || message.from, dariNama: s.dariNama, subjek: s.subjek, intro, waktu: new Date().toISOString(), dibaca: false, teks: s.teks, html: s.html, lampiran: s.lampiran });
    k.pesan = k.pesan.slice(0, MAKS_SURAT);
    await tulis(env, a, k);
  },
};
