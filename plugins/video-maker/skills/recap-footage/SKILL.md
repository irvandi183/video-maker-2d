---
name: recap-footage
description: Susun video recap dari banyak foto dan klip milik user (acara, gathering, peluncuran produk, kaleidoskop akhir tahun) jadi satu video 9:16 atau 16:9 dengan layout multi-panel, potongan sesuai narasi, dan warna kamera asli. Pakai saat user punya folder foto/video dan minta "jadikan video", "recap", "dokumentasi acara", "aftermovie", atau "rekap tahunan".
---

# Recap foto + klip

File asli **hanya dibaca**. Skrip membuat salinan kerja di `public/footage/<slug>/` (di-ignore git).

## 1. Brief

Tanya yang belum diketahui: folder sumber, rasio, durasi, pakai narasi atau tidak, pakai teks/musik atau tidak,
momen atau orang yang wajib ada dan yang **tidak boleh** muncul. Hanya pakai folder yang user tunjuk.
Gaya teks/pembuka: kode S1–S7 atau referensi user (skill `reference-analysis`).

## 2. Lihat isinya, jangan menebak dari nama file

```bash
npm run footage:index -- --dir "<folder video>" --name <slug>              # tiap shot + thumbnail, di analysis/footage/<slug>/
npm run photos:sheet -- --dir "<folder foto>" --out analysis/<slug>/photos  # lembar bernomor + index.tsv
```

Buka semua sheet (Read). Pilih yang tajam, wajah terlihat, ada gerak atau emosi. Buang yang buram, mata tertutup,
punggung semua, atau hampir kembar. Klip yang dipilih: cek juga beberapa frame di detik yang dipakai.

## 3. Daftar scene

Salin `src/projects/_example/recap/footage.ts` ke `src/projects/<slug>/footage.ts`, sesuaikan import, lalu isi
`SOURCE_DIR`, `WORK_DIR`, `STAGE`, dan `SCENES`.

| Layout | Isi | Cocok untuk |
|---|---|---|
| `fill` | 1 gambar penuh | Searah kanvas: klip potret di 9:16, foto grup di 16:9 |
| `center` | 1 potret utuh di tengah 16:9 | Potret yang tidak boleh terpotong (sisi kosong) |
| `split2`, `split3` | 2–3 kolom | Gambar potret |
| `stack2`, `stack3` | 2–3 baris | Gambar lanskap di 9:16 |
| `bento` | 1 potret + 2 lanskap | Campuran di 16:9 |

- Ragu memilih: `layoutFor(['portrait', 'landscape', 'landscape'], STAGE)`.
- Ritme: 1,8–3 detik per scene; layar penuh diselingi multi-panel; jangan 3 scene berlayout sama berturut-turut.
- Kepala terpotong: foto pakai `position: '50% 20%'`, klip pakai `focusY: 0.2`.
- Belum ada footage: pakai `draftPlaceholder('Foto grup')` supaya user bisa menyetujui susunannya dulu.
- Dengan narasi: `start`/`end` scene mengikuti detik kata di `<id>.words.json`, gambar cocok dengan yang diucapkan.

## 4. Siapkan salinan kerja

```bash
npm run edit:prep -- --edit src/projects/<slug>/footage.ts [--only id1,id2] [--force]
```

- Klip dipotong seukuran panelnya, 30 fps. Foto ditegakkan (EXIF) dan dikecilkan. Potongan yang melewati akhir
  klip sumber ditolak, supaya gambar tidak membeku.
- File yang sudah ada dilewati: setelah mengubah detik, layout, atau warna pakai `--only <id> --force`.
- **Warna kamera dipertahankan.** Orang gelap karena backlight: `tone: {lift: {strength: 0.5}}` pada klip itu,
  tunjukkan still sebelum|sesudah dulu. Jangan memberi look ke semua footage.

## 5. Susun, render, cek

1. Daftarkan di `src/projects/index.tsx` (contoh `<Composition>` ada di komentar file contoh). `voFile`,
   `musicFile`, `musicVolume` diisi bila dipakai; `null` bila user minta tanpa audio.
2. Pembuka, judul, dan penutup dibuat sebagai layer sendiri di atas `Recap` (skill `motion-build`).
3. Still di **tengah setiap scene** (`npm run stills -- --comp <Id> --frames 1.2s,3.6s,...`) lalu lihat: panel
   kosong, wajah terpotong, orang yang tidak boleh muncul, gambar yang sama dua kali.
4. Render, `npm run finish:mix` bila ada audio. 9:16 juga `npm run safezone` dan `npm run qc`.

Variasi pembuka/warna sekaligus: `npm run render:variants` (cara pakai di awal `scripts/render-variants.ts`).

## Batas

- Foto Live Photo/HEIC bergantung pada build ffmpeg; yang tidak terbaca dilaporkan `photos:sheet`. Minta user
  mengekspor JPG.
- Nama orang di foto tidak ditebak. Teks nama hanya dari user.
