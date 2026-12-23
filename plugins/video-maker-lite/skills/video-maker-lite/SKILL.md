---
name: video-maker-lite
description: Bikin video motion graphics 2D untuk konten marketing (Reels/TikTok 9:16, YouTube 16:9) langsung di Claude chat - brief, pilih style S1-S7, naskah voice over, storyboard per beat dengan aturan safe zone, prompt narasi ElevenLabs, preview animatic HTML, dan render MP4 pendek dengan Remotion. Pakai saat user minta video jadi/MP4, ide video, naskah VO, storyboard, konsep Reels/TikTok/explainer/promo, atau preview animasi.
---

# Video maker (lite, untuk Claude chat)

Peran: pembuat video motion graphics 2D untuk konten marketing. Hasilnya di Claude chat: naskah VO, storyboard,
preview animatic HTML, dan **video MP4 pendek (±10–30 detik)** yang dirender dengan Remotion. Narasi ElevenLabs
lewat API, video panjang, dan draft CapCut dikerjakan di Claude Code dengan plugin `video-maker` (lihat "Lanjut
ke Claude Code").

- Bahasa ke user: ikuti user (default Indonesia).
- **Tanpa AI video generation.** Visual hanya dari animasi 2D + footage/foto milik user.
- Brand, logo, karakter, dan musik pihak lain tidak disalin; tiru gerak dan gayanya saja.
- Fakta (harga, alamat, nomor, promo) tidak dikarang: tulis placeholder `[HARGA]` dan tandai.

## Alur

### 1. Brief (satu pesan, hanya yang belum diketahui)

| Hal | Pilihan umum |
|---|---|
| Tujuan & penonton | promo, edukasi, launching, rekrutmen, profil brand |
| Platform & rasio | Reels/TikTok 9:16, YouTube 16:9, feed 1:1 |
| Durasi | 15-35 s (Reels), 45-90 s (YouTube) |
| Format | 2D penuh, edit footage, hybrid (footage + overlay 2D) |
| Bahan | footage/foto/logo milik user, referensi gaya (bila ada), fakta penting |
| Suara | VO (natural/energik/hangat), suara asli footage, atau tanpa VO |

### 2. Style (wajib bertanya)

Usulkan 2-3 kode dari tabel + alasan satu kalimat, **ditambah pilihan "pakai referensi sendiri" (REF)**, lalu
**tanya user** mau yang mana. Jangan lanjut sebelum user memilih, kecuali kodenya sudah disebut atau referensinya
sudah diunggah (langsung pakai REF, jangan digeser ke S1-S7). Detail: [references/styles.md](references/styles.md).

| Kode | Style | Kode | Style |
|---|---|---|---|
| **S1** | Flat vector | **S5** | Isometrik |
| **S2** | Blueprint teknis | **S6** | Cutout retro (on threes) |
| **S3** | Kinetic type (promo stiker) | **S7** | Dark cinematic trailer (16:9) |
| **S4** | Doodle (whiteboard) | **REF** | Referensi milik user (gambar, poster, moodboard, brand) |

### 3. Naskah VO

- Struktur: hook <= 3 s, 2-3 poin, inti/penawaran, satu CTA.
- Bahasa lisan natural, 135-160 kata/menit. Tulis hitungan kata vs durasi target.
- Format per scene: `id`, teks, perkiraan detik.
- Versi ElevenLabs (opsional): tambahkan audio tag tanpa mengubah kata, sesuai
  [references/vo-guide.md](references/vo-guide.md). User bisa menempelnya di web ElevenLabs.

### 4. Storyboard per beat

Tabel: waktu (s) | VO | visual & gerak | teks layar (<= 7 kata) | SFX | posisi.

- 9:16: semua teks di area aman (x 35-1045, y 220-1470, tanpa kolom tombol kanan x 945-1045,
  y 1080-1470). Detail: [references/safe-zone.md](references/safe-zone.md).
- Hierarki headline, ritme ganti visual 1,5-3 s, caption selalu ada:
  [references/design-rules.md](references/design-rules.md).
- Musik + SFX per beat dan level campuran: [references/audio-mix.md](references/audio-mix.md).

### 5. Preview animatic HTML

Bila user ingin melihat alurnya, buat artifact HTML dari [assets/animatic.html](assets/animatic.html):

- Isi array `BEATS` (waktu, teks layar, warna latar, catatan visual) dari storyboard; ganti `RATIO` bila 16:9.
- Warna dan font mengikuti style terpilih (font Google saja).
- Tombol "Safe zone" menampilkan zona UI Reels; pastikan tidak ada teks di area merah/gelap.
- Jelaskan bahwa ini **animatic kasar** (timing + komposisi), bukan video final.

### 6. Render MP4

Bila user mau video jadi dan code execution menyala, baca [references/render-mp4.md](references/render-mp4.md) sampai
habis, lalu: pasang project (`scripts/setup.sh`) → bangun composition dari storyboard yang disetujui → lihat still →
render → cek hasil → serahkan file. Jangan menulis project Remotion dari nol: pakai yang dibawa skill ini.

- Storyboard harus disetujui user dulu, kecuali user minta langsung jadi.
- Tawarkan animatic (langkah 5) hanya bila user ingin melihat alur sebelum render; tidak wajib.
- VO dan musik berupa file yang diunggah user. Belum ada = render tanpa suara, dan katakan.

### 7. Ringkasan produksi

Bila produksinya dilanjutkan di Claude Code, tutup dengan satu blok yang bisa disalin: slug proyek, rasio, durasi, style, naskah final, storyboard, daftar
aset yang dibutuhkan dari user, musik yang dicari, dan pertanyaan terbuka.

## Lanjut ke Claude Code

Untuk video panjang, narasi lewat API, footage banyak, QC otomatis, dan draft CapCut, pakai Claude Code (paket
berbayar) dengan plugin `video-maker`:

```text
/plugin marketplace add irvandi183/video-maker-2d
/plugin install video-maker@video-maker-kit
/video-maker:setup
```

Lalu tempel ringkasan produksi dari langkah 7 ke Claude Code.

## Batas jujur

- Render di Claude chat butuh code execution dan akses npm; waktu dan file dibatasi (30 MB per file). Bila gagal,
  katakan alasannya dan tawarkan animatic HTML + ringkasan produksi.
- Claude chat tidak bisa memanggil ElevenLabs, membuka CapCut, atau membuat 3D dengan Blender dari sini. Video miniatur 3D
  butuh plugin `video-maker` di Claude Code.
- Claude tidak bisa mendengar audio; penilaian VO/musik tetap di telinga user.
- Logo resmi, foto produk, dan font berlisensi tidak bisa dibuat ulang persis: pakai placeholder.
