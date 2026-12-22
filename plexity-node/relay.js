"use strict";
/* Relay terowongan PleXity: memberi alamat acak seperti https://abc123.contoh.dev untuk peladen di balik jaringan rumah.
   Dijalankan di server yang punya DNS wildcard (*.contoh.dev) dan, untuk HTTPS, sertifikat wildcard. */
module.exports = function mulaiRelay(argv, nd) {
  const { http, https, fs, path, crypto } = nd;
  const op = {}; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith("--")) { const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true"; op[a.slice(2)] = v; } }
  const domain = (op.domain || "").toLowerCase();
  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(domain)) { console.error("Sebutkan domain: node plexity.js --relay --domain contoh.dev [--port 8080] [--sertifikat c.pem --kunci k.pem]"); process.exit(1); }
  const port = parseInt(op.port || (op.sertifikat ? "443" : "8080"), 10), aman = !!(op.sertifikat && op.kunci);
  const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11", AL = "abcdefghijklmnopqrstuvwxyz0123456789";
  const acak = (n) => { let s = ""; const b = crypto.randomBytes(n); for (let i = 0; i < n; i++) s += AL[b[i] % AL.length]; return s; };
  const klien = new Map(); // label -> { sock, kirim, pending, seq }
  const frame = (opcode, payload) => { const b = Buffer.from(payload); let h; if (b.length < 126) h = Buffer.from([0x80 | opcode, b.length]); else if (b.length < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | opcode; h[1] = 126; h.writeUInt16BE(b.length, 2); } else { h = Buffer.alloc(10); h[0] = 0x80 | opcode; h[1] = 127; h.writeBigUInt64BE(BigInt(b.length), 2); } return Buffer.concat([h, b]); };
  const suffix = "." + domain, portSuffix = (aman ? port === 443 : port === 80) ? "" : ":" + (op["port-publik"] || port), skema = aman ? "https" : "http";
  const hapus = new Set(["connection", "transfer-encoding", "content-length", "keep-alive", "upgrade", "proxy-connection"]);
  const onReq = (rq, rs) => {
    const host = String(rq.headers.host || "").split(":")[0].toLowerCase();
    if (!host.endsWith(suffix) || host === suffix.slice(1)) { rs.writeHead(200, { "content-type": "text/plain; charset=utf-8" }); rs.end("Relay PleXity aktif.\nHubungkan peladenmu dengan peladen.terowongan(s, \"" + (aman ? "wss" : "ws") + "://" + domain + portSuffix + "\")\n"); return; }
    const label = host.slice(0, -suffix.length), e = klien.get(label);
    if (!e) { rs.writeHead(404, { "content-type": "text/plain; charset=utf-8" }); rs.end("Terowongan '" + label + "' tidak ditemukan atau sudah ditutup.\n"); return; }
    const chunks = []; let size = 0, over = false;
    rq.on("data", (c) => { size += c.length; if (size > 5242880) over = true; else chunks.push(c); });
    rq.on("end", () => {
      if (over) { rs.writeHead(413); rs.end("badan terlalu besar"); return; }
      const id = ++e.seq, hd = {}; for (const k of Object.keys(rq.headers)) hd[k] = String(rq.headers[k]);
      const timer = setTimeout(() => { e.pending.delete(id); try { rs.writeHead(504, { "content-type": "text/plain" }); rs.end("peladen tidak membalas"); } catch (_) {} }, 30000);
      e.pending.set(id, { rs, timer });
      e.kirim(JSON.stringify({ jenis: "minta", id, metode: rq.method, url: rq.url, header: hd, badan: Buffer.concat(chunks).toString("base64"), ip: rq.socket.remoteAddress || "" }));
    });
  };
  const server = aman ? https.createServer({ cert: fs.readFileSync(op.sertifikat), key: fs.readFileSync(op.kunci) }, onReq) : http.createServer(onReq);
  server.on("upgrade", (rq, sock) => {
    const u = new URL(rq.url, "http://x"), key = rq.headers["sec-websocket-key"];
    if (u.pathname !== "/__terowongan" || !key) { sock.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n"); sock.destroy(); return; }
    let label = u.searchParams.get("nama") || ""; if (!/^[a-z0-9][a-z0-9-]{2,40}$/.test(label) || klien.has(label)) { label = ""; } while (!label || klien.has(label)) label = acak(19);
    sock.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + crypto.createHash("sha1").update(key + GUID).digest("base64") + "\r\n\r\n");
    const e = { sock, seq: 0, pending: new Map(), kirim: (t) => { try { sock.write(frame(1, Buffer.from(t, "utf8"))); } catch (_) {} } };
    klien.set(label, e); const alamat = skema + "://" + label + suffix + portSuffix;
    console.log("[relay] terowongan baru: " + alamat); e.kirim(JSON.stringify({ jenis: "siap", label, alamat }));
    const ping = setInterval(() => { try { sock.write(frame(9, Buffer.alloc(0))); } catch (_) {} }, 25000);
    let buf = Buffer.alloc(0), frag = [], tutup = false;
    const selesai = () => { if (tutup) return; tutup = true; clearInterval(ping); if (klien.get(label) === e) klien.delete(label); for (const [, p] of e.pending) { clearTimeout(p.timer); try { p.rs.writeHead(502, { "content-type": "text/plain" }); p.rs.end("terowongan terputus"); } catch (_) {} } e.pending.clear(); console.log("[relay] terowongan ditutup: " + label); try { sock.end(); } catch (_) {} };
    sock.on("data", (d) => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (buf.length < 2) return; const fin = (buf[0] & 0x80) !== 0, opc = buf[0] & 0x0f, masked = (buf[1] & 0x80) !== 0; let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (len > 16777216 || !masked) return selesai();
        if (buf.length < off + 4 + len) return;
        const mk = buf.subarray(off, off + 4), data = Buffer.from(buf.subarray(off + 4, off + 4 + len)); for (let i = 0; i < data.length; i++) data[i] ^= mk[i % 4]; buf = buf.subarray(off + 4 + len);
        if (opc === 8) return selesai(); if (opc === 9) { try { sock.write(frame(10, data)); } catch (_) {} continue; } if (opc === 10) continue;
        frag.push(data); if (!fin) continue;
        const msg = Buffer.concat(frag).toString("utf8"); frag = [];
        let m; try { m = JSON.parse(msg); } catch (_) { continue; }
        if (m.jenis === "balas") { const p = e.pending.get(m.id); if (!p) continue; e.pending.delete(m.id); clearTimeout(p.timer); const h = {}; for (const k of Object.keys(m.header || {})) if (!hapus.has(k.toLowerCase())) h[k] = m.header[k]; const body = Buffer.from(m.badan || "", "base64"); h["content-length"] = body.length; try { p.rs.writeHead(m.status || 200, h); p.rs.end(body); } catch (_) {} }
      }
    });
    sock.on("close", selesai); sock.on("error", selesai);
  });
  server.listen(port, "0.0.0.0", () => {
    console.log("Relay PleXity berjalan di " + skema + "://0.0.0.0:" + port + "  (domain: *." + domain + ")");
    console.log("Sambungkan dari program: peladen.terowongan(s, \"" + (aman ? "wss" : "ws") + "://" + domain + portSuffix + "\")");
    if (!aman) console.log("Catatan: tanpa --sertifikat dan --kunci, relay hanya melayani HTTP. Untuk https:// taruh di belakang proxy TLS atau beri sertifikat wildcard.");
  });
  server.on("error", (e) => { console.error("Relay gagal berjalan: " + e.message); process.exit(1); });
};
