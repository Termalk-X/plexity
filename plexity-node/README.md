# Alat baris perintah PleXity 14.1 GE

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
| `plexity terbitkan <folder> --plexweb <nama> [--pesan "teks"] [--repo folder] [--tanpa-push]` | membangun situs ke `plexweb/<nama>` di repo git, lalu `git add`, `commit`, dan `push` |
| `plexity terbitkan <folder> --plexweb <nama> --ajukan [--ke pemilik/repo@cabang]` | untuk repo orang lain: fork dan pull request (token di `GITHUB_TOKEN`) |
| `plexity bangun <folder> [--keluar dist] [--url https://situsku.id] [--pwa nama] [--plexweb nama]` | menyalin situs ke folder keluaran, meringkas HTML dan CSS, dan membuat `sitemap.xml` bila ada `--url` |
| `plexity baru <jenis> <nama>` | membuat proyek: konsol, web, peladen |
| `plexity layani [folder] [--port 8080] [--host 127.0.0.1]` | peladen pratinjau dengan muat ulang otomatis |
| `plexity info` | versi dan ringkasan |

Di dalam program, `situs.runlocal("7262")` menjalankan situs di `http://localhost:7262` (argumen kedua: folder situs, bawaan folder program) dan terus berjalan sampai Ctrl+C.
