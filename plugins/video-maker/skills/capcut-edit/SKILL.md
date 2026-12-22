---
name: capcut-edit
description: "Susun video akhir di CapCut dari footage user, overlay/animasi 2D Remotion, narasi, musik, dan SFX: siapkan bahan per elemen, rencana edit (edit.json), lalu panduan susun manual atau draft otomatis lewat CapCut MCP (VectCutAPI, opsional). Pakai saat user minta mengedit footage, menempel animasi ke video, atau menyusun draft CapCut."
---

# CapCut edit (komposisi akhir)

CapCut desktop adalah tempat komposisi final untuk video berbasis footage. Project ini menyiapkan bahan;
user (atau CapCut MCP) menyusunnya.

## Aturan

- Footage asli tidak pernah diubah; hanya file/folder yang ditunjuk user.
- **Bahan editable per elemen:** tiap stiker, blok caption, transisi, SFX, dan potongan suara = file/klip
  sendiri. Jangan satu overlay `.mov` sepanjang video atau satu stem audio penuh, supaya user masih bisa
  menggeser dan mengganti tiap elemen di CapCut.
- Overlay & footage satu resolusi dan fps dengan kanvas.

## 1. Bahan

| Bahan | Lokasi | Cara siap |
|---|---|---|
| Footage asli | `input/<slug>/` | Probe dulu (`ffprobe`), tidak diubah |
| Rencana edit | `src/projects/<slug>/edit.json` | Langkah 2 |
| Overlay 2D per elemen | `out/<slug>/parts/<nn>_<nama>.mov` | Skill `render-export` (ProRes 4444) |
| Klip 2D penuh | `out/<slug>/<slug>_<comp>_v###.mp4` | Skill `render-export` |
| Narasi | `public/audio/<slug>/*.mp3` + `manifest.json` | Skill `voiceover` + `audio:master --preset vo` |
| Backsound | `public/audio/<slug>/music_ducked.mp3` | `references/audio-mix.md` |
| SFX | `public/audio/sfx/*.mp3` | `npm run tts -- sfx-kit` |

## 2. Rencana edit

```json
{
  "canvas": {"width": 1080, "height": 1920, "fps": 30},
  "clips": [{"file": "input/<slug>/IMG_0012.MOV", "in": 3.2, "out": 7.8, "scene": "s01-hook"}],
  "overlays": [{"file": "out/<slug>/parts/01_title.mov", "start": 1.0}],
  "audio": [{"file": "public/audio/<slug>/s01-hook.mp3", "start": 0.0, "track": "narration"}]
}
```

Durasi klip per scene mengikuti durasi narasi (manifest). Potong jeda/kesalahan di footage bicara hanya di
bagian diam; cek ulang dengan transkrip (`npm run transcribe`) bahwa tidak ada kata yang terpotong, dan
lihat frame di tiap sambungan (gerak tangan bisa meloncat).

## 3a. Susun manual (default)

Beri user daftar langkah + tabel timing:

```
video      ← footage berurutan (main track), volume 0 bila suara di-master terpisah
overlay    ← tiap .mov di detik start-nya
narration  ← VO per scene
music      ← backsound (sudah di-ducking), fade in 0,5 s / out 1,5 s
sfx        ← cue di beat animasi (whoosh 2–4 frame sebelum gerak)
```

Alpha tidak terbaca → pakai versi greenscreen + Chroma Key.

## 3b. Draft otomatis lewat CapCut MCP (opsional, perlu izin user untuk memasang)

Tool: [VectCutAPI](https://github.com/sun-guannan/VectCutAPI) (open source, Python), didaftarkan sebagai
server MCP. Jelaskan langkah pasangnya dan biarkan user menyetujui; jangan memasang diam-diam.

- `project_name` wajib `cc_<slug>_v###` dan **belum ada** di folder draft CapCut (`save_draft` menghapus
  folder bernama sama). Cek dulu folder draft (Windows:
  `%LOCALAPPDATA%\CapCut\User Data\Projects\com.lveditor.draft\`).
- Jangan pernah membuka/menulis draft milik user (nama tanpa awalan `cc_`).
- Satuan waktu detik; `start`/`end` = potongan sumber, `target_start` = posisi di timeline.
- Panggilan `add_video` pertama ke track selain `"video"` (overlay dulu); footage memakai
  `track_name: "video"` (main track). Panggil satu per satu, jangan paralel.
- Setelah `save_draft`, **selalu** `npm run capcut:finalize -- --project cc_<slug>_v###` (ID baru, nama &
  path asli, relink aset, `draft_content.json`).
- Minta user membuka CapCut (restart bila draft belum muncul), review, export.

## 4. Preview cepat tanpa CapCut (bukan final)

```bash
ffmpeg -i input/<slug>/footage.mp4 -itsoffset <detik> -i out/<slug>/parts/01_title.mov -filter_complex "[0:v][1:v]overlay=0:0:format=auto:eof_action=pass" -c:a copy analysis/<slug>/preview.mp4
```

## 5. Lapor

Path bahan/draft, daftar track, timing tiap klip/overlay/audio, dan apa yang belum dicek (mis. "belum
dibuka di CapCut").
