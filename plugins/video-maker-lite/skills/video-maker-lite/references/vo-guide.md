# Panduan voice over (ElevenLabs + audio tags)

> Versi lite: perintah `npm run ...` dan path `src/...` di file ini hanya berlaku di Claude Code dengan plugin video-maker.

Sumber: dokumentasi ElevenLabs "Prompting Eleven v4" + uji praktik. Cek ulang dokumentasi bila model
berubah.

## 1. Model

| Model | Pakai untuk | Catatan |
|---|---|---|
| **`eleven_v4`** (default) | Semua VO marketing | Audio tag paling andal, Bahasa Indonesia, maks 10.000 karakter/request |
| `eleven_v4_turbo` | Draft cepat / uji naskah | Lebih murah, kualitas sedikit di bawah v4 |
| `eleven_multilingual_v2` | Cadangan | **Tidak mendukung tag** (tag dibaca keras); `scripts/tts.ts` menolak teks bertag |

Setting v4: hanya **stability** dan **similarity** (tanpa SSML `<break>`).

## 2. Audio tag

- Dalam kurung siku, **bahasa Inggris**, tepat sebelum kalimat: `[warm, inviting tone] Halamannya luas.`
- Harus menggambarkan sesuatu yang **terdengar** (nada, emosi, non-verbal), bukan gerakan atau musik.
- Deskriptif lebih presisi: `[calm, reassuring voice]` > `[calm]`.
- Non-verbal (`[soft chuckle]`, `[inhales]`) boleh di tengah/akhir kalimat.
- Maks ±1 tag per kalimat, tidak di setiap kalimat. Cocokkan dengan karakter voice.
- Tag tidak 100% diikuti: uji satu kalimat dulu sebelum batch.

## 3. Tanda baca

| Teknik | Efek | Contoh |
|---|---|---|
| `...` | Jeda & bobot | `Rasanya kuat... tapi tetap lembut.` |
| HURUF BESAR (maks 1 kata/kalimat) | Penekanan | `cuma LIMA menit dari stasiun` |
| `!` / `?` | Antusias / bertanya | `Lagi cari tempat ngopi?` |
| Kalimat pendek | Ritme tegas | `Cepat. Rapi. Siap pakai.` |
| `[short pause]` | Jeda eksplisit | `Dan harganya? [short pause] Mulai...` |

## 4. Kamus tag

| Bagian naskah | Tag | Tujuan |
|---|---|---|
| Hook (0–3 s) | `[curious, upbeat]`, `[excited]` | Menghentikan scroll |
| Lokasi / akses | `[confident, clear]`, `[warm, confident]` | Meyakinkan |
| Spesifikasi | `[clear, informative]`, `[steady, friendly]` | Mudah dicerna |
| Lifestyle / emosi | `[warm, inviting tone]`, `[gentle, heartfelt]` | Membayangkan |
| Sentuhan manusiawi | `[soft chuckle]`, `[light laugh]`, `[inhales]` | Natural |
| Harga / promo | `[excited]`, `[emphatic]`, `[urgent but friendly]` | Mendorong aksi |
| Kepercayaan | `[calm, reassuring voice]`, `[sincere]` | Kredibilitas |
| CTA | `[friendly, inviting]`, `[upbeat, warm]` | Ajakan ramah |

Hindari: `[shouting]`, `[crying]`, `[sarcastic]`, aksen, dan tag efek suara (SFX dibuat terpisah).

## 4a. Default: natural seperti manusia

Versi ekspresif (stability 0.3, tag di tiap kalimat, banyak kapital) terdengar dibuat-buat. Resep natural:

| Aspek | Resep | Hindari |
|---|---|---|
| Bahasa | Lisan: "nyari", "deket", "nggak", "aja", partikel "sih/deh/ya/nah" | Bahasa tulisan kaku |
| Tag | 1 tag gaya pembuka (`[casual, friendly]`, `[warm, relaxed]`) + maks 1 non-verbal | Tag tiap kalimat |
| Penekanan | Lewat susunan kalimat & koma | Kapital berulang |
| Napas | Kalimat 8–15 kata | Kalimat sangat panjang |
| Setting | `--stability 0.5 --similarity 0.8` | Stability ≤ 0.3 |
| Take | Satu take utuh per naskah pendek | Menyambung banyak take beda emosi |
| Finishing | `npm run audio:master -- --preset vo` (EQ, de-ess, kompresi, −16 LUFS) | Suara mentah |

Preset contoh di `src/projects/_example/vo-styles/` (`*-natural.json` = default; tanpa `-natural` =
ekspresif). Voice ID di preset berasal dari Voice Library publik ElevenLabs; cek masih tersedia lewat
`npm run tts -- library --lang id`.

## 4b. Anti-flat

Rancang arc energi: hook naik → info stabil → emosi turun-hangat → harga puncak → CTA ramah.

| Teknik | Cara tulis |
|---|---|
| Arah nada | `[curious, bright, rising tone]`, `[lower, sincere]` |
| Arah tempo | `[confident, quick pace]`, `[emphatic, slower]` |
| Pertanyaan retoris | `...tapi tetap hemat?` |
| Jeda sebelum reveal | `Harganya... mulai...` |
| Fragmen pendek | `Empat pilihan kopi. Tiga menu sarapan.` |

Ukur tanpa mendengar: `npm run vo:metrics -- a.mp3 b.mp3` (pitch range & LRA; makin besar makin hidup,
bandingkan relatif antar take). Claude tidak bisa mendengar: minta user mendengarkan hasil akhirnya.

## 5. Normalisasi teks Indonesia

| Tulisan | Tulis di naskah |
|---|---|
| Rp1,2 M | `satu koma dua miliar rupiah` |
| 120 m² | `seratus dua puluh meter persegi` |
| Jam 08.30 | `jam setengah sembilan pagi` |
| UMKM / diskon 10% | `u-em-ka-em` / `diskon sepuluh persen` |
| Nomor telepon | dieja per kelompok angka |
| Nama brand asing | fonetis bila salah ucap (uji dulu) |

## 6. Durasi & tempo

| Platform | Durasi | Pola |
|---|---|---|
| Reels / TikTok | 15–35 s | Hook ≤ 3 s → 2–3 keunggulan → penawaran → CTA |
| YouTube / profil | 45–90 s | Hook → masalah → solusi → bukti → penawaran → CTA |

Kecepatan target 135–160 kata/menit (`npm run vo:tempo` untuk menyesuaikan). Perkiraan dulu dengan
`npm run tts -- estimate` (tanpa API).

## 7. Alur

1. Naskah polos per scene di `src/projects/<slug>/narration.json` (`id`: huruf, angka, `-`, `_`).
2. Claude sebagai *enhancer*: **tidak mengubah kata user**, hanya menambah tag, `...`, `!`, `?`.
3. `npm run tts -- estimate --input <narration.json>`
4. Uji satu kalimat: `npm run tts -- say --text "..." --out analysis/vo_test.mp3 --stability 0.5`
5. `npm run tts -- batch --input <narration.json> --out-dir public/audio/<slug>` → `<id>.mp3`,
   `<id>.words.json` (timestamp kata tanpa tag), `manifest.json` (durasi).
6. Master: `npm run audio:master -- --in <raw> --out <mastered> --preset vo`.
