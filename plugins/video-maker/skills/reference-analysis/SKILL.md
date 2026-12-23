---
name: reference-analysis
description: Pakai referensi milik user sebagai gaya video (kode REF), bukan hanya S1–S8. Analisis video, gambar, poster, moodboard, atau panduan brand (palet, font, layout, gerak, ritme) lalu tulis spesifikasi dan theme khusus proyek. Pakai saat user mengirim referensi, bilang "kaya gini", "tiru gayanya", "pakai referensi saya", atau punya brand guideline sendiri.
---

# Referensi user (kode REF)

Referensi user **setara** dengan style S1–S8. Jangan menggeser user ke S1–S8 hanya karena template sudah punya
komponennya. S1–S8 boleh disebut sebagai jalan pintas teknis ("geraknya mirip S3, jadi komponennya bisa
dipakai"), bukan pengganti pilihan user.

## 1. Tanya apa yang diambil

Satu pertanyaan singkat, lewati bila sudah jelas dari pesan user:

| Pilihan | Yang ditiru | Sisanya dari |
|---|---|---|
| **REF penuh** | Warna, font, layout, gerak, ritme | - |
| **REF gerak** | Transisi, easing, ritme potong | Warna & font brand user atau S1–S8 |
| **REF tampilan** | Warna, font, layout, tekstur | Gerak S1–S8 |
| **REF campur** | Mis. "warna dari poster A, gerak dari video B" | Catat tiap referensi untuk apa |

- Gambar/poster tidak punya gerak: usulkan gerak yang cocok, jangan mengarang bahwa itu dari referensi.
- Panduan brand (warna HEX, font, logo) menang atas warna dan font dari referensi maupun S1–S8.
- Link (YouTube/Pinterest/TikTok/Instagram) yang belum diunduh: minta user mengunduh file-nya atau mengirim
  screenshot. Jangan mengunduh tanpa izin.

## 2. Analisis video

```bash
npm run analyze -- --input "<video>" --fps 4
```

- Reel vertikal berisi beberapa klip bertumpuk: tambah `--panels N`.
- Output di `analysis/<nama-file>/`: `meta.json`, `sheet_XX.png`, `cuts.json`, `key_*.png`.

1. Baca semua `sheet_XX.png` (Read, satu batch).
2. Strip rapat untuk transisi penting:
   ```bash
   ffmpeg -v error -ss <t> -t 2.4 -i "<video>" -vf "fps=5,scale=400:-1,tile=4x3" -frames:v 1 analysis/<nama>/t_<t>.png
   ```
3. Frame penuh untuk komposisi: `ffmpeg -ss <t> -i "<video>" -frames:v 1 analysis/<nama>/k_<t>.png`.

## 3. Analisis gambar, poster, moodboard, panduan brand

1. Lihat gambarnya langsung (Read). Banyak gambar: cari yang **sama** di semuanya, itu gayanya; yang hanya
   muncul sekali bukan aturan.
2. Catat: grid & margin, posisi dan ukuran judul terhadap tinggi kanvas, tebal font, sudut membulat, garis,
   bayangan, tekstur, perbandingan luas tiap warna.

Sampel warna (rata-rata 3×3 piksel, di tengah bidang warna, bukan tepi anti-aliasing):

```bash
ffmpeg -v error -i k.png -vf "crop=3:3:<x-1>:<y-1>,scale=1:1:flags=area" -f rawvideo -pix_fmt rgb24 - | xxd -p
```

## 4. Tulis spesifikasi

`docs/references/<slug>.md`:
- Tabel info (video: file, resolusi, fps, durasi, jumlah cut) dan apa yang diambil dari tiap referensi.
- Dunia tetap (background, tekstur, layer parallax).
- **Tabel beat** (video): waktu (s), frame, isi, teknik gerak. Ini sumber `timeline.ts`.
- Palet hex + peran tiap warna, font Google terdekat (sebut bahwa ini "terdekat", bukan font aslinya),
  tebal garis, radius, bayangan.
- Gerak: lama masuk/keluar, jeda antar elemen, easing terdekat di `src/lib/easing.ts`, rata-rata detik per cut.
- Aset yang tidak bisa dibuat via kode (foto, 3D rumit) + rencana pengganti.

## 5. Jadikan theme, lalu minta persetujuan

1. Salin `src/projects/_example/reference/theme.ts` ke `src/theme/<slug>.ts` dan isi dari spesifikasi.
   Scene membaca warna, font, dan tempo dari file itu saja.
2. Bangun dari primitive netral (`PopIn`, `TypeOn`, `DrawPath`, `Camera`, `lib/panels.ts`). Komponen S3/S7 terikat
   ke theme-nya sendiri: pakai hanya bila rasanya memang sama.
3. **Render 2–3 still** (judul, isi, penutup) dan tunjukkan berdampingan dengan referensinya. Bangun video penuh
   setelah user setuju.
4. User mau memakainya lagi di video lain: beri kode berikutnya (S9, S10, …), catat di `docs/STYLES.md` proyek
   (theme, font, gerak, contoh composition).

## 6. Yang tidak ikut disalin

Yang ditiru adalah gaya: gerak, timing, komposisi, rasa warna. Logo, nama brand, karakter, screenshot, foto,
musik, dan watermark pihak lain diganti aset user atau placeholder di `config.ts`. Referensi milik user sendiri
(brand, video lama, poster internal) boleh dipakai apa adanya bila user menyatakan itu miliknya.

Safe zone 9:16, keterbacaan teks, dan QC tetap berlaku. Bila referensi melanggarnya (mis. teks di area tombol),
geser posisinya dan beri tahu user.

## 7. Lapor

Ringkas: teknik kunci, palet, apa yang bisa dan tidak bisa ditiru persis. Jujur soal cakupan analisis (mis.
"sheet 4 fps + strip transisi", bukan klaim melihat tiap frame).
