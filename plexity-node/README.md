# Alat baris perintah PleXity 11 DF5

Tanpa dependensi, butuh Node.js 18 atau lebih baru.

## Pemasangan (opsional)

```sh
cd plexity-node
npm install -g .
plexity info
tinyurz --versi
```

Tanpa pemasangan, jalankan langsung dengan `node plexity-node/plexity.js ...`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `plexity berkas.pxy` | menjalankan program (`.tyz` dijalankan sebagai Tinyurz) |
| `plexity repl` | konsol interaktif dengan variabel yang bertahan |
| `plexity rapikan <berkas/folder> [--tulis / --periksa]` | merapikan indentasi dan spasi |
| `plexity uji [berkas/folder]` | menjalankan berkas berisi blok `uji` |
| `plexity baru <jenis> <nama>` | membuat proyek: konsol, web, peladen, tinyurz, tinyurz-web |
| `plexity layani [folder] [--port 8080] [--host 127.0.0.1]` | peladen pratinjau dengan muat ulang otomatis |
| `plexity info` | versi dan ringkasan |
| `tinyurz berkas.tyz` | pelari Tinyurz (`--cek`, `--ke-pxy`, `--versi`) |
