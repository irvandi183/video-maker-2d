# Kualitas gerak

Target: gerak terasa "agency-grade", smooth, dan terbaca. Easing ada di `src/lib/easing.ts`, timing di
`src/lib/timing.ts`.

## Easing

| Gerak | Nilai default |
|---|---|
| Objek masuk | `ease.outBack` (overshoot ±8%) atau `spring` dengan `damping` 12–14 |
| Pindah posisi / kamera | `ease.inOutCubic` |
| Objek keluar | `ease.inCubic`, durasi ±70% dari masuk |
| Gerak konstan (awan drift, rotasi terus) | linear, pelan |

Selalu `extrapolateLeft/Right: 'clamp'` kecuali memang butuh lanjut.

## Timing

- Stagger antar elemen sejenis 3–5 frame; jangan munculkan grup sekaligus.
- Teks harus sempat terbaca: hold minimal `0.3 s + 0.06 s × jumlah huruf` setelah selesai masuk
  (`readHoldFrames()` di `src/lib/timing.ts`).
- Objek kecil masuk dalam 8–12 frame; objek besar/kamera 15–30 frame (@30 fps).
- Whip/transisi cepat 6–8 frame, tambahkan motion blur atau speed lines (3–5 garis dash).

## Kontinuitas

- Ganti beat dengan gerak (pan, zoom, flip, morph, objek keluar-masuk); hindari hard cut kecuali
  referensinya memang cut.
- Elemen dunia (tanah, awan) tetap ada dan bergerak konsisten terhadap kamera (parallax).
- Dua gerak beruntun overlap 2–4 frame (gerak berikut mulai sebelum yang lama berhenti).

## Larangan

- `Math.random()` / nilai acak tanpa seed: pakai `random('seed')` dari `remotion`.
- Animasi CSS (`transition`, `@keyframes`, `animation`): semua gerak dihitung dari `useCurrentFrame()`.
- Posisi pecahan yang membuat teks kabur saat diam: bulatkan posisi teks saat hold.
- Linear untuk objek yang muncul/berhenti, semua elemen muncul bersamaan, teks berganti sebelum terbaca,
  pop tanpa easing (kecuali disengaja sebagai beat).
