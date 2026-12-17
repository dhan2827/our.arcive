# AGENTS.md — our.arcive

## Identitas Proyek
- Nama web: `our.arcive` (uppercase: `OUR.ARCIVE`)
- Subjudul: `Ruang Cetak Digital`
- Instagram: `@acrdhnii` (`https://instagram.com/acrdhnii`)
- Prinsip privasi: 100% client-side (foto user tidak boleh dikirim ke server mana pun).

## Design System (JANGAN DIUBAH TANPA DIMINTA)
- Gaya: Warm Editorial Paper di landing page, Warm Espresso Darkroom / Kertas toggle di Studio.
- Palet warna:
  - Cream kertas: `#F4EFE6`
  - Ivory card: `#FBF8F3`
  - Tinta espresso: `#2B2623`
  - Terracotta: `#C95B3D`
  - Sage muted: `#6D7C68`
  - Brass: `#D9A75A`
- Tipografi: `Fraunces` (display & italic serif), `Plus Jakarta Sans` (body), `Space Mono` (label, tanggal, badge).
- Hero layout: Kamera `our.arcive MK-II` tetap di sebelah KIRI, headline & CTA di sebelah KANAN (jangan sampai teks/badge saling tumpang tindih).
- Orisinalitas: Jangan menambahkan elemen bilik tirai merah atau slot koin ala mesin photobooth klasik.

## Fitur Utama Saat Ini
- Beranda interaktif + koleksi bingkai + langkah penggunaan.
- Studio 3 tahap:
  1. `01 Pilih Bingkai` (10 bingkai Canvas 2D: 3 Pose, 4 Pose, Grid 2×2 + modal Pilih Tata Letak).
  2. `02 Ambil Pose` (webcam, Mode Demo, multi-upload, timer, flip/mirror, edit per slot).
  3. `03 Sentuhan Akhir` (kustomisasi frame/aksen, filter analog, stiker, caption, grain, unduh PNG HD & sheet 2×, slideshow WebM).
- Penamaan file unduhan: `our-arcive-strip-{frame}.png`, `our-arcive-sheet-2x-{frame}.png`, `our-arcive-slideshow.webm`.

## Aturan Kerja
- Lakukan perubahan secara bertahap dan jaga agar fitur kamera, upload, demo mode, dan export canvas tidak rusak.
- Setelah mengubah kode, berikan ringkasan file yang disentuh dan cara verifikasi lokal.
