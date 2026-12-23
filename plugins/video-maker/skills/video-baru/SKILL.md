---
name: video-baru
description: "Mulai video baru dari nol: tanya brief (tujuan, platform, durasi, format), usulkan style S1–S8 atau referensi milik user dan minta user memilih, tulis naskah VO, storyboard per beat, lalu rencana build. Pakai saat user bilang \"bikin video\", \"video baru\", atau hanya menyebut topik."
argument-hint: "[topik atau brief singkat]"
---

# Video baru

Brief dari user: $ARGUMENTS

Baca dulu skill `video-maker` (aturan wajib) dan referensinya: `styles.md`, `design-rules.md`,
`safe-zone.md`, `vo-guide.md`.

## 1. Lengkapi brief (satu pesan, pertanyaan singkat)

Tanyakan hanya yang belum diketahui:

| Hal | Pilihan umum |
|---|---|
| Tujuan & penonton | promo, edukasi, launching, rekrutmen, profil brand |
| Platform & rasio | Reels/TikTok 9:16, YouTube/trailer 16:9, feed 1:1 |
| Durasi | 15–35 s (Reels), 45–90 s (YouTube) |
| Format | 2D penuh, miniatur 3D (S8, butuh Blender), edit footage, hybrid |
| Bahan | footage/foto/logo milik user (path folder), fakta (harga, alamat, kontak) |
| Referensi | contoh video/poster/moodboard/brand yang disuka (path file), atau belum ada |
| Suara | VO ElevenLabs (gaya natural/energik/hangat), suara asli di footage, atau tanpa VO |

Fakta yang belum pasti ditulis sebagai placeholder dan ditandai, tidak dikarang.

## 2. Style (wajib bertanya)

Usulkan 2–3 kode style yang cocok + alasan satu kalimat masing-masing (lihat tabel "Cocok untuk" di
`styles.md`), **ditambah pilihan "pakai referensi sendiri" (REF)**, lalu **tanya user** mau yang mana. Jangan
lanjut sebelum user memilih, kecuali kode sudah disebut di brief.

User mengirim referensi atau memilih REF: jalankan skill `reference-analysis` sebelum naskah. Bahan utamanya folder
foto/klip acara: pakai skill `recap-footage`. User memilih S8 atau minta 3D: skill `explainer-3d` (cek Blender dulu).

## 3. Naskah VO

- Struktur: hook ≤ 3 s → 2–3 poin → penawaran/inti → satu CTA.
- Bahasa lisan natural (vo-guide §4a), 135–160 kata/menit; hitung kata vs durasi target.
- Tulis sebagai `src/projects/<slug>/narration.json` (id per scene). Tag audio ditambahkan tanpa mengubah
  kata yang sudah disetujui user.

## 4. Storyboard per beat

Tabel: waktu (s), VO, visual & gerak, teks di layar (≤ 7 kata), SFX, posisi (cek safe zone untuk 9:16).
Untuk visual yang butuh contoh, render 2–3 still opsi desain (judul/stiker) dan tunjukkan sebelum build
penuh.

## 5. Rencana build

- Slug proyek (kebab-case), folder `src/projects/<slug>/`, composition id.
- Daftar komponen yang dipakai ulang dari template vs yang dibuat baru.
- Musik: gaya + 2–3 variasi untuk dipilih (audio-mix.md).
- Urutan: VO → timeline dari `manifest.json` → scene → still → render → safezone/QC → final.

Minta persetujuan user atas naskah + storyboard, lalu lanjut ke skill `voiceover` dan `motion-build`.
