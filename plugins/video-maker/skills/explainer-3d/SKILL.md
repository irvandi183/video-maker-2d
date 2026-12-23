---
name: explainer-3d
description: Bikin video explainer miniatur 3D (style S8) dengan Blender + Remotion - satu model bangunan, ruang, toko, stan, atau produk yang atapnya terbuka, isinya jatuh satu per satu tepat di kata VO, lampu menyala malam hari, dan label mengikuti objek. Pakai saat user minta animasi 3D, "rumah 3D", denah jadi 3D, miniatur/maket, atau memilih S8.
argument-hint: "[objek yang mau dibuat 3D]"
---

# Explainer 3D (S8)

Permintaan user: $ARGUMENTS

Blender dijalankan lewat kode tanpa membuka jendelanya. Blender merender **film tanpa teks**; judul, label, caption, VO,
musik, dan SFX ditambahkan di Remotion. Tidak ada AI video generation.

## 0. Syarat

- **Blender 4.2 atau lebih baru** (diuji di 5.0). Cek: `npm run blender -- check --scene coffee_shop --beats src/projects/_example/explainer-3d/beats.json`
  harus menulis `OVERLAPS: 0`. Bila belum ada, jangan memasang sendiri: arahkan ke https://www.blender.org/download/
  (Windows `winget install BlenderFoundation.Blender`, macOS `brew install --cask blender`), lalu tunggu.
  Terpasang di tempat lain → `BLENDER=<path program>`.
- Render butuh kartu grafis. Komputer tanpa GPU atau sandbox Claude chat tidak cocok.
- Project lama yang belum punya folder `blender/`: salin dari template plugin `blender/`, `scripts/blender.ts`,
  `scripts/word-beats.ts`, `src/lib/{anchors,blender,word-beats}.ts`, `src/theme/s8-miniature.ts`,
  `src/components/styles/s8-miniature/`, `src/projects/_example/explainer-3d/`, dan skrip `beats` + `blender` di
  `package.json`. Jangan menimpa file yang sudah diubah user.

## 1. Bahan dan fakta

Minta sebelum memodelkan: ukuran atau denah, foto tampak depan, daftar isi, warna bahan, dan apa yang **termasuk** dalam
produk vs tambahan. File model 3D milik user (`.glb`, `.fbx`, `.obj`, `.blend`) bisa diimpor atau dijadikan acuan;
SketchUp diekspor dulu ke `.glb`.

- Ukuran yang tidak ada di bahan = tebakan. Tulis di brief dan sebut ke user, jangan dijadikan angka di layar.
- Isi ruangan yang bukan bagian produk diberi keterangan di video ("ilustrasi", "tidak termasuk").
- Logo dan desain pihak lain tidak disalin.

## 2. Cerita

Satu model, **tanpa cut**: luar → atap dan dinding depan terangkat → isi masuk satu per satu → malam, lampu menyala →
menutup lagi + ajakan. 20–45 detik, 4–6 benda utama. Satu benda = satu kata benda di VO.

1. Naskah dan VO seperti biasa (skill `voiceover`).
2. Waktu adegan dari kata VO:

   ```bash
   npm run beats -- --words public/audio/<slug>/vo.words.json --rules src/projects/<slug>/beat-rules.json --out src/projects/<slug>/beats.json
   ```

   `beat-rules.json`: `{"fps": 30, "lead": 0.2, "tail": 1.2, "rules": {"bar": {"word": "bar"}, "meja": {"word": "meja", "nth": 2}}}`.
   `nth` = kemunculan ke berapa, `offset` = geser detik. VO diganti → jalankan ulang, gambar dan label ikut pindah.
   Tanpa VO: tulis `beats.json` dengan tangan (contohnya di `_example/explainer-3d`).

## 3. Model

Salin `blender/scenes/coffee_shop.py` ke `blender/scenes/<slug_dengan_garis_bawah>.py`. Satuan meter, x kiri ke kanan, y jalan ke
belakang, z ke atas.

| Butuh | Pakai |
|---|---|
| Kotak, atap miring, silinder/kerucut, daun | `Part(...).box / prism / cylinder / blob`, lalu `.build()` |
| Dinding dengan pintu dan jendela | `wall(part, 'x' atau 'y', run, tebal, z, bahan, [(dari, sampai, bawah, atas)])` |
| Bahan, lantai keramik, kaca, lampu | `mat(...)`, `tiled(...)`, `alpha=`, `glow_socket(...)` |
| Benda jatuh / tumbuh / lapisan terangkat | `film.drop_in(obj, beat)`, `film.pop_in(...)`, `film.lift(...)` |
| Malam dan lampu | `film.dusk = beat`, `film.lamp(...)` |
| Kamera | daftar `Shot(mulai, titik, az, el, jarak, drift, move)`; antar shot selalu bergerak halus |
| Titik label | `film.anchors = lambda t: {'nama': (x, y, z)}` |

Aturan:

- **Satu benda = satu `Part`**, supaya jatuh sebagai satu benda. Benda yang dipindah dibuat di sekitar titik nol lalu diberi `location`.
- **`drop_in` diisi waktu katanya:** benda sudah mendarat saat katanya diucapkan, bukan baru mulai jatuh.
- **Dua permukaan tidak boleh sebidang.** Bidang yang sama tinggi atau sama dalam akan berkedip saat kamera bergerak. Beri jarak
  `LAYER` (4 mm); mikrometer tidak cukup. Benda di atas lantai tertanam atau berdiri tepat di permukaan, tidak punya bidang
  atas yang sama.
- Warna permukaan yang jauh lebih terang dari latar mudah jadi putih rata: turunkan sedikit warnanya.
- Sisakan ruang: subjek di y ±600–1350, judul di atasnya, caption di bawahnya.

## 4. Cek sebelum render panjang

```bash
A="--scene <nama> --beats src/projects/<slug>/beats.json"
npm run blender -- check $A                                                    # wajib OVERLAPS: 0
npm run blender -- stills $A --frames 1s,4.5s,9s --scale 50 --out analysis/<slug>/3d
npm run blender -- anchors $A --out src/projects/<slug>/anchors.json
```

`check` memeriksa seluruh film tiap 0,5 detik dan menulis pasangan permukaan, waktunya, dan tempatnya. **Lihat still-nya**
(Read `sheet.png`), termasuk satu still per benda setelah mendarat. Tunjukkan 3–5 still ke user dan tunggu setuju sebelum
film penuh.

## 5. Film

```bash
npm run blender -- film $A --out public/<slug>/film.mp4 --slices 3
```

- Jalankan di background. Patokan: film 14,5 detik 1080×1920 selesai ±7 menit dengan 3 slice di kartu
  grafis 12 GB. Beri tahu user perkiraannya; komputer lain bisa lebih lama.
- `--slices` = Blender yang jalan bersamaan; kurangi bila memori kartu grafis kurang. Adegan berlampu lambat: `--shadow-scale 0.5`.
- Ubah gambar, beats, atau kamera → render ulang film **dan** `anchors`. Mengubah teks atau label saja cukup di Remotion.
- `--save out/3d/<slug>.blend` menyimpan file untuk dibuka user di Blender.

## 6. Label di Remotion

Salin `src/projects/_example/explainer-3d/` (contoh: composition `Explainer3dExample`; tanpa `filmFile` tampil latar kosong).
Komponen di `src/components/styles/s8-miniature/Labels.tsx`: `Headline`, `StepTitle`, `CalloutCard` (garisnya mengikuti
`anchorAt()`), `MiniatureCaptions`, `EndButton`.

- Label muncul **setelah** benda mendarat (+0,3–0,5 detik) dan hilang sebelum kamera pindah.
- Frame pertama sudah berisi judul: itu juga sampulnya.
- Teks rata tengah = x 540 (`TEXT_CENTER_X`), bukan tengah area aman. Garis label tidak melewati teks lain.
- SFX: bunyi jatuh di waktu mendarat, whoosh saat atap terangkat, klik saat lampu menyala.

## 7. Sebelum bilang selesai

1. Tonton lembar still gabungan (`npm run stills -- --comp <Id> --frames ...`), lalu lihat **6–8 frame berurutan** di momen
   kamera bergerak pada ukuran penuh: tidak ada bagian yang muncul-hilang.
2. `npm run safezone` dan `npm run qc` tanpa FAIL.
3. Sebut ke user apa yang tebakan (ukuran, isi, warna) dan apa yang belum dicek.

## Batas

Hasilnya miniatur bersih, bukan render arsitektur fotorealistik. Orang, kain, tanaman detail, dan bentuk organik terbatas.
Tidak cocok untuk video yang harus memperlihatkan produk asli: pakai footage.
