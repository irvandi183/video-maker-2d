# CLAUDE.md: project video maker 2D

Project ini dibuat dari plugin **video-maker** (Remotion + ElevenLabs + CapCut). Aturan lengkap ada di
skill `video-maker` dan referensinya; ringkasnya:

- **Selalu tanya style** saat brief video baru: S1–S8 (usulkan + alasan) atau **referensi milik user** (REF).
- Permintaan eksplisit user menang atas default (style, warna, tanpa narasi/teks/musik).
- **Cek visual sebelum bilang selesai** (still/contact sheet); 9:16 juga `npm run safezone` + `npm run qc`.
- **Footage user tidak pernah ditimpa**: input di `input/`, hasil di `out/`.
- Default setiap video: narasi + backsound + SFX.
- **Tanpa AI video generation**; brand/logo pihak lain tidak disalin.
- **API key hanya di `.env`**, tidak pernah di chat atau repo.
- Bahasa ke user: ikuti user. Kode, nama file, commit: Inggris.

## Perintah

```bash
npm run studio                 # preview semua composition
npm run typecheck              # tsc --noEmit
npm test                       # vitest
npm run stills -- --comp <Id> --frames 30,2.5s,120 --out analysis/<slug>/stills
npx remotion render <Id> out/<slug>/<slug>_main_v001.mp4 --crf=18
npm run tts -- estimate|voices|library|say|batch|sfx|sfx-kit|music ...
npm run audio:master -- --in a.mp3 --out b.mp3 --preset vo|music|sfx
npm run finish:mix -- --in <render.mp4> --out <final.mp4>
npm run transcribe -- --out-dir analysis/<slug>/stt <video...>
npm run captions:build -- --manifest <m.json> --out props/<slug>-captions.json
npm run analyze -- --input "<video>" [--fps 4] [--panels N]
npm run compare -- --ref "<referensi>" --render out/<file>.mp4
npm run grade -- --in <video> --out public/footage/<slug>/x.mp4 --look natural|warm|night --preview <png>
npm run footage:index -- --dir "<folder>" --name <library>        # shot + thumbnail klip user
npm run photos:sheet -- --dir "<folder>" --out analysis/<slug>/photos   # lembar foto bernomor
npm run edit:prep -- --edit src/projects/<slug>/footage.ts         # salinan kerja klip + foto recap
npm run beats -- --words <vo.words.json> --rules <beat-rules.json> --out <beats.json>   # kata VO → waktu adegan
npm run blender -- check|stills|anchors|film --scene <nama> --beats <beats.json> ...     # miniatur 3D (S8), butuh Blender 4.2+
npm run safezone -- --in <render> --out analysis/<slug>/safezone.png [--at 2,9,31]
npm run qc -- --in <render.mp4> [--comp <Id> [--props <p.json>]] [--report <dir>]
npm run capcut:finalize -- --project cc_<nama>    # hanya bila memakai CapCut MCP
```

## Struktur

- `src/theme/`: token gaya (warna, font). Jangan tulis hex di komponen. Display font: `display-font.ts`.
- `src/lib/`: fungsi murni + test di `tests/`.
- `src/components/`: primitive (`motion`, `scenery`, `props`, `text`, `cutout`, `promo`, `styles/s3-kinetic`,
  `styles/s7-cinematic`, `styles/s8-miniature`).
- `blender/`: model, kamera, dan cahaya untuk S8. `kit/` = alat umum, `scenes/<nama>.py` = satu video.
- `src/templates/`: template promo, overlays (title, lower third, caption), recap (foto + klip multi-panel).
- `src/projects/_example/`: contoh yang disalin: `reels/` (Reels S3 utuh, composition `ReelsExample`), `explainer-3d/` (S8, `Explainer3dExample`), `recap/footage.ts`, `reference/theme.ts` (theme dari referensi user).
- `src/projects/<slug>/`: satu video (`config.ts`, `timeline.ts`, `scenes/`, composition, `narration.json`);
  daftarkan di `src/projects/index.tsx`.
- `src/compositions/`: demo (`StyleDemo`, `KineticDemo`, `CinematicDemo`, `OverlayDemo`). Contoh layout recap: `RecapDemo`, `RecapDemoReels`.
