---
name: setup
description: Siapkan project video maker baru di folder kerja (salin template Remotion, cek Node & ffmpeg, npm install, .env, render uji). Jalankan sekali per folder proyek sebelum membuat video.
argument-hint: "[nama-folder]"
disable-model-invocation: true
---

# Setup project video maker

Argumen user: $ARGUMENTS (nama folder opsional; default folder kerja saat ini).

## 1. Cek alat

Jalankan dan laporkan versinya:

```bash
node --version      # wajib ≥ 23.6 (menjalankan skrip .ts langsung)
npm --version
ffmpeg -version     # wajib (analisis, audio master, QC)
ffprobe -version
```

Bila ada yang belum terpasang, **jangan memasang sendiri**. Jelaskan cara pasangnya ke user lalu tunggu:
- Node.js LTS terbaru: https://nodejs.org (Windows: `winget install OpenJS.NodeJS.LTS`, macOS: `brew install node`).
- ffmpeg: Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Linux `sudo apt install ffmpeg`.

## 2. Salin template

Template ada di plugin ini: `${CLAUDE_PLUGIN_ROOT}/template` (bila variabel itu tidak terisi: dua folder di
atas folder skill ini, lalu `template/`).

- Folder tujuan = argumen user, atau folder kerja saat ini bila kosong.
- Bila tujuan sudah berisi `package.json`/`src/`, **jangan menimpa**: tanyakan ke user dulu (folder lain,
  atau lewati file yang sudah ada).
- Salin seluruh isi template (termasuk `.gitignore` dan `.env.example`), bukan folder `template` itu sendiri.

## 3. Install & konfigurasi

```bash
npm install
```

- Buat `.env` dari `.env.example`. **User sendiri** yang mengisi `ELEVENLABS_API_KEY` (dari elevenlabs.io →
  Profile → API Keys). Jangan minta key ditempel ke chat, jangan mencetak isi `.env`.
- Tanpa key ElevenLabs semua animasi tetap jalan; hanya narasi/SFX/musik/transkrip yang butuh key.
- Sarankan `git init` agar perubahan bisa dilacak (opsional, tanya user).

## 4. Uji

```bash
npm run typecheck
npm test
npx remotion still KineticDemo out/_tests/kinetic.png --frame=40
npx remotion still CinematicDemo out/_tests/cinematic.png --frame=90
```

- Render pertama mengunduh Chrome Headless Shell (sekali, ±100 MB). Beritahu user sebelum menjalankan.
- Lihat kedua PNG (Read) dan pastikan teks & latar tampil.
- Bila ada key: `npm run tts -- estimate --input src/projects/_example/narration.json` (tanpa biaya).

## 5. Lapor

Ringkas: versi alat, lokasi project, hasil typecheck/test, dua still demo, status key ElevenLabs (terisi atau
belum, tanpa menampilkan nilainya). Tawarkan langkah berikut: `/video-maker:video-baru` atau
`npm run studio` untuk melihat semua composition (Demos, Promo, Overlays, Recap).

## Opsional (jelaskan, jangan pasang tanpa izin)

- **CapCut MCP** untuk menulis draft CapCut otomatis: lihat skill `capcut-edit`.
- **Blender 4.2+** untuk video miniatur 3D (style S8, skill `explainer-3d`): https://www.blender.org/download/.
- **Font berlisensi** milik user: taruh file di `public/fonts/` (di-ignore git) dan muat di
  `src/theme/display-font.ts`.
