# our.arcive

**Photobooth web beresolusi tinggi yang berjalan penuh di browser — tanpa unggah foto ke server.**

[ourarcive.my.id](https://ourarcive.my.id) · 24 frame WebP lossless · 10 filter analog · ekspor PNG/JPG HD & Live Photo

Dibuat oleh [@acrdhnii](https://instagram.com/acrdhnii) · [dhan2827](https://github.com/dhan2827).

![Pratinjau our.arcive — Ruang Cetak Digital](./docs/hero-banner.png)

our.arcive menyatukan pengalaman studio photobooth fisik langsung ke browser HP maupun laptop. Pilih bingkai, ambil pose langsung dari kamera atau unggah foto, atur crop dan filter secara real-time, lalu simpan hasil siap cetak—semuanya diproses lokal di perangkat pengguna.

## Fitur Utama

- **24 bingkai siap pakai (1–5 pose):** seluruh aset memakai WebP RGBA lossless dengan lubang transparan asli dan thumbnail ringan di galeri `/pilih-frame`.
- **Kontrol pose fleksibel:** tombol `Ulang` dan `Hapus` selalu terlihat di tiap slot, `Ulang Semua`, peringatan saat tidak sengaja kembali/swipe-back, serta editor crop `Atur Foto` (zoom, geser, putar, balik).
- **10 preset Filter Analog:** warna dan kontras yang sama persis antara pratinjau chip, `LIVE PRINT` sticky di HP, hingga hasil ekspor gambar dan video.
- **Ekspor lintas perangkat:** unduh **PNG HD** lossless, **JPG HD** (kualitas `0.98`, siap kirim sebagai dokumen WhatsApp), **Slideshow 5 detik**, dan **Live Photo** dalam bingkai. Dilengkapi fallback Web Share API & modal *Hasil siap simpan* agar mulus di Safari/Chrome iOS maupun Android.
- **Privasi penuh:** foto dan klip video sementara hanya diproses di memori browser (`objectURL` dibersihkan otomatis saat pose diulang atau sesi ditutup).

## Ukuran Cetak & Ekspor

| Format | Koleksi | Cetak Standar | Resolusi Ekspor | Lembar Cetak 2× |
| :--- | :--- | :--- | :--- | :--- |
| **Strip 2 / 3 / 4 Pose** | 18 frame (rasio 1:3) | `5 × 15 cm` | `1200 × 3600 px` | `2400 × 3600 px` |
| **Poster 4R (1 / 2 / 3 / 5 Pose)** | 6 frame (rasio 2:3) | `10 × 15 cm` | `2400 × 3600 px` | `3200 × 2400 px` |

Detail dimensi, jumlah slot, dan perbandingan ukuran aset tersedia di [FRAME_AUDIT.md](./FRAME_AUDIT.md).

## Jalankan Lokal

```bash
git clone [https://github.com/dhan2827/our.arcive.git](https://github.com/dhan2827/our.arcive.git)
cd our.arcive
npm install
npm run dev
```

Perintah lainnya:

```bash
npm run build   # build produksi ke dist/
node --test     # jalankan seluruh unit test
```

## Struktur Proyek

```text
public/frames/          # 24 frame WebP lossless & thumbnail di thumbs/
scripts/                # generator manifest otomatis dari alpha channel (build-frames.py)
src/data/               # manifest bingkai, geometri slot, & label ukuran cetak
src/engine/             # kamera, renderer canvas HD, filter analog, video & download helper
src/ui/                 # halaman landing, pilih frame, kamera, editor Step 3, modal, admin
tests/                  # pengujian unit untuk frame, filter, download, & metadata video
```

## Privasi

Tidak ada foto maupun video pengguna yang dikirim atau disimpan ke server. Integrasi endpoint statistik ekspor (`/api/exports`) hanya mencatat metadata ringan (nama bingkai, kategori layout, warna bingkai, dan waktu ekspor).
