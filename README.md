# Video Maker Kit

Bikin video **motion graphics 2D** untuk konten marketing (Reels/TikTok 9:16, YouTube 16:9) bersama Claude:
pilih style S1–S7 **atau pakai referensi sendiri**, naskah voice over, storyboard yang patuh safe zone, animasi Remotion, narasi ElevenLabs,
QC otomatis, sampai draft CapCut.

Ada dua versi:

| Versi | Untuk | Hasil |
|---|---|---|
| **Plugin Claude Code** `video-maker` | Claude Code (Pro, Max, Team, atau API) | Video MP4 jadi: render Remotion, narasi, QC, draft CapCut |
| **Plugin lite** `video-maker-lite` | Claude chat (claude.ai), termasuk paket gratis | Rencana produksi: brief, style, naskah VO, storyboard, preview animatic HTML |

Tanpa AI video generation: visual hanya dari animasi kode + footage/foto milik sendiri.

## 1. Plugin Claude Code

Di Claude Code:

```text
/plugin marketplace add irvandi183/video-maker-2d
/plugin install video-maker@video-maker-kit
/video-maker:setup
```

`setup` mengecek Node.js dan ffmpeg, menyalin template project Remotion ke folder kerja, `npm install`,
membuat `.env`, lalu merender dua still demo. Setelah itu:

```text
/video-maker:video-baru promo menu baru kedai kopi, Reels 30 detik
```

Punya referensi atau dokumentasi acara sendiri:

```text
/video-maker:reference-analysis tiru gaya D:/referensi/contoh.mp4, warnanya pakai brand saya
/video-maker:recap-footage D:/foto-gathering jadi Reels 40 detik
```

S1–S7 hanya titik awal. Yang ditiru dari referensi adalah gayanya; logo, karakter, foto, dan musik pihak lain
diganti milik sendiri.

### Butuh

- **Node.js ≥ 23.6** dan **ffmpeg** (setup menjelaskan cara pasangnya; tidak memasang sendiri).
- Render pertama mengunduh Chrome Headless Shell (±100 MB, sekali).
- **ElevenLabs API key milik sendiri** untuk narasi/SFX/musik/transkrip (isi sendiri di `.env`). Tanpa key,
  semua animasi tetap jalan.
- Opsional: CapCut desktop + CapCut MCP untuk draft otomatis (lihat skill `capcut-edit`).

### Isi plugin

| Skill | Fungsi |
|---|---|
| `video-maker` | Aturan inti, katalog style S1–S7, safe zone, desain, audio, QC (dimuat otomatis) |
| `setup` | Siapkan project dari template |
| `video-baru` | Brief → style → naskah → storyboard → rencana build |
| `reference-analysis` | Pakai referensi sendiri (video, poster, moodboard, brand) sebagai gaya video |
| `recap-footage` | Folder foto + klip acara jadi satu video recap multi-panel |
| `motion-build` | Bangun/ubah animasi Remotion |
| `voiceover` | Narasi, SFX, musik ElevenLabs + sinkron |
| `render-export` | Render MP4, overlay alpha, still |
| `color-correct` | Koreksi warna footage (bila diminta) |
| `capcut-edit` | Susun footage + overlay + audio di CapCut |

Template project berisi theme untuk ketujuh style, composition contoh S1/S3/S7, 11 template promo (stiker,
label harga, pin lokasi, dll.) dan overlay sederhana (title, lower third, caption), layout recap foto + klip untuk 16:9 dan 9:16, theme awal untuk referensi sendiri, skrip QC/safe zone/audio master, dan test.

## 2. Plugin lite untuk Claude chat

Sekali saja, di claude.ai atau aplikasi Claude:

1. Nyalakan **Settings → Capabilities → Code execution and file creation** (di tampilan baru:
   *Create and edit files*).
2. Buka **Plugins** di sidebar (claude.ai/customize/plugins) → **Add → Add marketplace**, isi `irvandi183/video-maker-2d`.
3. Pilih **video-maker-lite** → **Add**.
4. Mulai chat: "Bikin konsep Reels 30 detik untuk promo menu baru kedai kopi".

Versi lite tidak bisa merender MP4, memanggil ElevenLabs, atau membuka CapCut. Hasilnya rencana produksi
yang bisa ditempel ke Claude Code untuk dieksekusi.

**Tanpa GitHub:** unduh [`dist/video-maker-lite.zip`](dist/video-maker-lite.zip), lalu **Plugins → Add → Upload
plugin**. Bila sidebar masih menampilkan **Customize**: Skills → **+** → Create skill → Upload a skill.

Plugin penuh `video-maker` ada di marketplace yang sama, tapi skill-nya ditulis untuk project di komputer (Node.js,
ffmpeg, Remotion). Untuk chat, pilih versi lite.

## Font & aset

- Semua font di template adalah Google Fonts (OFL). Font berlisensi milik sendiri bisa dipasang di
  `src/theme/display-font.ts` dan disimpan di `public/fonts/` (di-ignore git).
- Tidak ada footage, foto, logo, musik, atau suara pihak lain di repo ini.

## Lisensi

MIT. Lihat [LICENSE](LICENSE). Remotion punya lisensi sendiri (gratis untuk perorangan dan tim kecil, perusahaan lebih besar
perlu lisensi): cek [remotion.dev/license](https://www.remotion.dev/license) sebelum dipakai di perusahaan.
