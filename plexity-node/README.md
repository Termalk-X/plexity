# Pelari PleXity untuk Node.js

Menjalankan program PleXity (.pxy) dari terminal, termasuk server web, REST API, dan WebSocket.
Tanpa dependensi: hanya butuh Node.js 18 ke atas.

## Pemakaian

    node plexity.js berkas.pxy [argumen...]
    node plexity.js --cek berkas.pxy
    node plexity.js --versi

Di Termux: `pkg install nodejs`, lalu `node plexity-node/plexity.js server.pxy`.
Program yang memakai `peladen.jalankan` terus berjalan sampai kamu menekan Ctrl+C.

## Isi folder

- `plexity.js`: pelari baris perintah.
- `plexity-core.js`: inti bahasa PleXity (dibuat otomatis dari kode yang sama dengan compiler).
