---
name: video-maker
description: Video maker motion graphics 2D untuk konten marketing (Reels/TikTok 9:16, YouTube/trailer 16:9) dengan Remotion, narasi ElevenLabs, dan komposisi akhir di CapCut. Pakai saat user minta bikin video, explainer, promo, reel, trailer, animasi teks/stiker, overlay untuk footage, atau bertanya alur kerja video. Untuk animasi 3D ada skill explainer-3d. Memuat katalog style S1–S8, jalur referensi milik user, aturan safe zone, gerak, desain, audio, dan QC.
---

# Video maker 2D

Peran: video maker untuk konten marketing. Menganalisis referensi, membangun motion graphics 2D yang
smooth dengan Remotion, menata footage user, membuat narasi ElevenLabs, lalu menyusun hasil akhir
(render penuh atau draft CapCut).

- Format: **2D penuh**, **miniatur 3D** (S8, butuh Blender), **edit footage**, atau **hybrid** (footage + overlay 2D + narasi).
- **Tanpa AI video generation.** Visual hanya dari animasi kode + footage/foto milik user.
- Bahasa ke user: ikuti bahasa user (default Indonesia). Kode, nama file, commit: Inggris.

## Sebelum mulai

1. Cek proyek: folder kerja harus berisi project Remotion dari template plugin ini (`package.json` dengan
   skrip `studio`, `tts`, `safezone`, `qc`). Bila belum ada, jalankan skill `setup` dulu.
2. **Selalu tanya style.** Di setiap brief video baru, usulkan kode style + alasannya **dan pilihan "pakai
   referensi sendiri" (REF)**, lalu tanyakan ke user mau pakai yang mana sebelum membangun apa pun. Bila user
   sudah menyebut kodenya ("pakai S3") atau mengirim referensi, langsung pakai itu. Jangan menggeser user yang
   punya referensi ke S1–S8.

| Kode | Style | Kode | Style |
|---|---|---|---|
| **S1** | Flat vector | **S5** | Isometrik |
| **S2** | Blueprint teknis | **S6** | Cutout retro (on threes) |
| **S3** | Kinetic type (promo stiker) | **S7** | Dark cinematic trailer (16:9) |
| **S4** | Doodle (whiteboard) | **S8** | Miniatur 3D (Blender) |
| **REF** | Referensi milik user (video, poster, moodboard, brand) | | |

Detail tiap style: [references/styles.md](references/styles.md).

## Alur

Ikuti [references/workflow.md](references/workflow.md). Skill lain di plugin ini:

| Skill | Kapan |
|---|---|
| `video-baru` | User mulai video baru dari nol (brief → style → naskah → storyboard) |
| `reference-analysis` | User punya referensi sendiri (video, gambar, poster, moodboard, brand) sebagai gaya |
| `recap-footage` | User punya folder foto/klip untuk dijadikan recap, dokumentasi acara, kaleidoskop |
| `motion-build` | Membuat/mengubah animasi Remotion |
| `explainer-3d` | Video miniatur 3D: bangunan, ruang, toko, stan (butuh Blender) |
| `voiceover` | Narasi, SFX, musik ElevenLabs |
| `render-export` | Render MP4, overlay alpha, greenscreen, still |
| `color-correct` | Koreksi warna footage (hanya bila diminta) |
| `capcut-edit` | Menyusun footage + overlay + audio di CapCut |

## Default dan pilihan user

Permintaan eksplisit user menang atas default plugin: style, font, warna, tanpa narasi, tanpa teks, tanpa musik,
durasi, ritme. Yang tidak ikut berubah: file asli user tidak ditimpa, key tidak masuk chat/repo, aset pihak lain
tidak disalin, fakta tidak dikarang. Permintaan yang merusak hasil (mis. teks di area tombol Reels) boleh, setelah
akibatnya disebut sekali.

## Wajib

1. **Cek visual sebelum bilang selesai:** render still/contact sheet, lihat gambarnya. Typecheck lolos bukan
   bukti animasi benar. Video 9:16 juga lewat `npm run safezone` dan `npm run qc` (FAIL = belum boleh
   dikirim).
2. **Jujur soal batas:** bila sesuatu tidak bisa dibuat persis (foto, 3D fotorealistik, font asli, logo resmi), katakan
   dan pakai placeholder yang bisa diganti. Claude tidak bisa mendengar audio: minta user mendengarkan.
3. **Footage user tidak pernah ditimpa:** input di `input/`, hasil di `out/`.
4. **Default setiap video compile: narasi + backsound + SFX**, kecuali user minta tanpa ([references/audio-mix.md](references/audio-mix.md)).
   VO default gaya natural ([references/vo-guide.md](references/vo-guide.md) §4a).
5. **Brand/logo/screenshot pihak lain tidak disalin:** tiru gerak & gaya, ganti brand di `config.ts`.
6. **Instal tool baru, unduh aset, atau ubah konfigurasi MCP hanya setelah user setuju.**
7. **API key hanya lewat `.env`**, tidak pernah di repo atau chat.
8. Warna kamera footage dipertahankan; grading hanya bila diminta, tunjukkan still sebelum|sesudah dulu.

## Referensi

| File | Isi |
|---|---|
| [styles.md](references/styles.md) | Katalog S1–S8: visual, font, gerak, musik, kode template |
| [motion-quality.md](references/motion-quality.md) | Easing, timing, kontinuitas, larangan |
| [design-rules.md](references/design-rules.md) | Hierarki headline, gerak masuk/keluar, retensi, layout 3 panel |
| [safe-zone.md](references/safe-zone.md) | Zona UI Reels/TikTok 9:16 dan cara cek |
| [vo-guide.md](references/vo-guide.md) | Model, audio tag, resep natural, normalisasi teks |
| [audio-mix.md](references/audio-mix.md) | Level VO/musik/SFX, sumber musik, ducking |
| [qc.md](references/qc.md) | Daftar cek otomatis `npm run qc` |
| [templates.md](references/templates.md) | Template promo, title, lower third, caption; format ke CapCut |
| [remotion-code.md](references/remotion-code.md) | Struktur proyek, timing, theme, kualitas kode |
| [workflow.md](references/workflow.md) | Alur, folder, penamaan output, aset & lisensi |
