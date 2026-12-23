#!/usr/bin/env node
"use strict";
/* Pelari Tinyurz mandiri (seperti node untuk JavaScript). Pemakaian: node tinyurz.js berkas.tyz [argumen] */
const path = require("path"), fs = require("fs");
const Core = require("./plexity-core.js");
const USAGE = "Tinyurz " + Core.TYZ_VERSI + " (mesin PleXity " + Core.VERSION + ")\n\nPemakaian:\n  node tinyurz.js berkas.tyz [argumen...]   jalankan program Tinyurz\n  node tinyurz.js --cek berkas.tyz          periksa sintaks saja\n  node tinyurz.js --ke-pxy berkas.tyz       tampilkan hasil kompilasi ke PleXity\n  node tinyurz.js --versi                   tampilkan versi\n\nBaris pertama berkas: #!/Tinyurz (mandiri) atau #!/TinyurzScript (skrip halaman web).\nTanpa baris itu, berkas .tyz dijalankan sebagai Tinyurz mandiri.";
const args = process.argv.slice(2);
if (!args.length || args[0] === "--bantuan" || args[0] === "-h") { console.log(USAGE); process.exit(args.length ? 0 : 1); }
if (args[0] === "--versi" || args[0] === "-v") { console.log("Tinyurz " + Core.TYZ_VERSI + " (PleXity " + Core.VERSION + ")"); process.exit(0); }
if (args[0] === "--ke-pxy") {
  if (!args[1]) { console.error("Sebutkan berkas .tyz."); process.exit(1); }
  try { console.log(Core.tyzBerkas(fs.readFileSync(path.resolve(args[1]), "utf8"))); } catch (e) { console.error("Tinyurz Error: " + (e && e.message || e)); process.exit(1); }
  process.exit(0);
}
process.argv = [process.argv[0], path.join(__dirname, "plexity.js")].concat(args);
require("./plexity.js");
