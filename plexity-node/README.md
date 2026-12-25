# Alat baris perintah PleXity 13.2 zTz

Tanpa dependensi, butuh Node.js 18 atau lebih baru.

## Pemasangan (opsional)

```sh
cd plexity-node
npm install -g .
plexity info
```

Tanpa pemasangan, jalankan langsung dengan `node plexity-node/plexity.js ...`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `plexity berkas.pxy` | menjalankan program |
| `plexity repl` | konsol interaktif dengan variabel yang bertahan |
| `plexity rapikan <berkas/folder> [--tulis / --periksa]` | merapikan indentasi dan spasi |
| `plexity uji [berkas/folder] [--pantau]` | menjalankan berkas berisi blok `uji`; `--pantau` mengulang otomatis saat berkas berubah |
| `plexity bangun <folder> [--keluar dist] [--url https://situsku.id] [--pwa nama] [--plexweb nama]` | menyalin situs ke folder keluaran, meringkas HTML dan CSS, dan membuat `sitemap.xml` bila ada `--url` |
| `plexity baru <jenis> <nama>` | membuat proyek: konsol, web, peladen |
| `plexity layani [folder] [--port 8080] [--host 127.0.0.1]` | peladen pratinjau dengan muat ulang otomatis |
| `plexity info` | versi dan ringkasan |
