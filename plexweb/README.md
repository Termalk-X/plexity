# PlexWeb

Folder ini berisi situs yang diterbitkan di `https://plexity.podu.dev/plexweb/<nama>`.

## Cara menerbitkan situsmu

Dari Termux (token klasik dengan scope `public_repo` di `GITHUB_TOKEN`):

```sh
export GITHUB_TOKEN=ghp_xxx
plexity terbitkan situs --plexweb namamu --ajukan
```

Atau dari terminal PleXity di peramban (`/plexity-terminal/`):

```
git token ghp_xxx
terbitkan situs namamu --ajukan
```

Keduanya membuat fork di akunmu dan membuka pull request. Pemilik repo meninjau dan menggabungkannya.

## Aturan

- Satu pull request berisi satu situs, hanya di `plexweb/<nama>/`.
- Nama: 1 sampai 40 huruf kecil, angka, atau tanda hubung (tidak diawali atau diakhiri tanda hubung). Nama yang dicadangkan ditolak.
- Berkas yang diizinkan: html, css, js, json, svg, txt, xml, md, webmanifest, dan gambar (png, jpg, gif, webp, ico).
- Maksimal 200 berkas, 2 MB per berkas, dan 5 MB per situs.
- Dilarang: phishing, malware, penipuan, konten yang melanggar hukum, dan menyamar sebagai situs PleXity atau pihak lain.
- Memperbarui situs yang sudah ada: kirim pull request dengan nama yang sama dari akun yang sama dengan pengirim pertama.

Pemeriksaan otomatis (`.github/workflows/cek-plexweb.yml`) hanya memeriksa bentuk dan ukuran. Isi situs tetap ditinjau manusia sebelum digabung.
