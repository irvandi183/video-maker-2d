---
name: render-export
description: Render composition Remotion ke MP4 final, overlay transparan (ProRes 4444 / WebM alpha), greenscreen, still PNG, atau contact sheet, lalu verifikasi hasilnya (alpha, safe zone, QC). Pakai saat user minta render, export, overlay untuk CapCut, file final, atau cek frame.
---

# Render & export

## Perintah

```bash
# MP4 final (H.264 yuv420p bt709, dari remotion.config.ts)
npx remotion render <CompId> out/<slug>/<slug>_<comp>_v001.mp4 --crf=18

# Overlay alpha (ProRes 4444) untuk CapCut
npx remotion render <CompId> out/<slug>/<slug>_<comp>_v001.mov --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png --props=./props/transparent.json

# Overlay alpha ringan (WebM VP9)
npx remotion render <CompId> out/<slug>/<slug>_<comp>_v001.webm --codec=vp9 --pixel-format=yuva420p --image-format=png --props=./props/transparent.json

# Greenscreen (cadangan Chroma Key)
npx remotion render <CompId> out/<slug>/<slug>_<comp>_green_v001.mp4 --props=./props/greenscreen.json

# Still dan contact sheet (satu bundle)
npx remotion still <CompId> out/<slug>/frame_<n>.png --frame=<n>
npm run stills -- --comp <CompId> --frames 30,2.5s,120 --out analysis/<slug>/stills

# Sebagian durasi
npx remotion render <CompId> out/<slug>/part.mp4 --frames=100-200
```

- Props selalu lewat file JSON (`--props=./props/<nama>.json`), bukan JSON inline (quote rusak di Windows).
- Render > 2 menit: jalankan di background. Render pertama mengunduh Chrome Headless Shell (sekali).
- Format ke CapCut: **`.mov` ProRes 4444**. PNG sequence tidak dipakai.

## Verifikasi

```bash
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt -show_entries format=duration -of compact <file>
```

- Alpha: `pix_fmt` harus `yuva444p10le`/`yuva444p12le` (ProRes) atau `yuva420p` (VP9).
- Uji tumpuk di atas warna:
  ```bash
  ffmpeg -v error -f lavfi -i color=c=0x335577:s=1080x1920:d=2 -i out/x.mov -filter_complex "[0][1]overlay=format=auto" -frames:v 1 analysis/alpha_check.png
  ```
  lalu lihat `analysis/alpha_check.png`.
- Ekstrak 4–6 frame dari hasil render dan lihat sebelum lapor.
- 9:16: `npm run safezone -- --in <file> --out analysis/<slug>/safezone.png --at <detik teks terbanyak>` dan
  `npm run qc -- --in <file> --report analysis/qc/<slug>` (FAIL = belum boleh dikirim).
- Mix akhir: `npm run finish:mix -- --in <render.mp4> --out <final.mp4>` bila true peak > −1 dBTP.

## Final

Pindahkan file yang dikirim ke `out/<slug>/final/` dengan nama rapi dan buat `final/README.txt`
(`references/workflow.md` di skill `video-maker`). Versi 720p untuk WA:
`ffmpeg -i in.mp4 -vf scale=720:1280 -c:v libx264 -crf 23 -c:a aac out_720p.mp4`.

## Lapor

Path file lengkap, durasi, resolusi, codec, ukuran, dan apa yang sudah/belum dicek.
