# Safe zone 9:16 (Reels / TikTok)

Berlaku untuk **setiap** video dan overlay 9:16 (1080×1920): composition Remotion, elemen `.mov` untuk
CapCut, dan teks yang ditaruh di editor.

## Zona yang ditutup UI aplikasi

| Zona | Area (px) | Ditutup oleh |
|---|---|---|
| Atas | y 0–220 | Judul Reels, tab, tombol kamera |
| Bawah | y 1470–1920 (450 px) | Username, caption postingan, judul audio |
| Kiri & kanan | 35 px tiap sisi | Tepi layar |
| Kolom tombol | x 945–1045, y 1080–1470 | Like, komen, share, simpan |

**Area aman = x 35–1045, y 220–1470, dikurangi kolom tombol.**

## Aturan

1. **Wajib:** semua teks, angka, harga, nomor WA, CTA, logo, ikon yang membawa info, dan caption ada di
   area aman. Yang diukur adalah **bounding box sebenarnya**: setelah rotasi, overshoot (spring/`outBack`),
   boil, dan bayangan, bukan titik anchor.
2. **Posisi default teks:** x 60–945, y 250–1450 (`TEXT_AREA`).
   - Ada pembicara/footage: stiker/headline mulai ±y 380 (ideal y 400–800, di atas kepala pembicara).
   - Konten 2D penuh tanpa pembicara: stiker boleh mulai ±y 270.
   - Caption center ±y 1390 (band 1340–1450); video TikTok-first: caption ≤ y 1400.
   - Karakter kartun setengah badan dari bawah: caption naik (±y 1120) supaya tidak menutup wajah yang
     bicara. Prinsipnya: caption tidak boleh menutup wajah.
   - Nomor WA/CTA di kiri/tengah, tidak pernah di kolom tombol kanan.
   - **Rata tengah = tengah layar, x 540** (`TEXT_CENTER_X`), bukan tengah `TEXT_AREA` (x 502) yang terlihat miring ke
     kiri. Safe zone hanya membatasi lebar: `maxCenteredWidth(y, tinggi)` = 1010 px di atas kolom tombol, 810 px di sampingnya.
3. **Boleh keluar zona:** footage, latar, dan dekorasi tanpa info (grain, sunburst, bentuk), asal tidak ada
   teks di dalamnya.
4. **Satu sumber angka:** konstanta di `src/lib/safe-zone.ts` (`REELS_SAFE`, `REELS_BUTTONS`, `TEXT_AREA`,
   `TEXT_CENTER_X`, `maxCenteredWidth()`, `safeZoneIssues()`). Jangan menulis margin sendiri di scene.
5. **Cek sebelum bilang selesai:**
   ```powershell
   npm run safezone -- --in out/<slug>/<file>.mp4 --out analysis/<slug>/safezone.png [--at 2,9,31]
   ```
   Lihat sheet-nya: area gelap = UI, merah = kolom tombol, garis hijau = area teks default. Tidak boleh ada
   teks di area gelap/merah. Pilih `--at` di momen teks paling banyak (judul, CTA, end card).
6. Format 16:9 dan 1:1 tidak punya spesifikasi ini; tanya user dulu sebelum menganggapnya berlaku.
