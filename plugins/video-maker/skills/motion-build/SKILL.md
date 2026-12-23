---
name: motion-build
description: Bangun atau ubah animasi motion graphics 2D di Remotion memakai library template (theme, lib, components, styles S3/S7, template promo) dengan struktur src/projects/<slug>. Pakai saat user minta bikin animasi, explainer, intro, lower third, stiker, overlay, atau merekreasi referensi.
---

# Motion build

Baca dulu (folder skill `video-maker`): `references/motion-quality.md`, `references/remotion-code.md`,
`references/design-rules.md`, `references/styles.md` (style yang dipilih user), dan spesifikasi beat
referensi bila ada (`docs/references/<slug>.md`). Style **REF**: warna, font, dan tempo dari
`src/theme/<slug>.ts` (skill `reference-analysis` langkah 5), bukan dari theme S1–S8.

## 1. Scaffold proyek

```
src/projects/<slug>/
  config.ts      # teks, brand, warna override, fakta
  timeline.ts    # BEATS: { start, duration } per beat, dalam frame (pakai sec(detik, fps))
  scenes/        # satu file per beat
  <Name>.tsx     # composition utama: latar + <Sequence> per scene + <Audio>
```

Daftarkan di `src/projects/index.tsx` (`<Folder name="<slug>">` + `<Composition>` dengan `id`, `width`,
`height`, `fps`, `durationInFrames` dari timeline, `defaultProps`).

## 2. Pakai yang sudah ada

| Butuh | Komponen / fungsi |
|---|---|
| Latar kertas, tanah, awan parallax | `Paper`, `Ground`, `CloudLayer`, `Cloud` (`src/components/scenery`) |
| Muncul dengan overshoot | `PopIn` |
| Teks mengetik / headline 2 baris | `TypeOn`, `Headline` |
| Garis/jalur tergambar | `DrawPath` (opsi `dashed`), `FollowPath`, `DottedTrail` |
| Pan/zoom kamera | `Camera` |
| HP, pesawat | `Phone`, `Plane` |
| S3 kinetic | `src/components/styles/s3-kinetic/` (`Kin`, `Sunburst`, `SceneWhip`, `SpeedLines`, `ExtrudeText`, `Pill`, `Kicker`, `KineticCaptions`) |
| S6 cutout | `src/components/cutout/`, `src/lib/cutout.ts` (`stepFrame`, `boil`) |
| S7 cinematic | `src/components/styles/s7-cinematic/` (`BlurLine`, `BlurStack`, `BigWord`, `SectionLabel`, `LightField`, `Motes`, `Cursor`) |
| S8 miniatur 3D | `src/components/styles/s8-miniature/` (`Headline`, `StepTitle`, `CalloutCard`, `MiniatureCaptions`, `EndButton`) + skill `explainer-3d` |
| Template promo / title / caption | `src/templates/promo/`, `src/templates/overlays/` (lihat `references/templates.md`) |
| Fungsi murni | `sec`, `progress`, `stagger`, `readHoldFrames` (timing), `ease.*`, `typedText`, `countUp`, `safeZoneIssues` |

Contoh hidup: `ReelsExample` (S3 utuh dengan caption, di `src/projects/_example/reels/`), `KineticDemo` (S3), `CinematicDemo` (S7), `StyleDemo` (flat), `Explainer3dExample` (S8). Perilaku baru yang
reusable → `src/lib` (dengan test di `tests/`) atau `src/components`.

## 3. Pola scene

```tsx
export function SceneHook(): ReactElement {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [25, 50], [1, 1.3], {easing: ease.inOutCubic, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <Camera zoom={zoom}>
      <PopIn delay={6}><ProductArt /></PopIn>
      <Headline top="MENU BARU" bottom="SUDAH ADA" delay={25} x={540} y={600} />
    </Camera>
  );
}
```

## 4. Sinkron dengan VO

- Durasi scene = max(durasi animasi minimum, durasi audio di `manifest.json` + 0,3 s).
- Kata yang harus pas dengan gerak: ambil `start` dari `<id>.words.json` (masuk 2–3 frame sebelum kata).
- `<Audio src={staticFile('audio/<slug>/<id>.mp3')} />` di dalam `<Sequence>` scene; musik + SFX di
  composition utama (level: `references/audio-mix.md`).

## 5. Iterasi & cek

1. `npm run studio` untuk preview (user bisa melihat langsung).
2. `npm run stills -- --comp <Id> --frames 30,2.5s,120 --out analysis/<slug>/stills` → lihat contact sheet.
3. Rekreasi referensi: render lalu `npm run compare -- --ref <ref> --render <file>`; perbaiki beat yang
   meleset > 3 frame.
4. 9:16: cek safe zone (`npm run safezone`) di momen teks terbanyak.
5. `npm run typecheck && npm test` sebelum lapor selesai.
