# Aturan kode Remotion

## Struktur

- Satu video = `src/projects/<slug>/` berisi `config.ts` (teks/brand), `timeline.ts` (frame),
  `scenes/*.tsx`, dan composition utama. Daftarkan di `src/projects/index.tsx` (satu `<Folder>` per proyek).
- Primitive dipakai ≥ 2 proyek → pindah ke `src/components/`.
- File scene ≤ 300 baris, fungsi ≤ 50 baris; pecah sub-komponen bila lebih.

## Timing

- Angka frame hanya di `timeline.ts` (atau dari detik lewat `sec(detik, fps)` di `src/lib/timing.ts`).
- Scene dibungkus `<Sequence from durationInFrames>`; di dalam scene, frame lokal mulai dari 0.
- Komponen menerima `delay` (frame) bila perlu offset, bukan menghitung frame global.

## Gaya & aset

- Warna/font/stroke dari `src/theme/*`; tidak ada hex literal di komponen.
- Font lewat `@remotion/google-fonts` (`loadFont`). Display font default di `src/theme/display-font.ts`
  (Figtree); font berlisensi milik user dimuat dari `public/fonts/` (folder itu di-ignore git).
- Aset statis di `public/`, panggil dengan `staticFile()`; gambar pakai `<Img>`, video pakai `<OffthreadVideo>`.
- SVG digambar inline sebagai komponen React bila bentuknya perlu bergerak.

## Composition

- Setiap composition menerima prop `background` (default warna theme; `'transparent'` untuk overlay).
- Props **composition** diketik dengan `type` (bukan `interface`): Remotion mensyaratkan
  `Record<string, unknown>`. Props komponen biasa tetap `interface`. Default props lengkap saat registrasi.
- Props via CLI pakai file JSON (`--props=./props/<nama>.json`), bukan JSON inline (quote rusak di Windows).
- Resolusi: 9:16 = 1080×1920, 16:9 = 1920×1080, 1:1 = 1080×1080, 30 fps. Rekreasi mengikuti referensi.

## Kualitas

- Logika murni (interpolasi, typewriter, counter, layout) di `src/lib/` + test Vitest di `tests/`.
- Tanpa `console.log`, tanpa `any`; pakai `unknown` + narrowing untuk input luar.
- Sebelum bilang selesai: `npm run typecheck`, `npm test`, render still dan **lihat gambarnya**.
- Bundle Remotion lewat skrip (`scripts/lib/bundle.ts`, `withBundle`) supaya folder temp dibersihkan;
  `bundle()` mentah meninggalkan ±0,5 GB per panggilan di folder temp.
