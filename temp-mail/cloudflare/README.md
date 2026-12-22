# Temp Mail dengan domain sendiri (Cloudflare Email Routing + Worker)

Surel yang dikirim ke alamat acak di domainmu (misalnya `k3x9a82b1c@contoh.dev`) diterima Cloudflare, diteruskan ke Worker ini, disimpan sementara di KV, lalu dibaca halaman `/plexity-surel/` atau modul `surel` lewat API Worker. Tidak ada peladen yang harus kamu jalankan sendiri.

## Syarat

- Satu domain yang DNS-nya dikelola Cloudflare (paket gratis cukup).
- **Pakai domain yang tidak dipakai untuk surel lain.** Aturan "catch-all" di Email Routing hanya tersedia untuk domain utama (apex), bukan subdomain, dan menangkap semua surel domain itu. Mengaktifkan Email Routing juga menambahkan catatan MX Cloudflare. Domain khusus yang murah paling aman.
- Akun Cloudflare dengan Workers dan KV (paket gratis cukup untuk pemakaian pribadi).

## Langkah

1. **Buat KV.** Di dasbor Cloudflare: Storage and Databases, KV, Create namespace, beri nama `TEMPMAIL`.
2. **Buat Worker.** Workers and Pages, Create, Worker, beri nama misalnya `tempmail`, Deploy, lalu Edit code. Ganti seluruh isinya dengan berkas `worker.js` di folder ini, lalu Deploy.
3. **Sambungkan KV.** Buka Worker itu, Settings, Bindings, Add, KV namespace. Nama variabel harus `KOTAK`, pilih namespace `TEMPMAIL`.
4. **Isi variabel.** Settings, Variables and Secrets:
   - `DOMAIN` = domain surelmu, misalnya `contoh.dev`.
   - `IZIN_ASAL` = `https://plexity.podu.dev` (asal halaman yang boleh membaca API; pisahkan dengan koma bila lebih dari satu; kosongkan agar semua asal boleh).
   - `UMUR_DETIK` (opsional) = lama surel disimpan, bawaan 3600 (1 jam), minimal 60.
5. **Aktifkan Email Routing.** Pilih domainmu, Email, Email Routing, ikuti petunjuk sampai catatan MX dan SPF terpasang. Di Routing rules, ubah **Catch-all address** menjadi Action **Send to a Worker**, pilih `tempmail`, lalu aktifkan.
6. **Uji.** Buka `https://tempmail.<akunmu>.workers.dev/api/info`: harus muncul domainmu. Kirim surel dari akun lain ke `tes12345@contoh.dev`, lalu buka `https://tempmail.<akunmu>.workers.dev/api/inbox?address=tes12345@contoh.dev`.
7. **Pakai.** Di `/plexity-surel/` buka bagian "Domain sendiri", tempel alamat Worker, Simpan. Atau di program PleXity: `surel.atur({worker: "https://tempmail.<akunmu>.workers.dev"})`. Untuk Temp Mail lokal: `node plexity-node/plexity.js temp-mail/temp-mail.pxy worker:https://tempmail.<akunmu>.workers.dev`.

Tampilan menu Cloudflare bisa berubah. Kalau nama menunya berbeda, cari fitur yang sama di dokumentasi Cloudflare (Email Routing, Email Workers, Workers KV).

## Perilaku dan batas

- Surel dibaca dengan penyaring MIME bawaan: teks, HTML, dan nama lampiran. **Isi lampiran tidak disimpan.**
- Maksimal 20 surel terbaru per alamat, 200.000 karakter per bagian teks, dan pesan di atas 2 MiB ditolak.
- Surel otomatis hilang setelah `UMUR_DETIK`. Alamat tidak perlu dibuat dulu; alamat apa pun di domainmu langsung bisa menerima.
- Siapa pun yang tahu alamat lengkapnya bisa membaca kotaknya lewat API. **Pakai awalan acak yang panjang**, jangan nama yang mudah ditebak.
- Paket gratis KV (menurut dokumentasi Cloudflare) dibatasi 1.000 penulisan per hari dan 100.000 pembacaan per hari. Tiap surel masuk memakai 1 penulisan, dan membaca surel yang belum dibaca memakai 1 penulisan lagi. Penyegaran otomatis 10 detik memakai sekitar 8.600 pembacaan per hari per tab yang terbuka.
- Jangan dipakai untuk akun penting. Gunakan sesuai hukum dan syarat layanan situs yang kamu daftar.

## Menguji di komputer tanpa Cloudflare

`uji-lokal.mjs` menjalankan Worker ini dengan KV palsu di memori: `node uji-lokal.mjs 18120`. Lalu `surel.atur({worker: "http://127.0.0.1:18120"})`. Surel contoh bisa dikirim dengan `POST /__kirim` berisi `{"to": "...", "raw": "<surel MIME mentah>"}`.
