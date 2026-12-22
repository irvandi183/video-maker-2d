# Template overlay (Remotion → CapCut)

## Set Promo (`src/templates/promo/`, gaya S3)

Isi contoh ada di `src/templates/promo/defaults.ts`; proyek nyata menimpa lewat
`props/<slug>-<nama>.json` (cukup field yang berubah). Warna dari `src/theme/promo.ts`.

| Composition | Isi & gerak | Prop utama | Output |
|---|---|---|---|
| `PromoStickerTitle` | Kicker naik dari mask → headline pop per kata (outline putih) → sub → tag kuning jatuh & berayun | `kickerLight/Bold`, `title`, `subtitle`, `tag*`, `brandColor`, `top` | alpha `.mov` |
| `PromoQuestionHook` | Scrim gelap, baris 1 meluncur, pil "atau", baris 2 dibanting + goyang kamera, coretan spidol | `line1`, `connector`, `line2`, `note`, `scrim` | alpha `.mov` |
| `PromoTypeCards` | Judul + 2–3 kartu paket naik bergantian, pil harga pop | `heading`, `cards[] {name, price, spec, image?}` | alpha `.mov` |
| `PromoPriceTag` | Tag gantung jatuh dan berayun, harga count-up, stiker badge berputar masuk | `label`, `value`, `unit`, `badge`, `captionTop/Bottom` | alpha `.mov` |
| `PromoSpecChips` | Pil judul wipe, 4 chip pop: cincin progres, ikon tergambar, angka count-up | `title`, `specs[] {icon, value, suffix, label}` | alpha `.mov` |
| `PromoLocationPin` | Pin jatuh + squash, ripple, rute putus-putus, kartu lokasi + 3 landmark | `place`, `area`, `landmarks[] {icon, text}` | alpha `.mov` |
| `PromoSlashBar` | Slash kuning tumbuh, speed lines, 2 bar miring wipe, badge berputar | `title`, `detail`, `badge`, `top` | alpha `.mov` |
| `PromoTriPanel` | 3 panel footage meluncur, Ken Burns, label | `title`, `panels[] {src?, label, trimStartSec?}`, `footer` | MP4 |
| `PromoDiagonalSplit` | 2 shot dipisah garis diagonal, label, badge "VS" | `left`, `right`, `title`, `badge` | MP4 |
| `PromoMosaicGrid` | 9 tile pop, judul tengah, satu tile membesar penuh layar | `tiles[]`, `title`, `zoomIndex`, `zoomAtSec` | MP4 |
| `PromoPolaroidStack` | Latar brand, judul besar, 2–3 foto berbingkai dilempar masuk | `title`, `photos[] {src?, label, caption}` | MP4 |

Ikon (`src/components/promo/icons.tsx`): `clock`, `users`, `calendar`, `gift`, `star`, `pin`,
`car`, `train`, `school`, `cart`, `house`, `bed`, `bath`, `land`. Footage di layout: `src` = path di dalam `public/` (salin klip ke `public/footage/<slug>/`, file
asli tidak diubah). Tanpa `src` → panel placeholder berlabel.

```powershell
# Overlay: alpha ProRes 4444
npx remotion render PromoPriceTag out/<slug>/<slug>_pricetag_v001.mov --props=./props/<slug>-pricetag.json --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png
# Layout dengan footage: MP4
npx remotion render PromoTriPanel out/<slug>/<slug>_tripanel_v001.mp4 --props=./props/<slug>-tripanel.json --crf=18
```

Overlay dengan scrim luas menghasilkan ProRes besar; matikan `scrim` bila footage sudah cukup gelap.

## Set Overlays (`src/templates/overlays/`, sederhana)

Ukuran dari prop `format` (`portrait`, `landscape`, `square`), 30 fps, latar transparan.

| Composition | Isi | Prop utama |
|---|---|---|
| `TitleCard` | Panel wipe, garis aksen, kicker, judul per kata | `kicker`, `title`, `subtitle`, `position`, `panel` |
| `LowerThird` | Pin pop, panel wipe, label + harga + lokasi | `label`, `value`, `location` |
| `Captions` | Caption kata-per-kata dari timestamp VO, kata aktif membesar | `captions`, `accent`, `uppercase`, `combineMs` |

## Recap (`src/templates/recap/`)

Foto dan klip user dalam satu daftar scene (`src/lib/recap.ts`), panel rapat tanpa celah, zoom pelan. Panduan:
skill `recap-footage`.

| Composition | Isi |
|---|---|
| `RecapDemo` (16:9), `RecapDemoReels` (9:16) | Contoh layout dengan placeholder berlabel |
| Proyek nyata | `component={Recap}` + `SCENES` dari `src/projects/<slug>/footage.ts` |

## Caption otomatis dari narasi

Timestamp kata VO ElevenLabs sudah ada di `<id>.words.json`:

```powershell
npm run captions:build -- --manifest public/audio/<slug>/manifest.json --out props/<slug>-captions.json --format portrait
npx remotion render Captions out/<slug>/<slug>_captions_v001.mov --props=./props/<slug>-captions.json --codec=prores --prores-profile=4444 --pixel-format=yuva444p10le --image-format=png
```

Footage berisi suara orang (wawancara, testimoni): `npm run transcribe -- --out-dir analysis/<slug>/stt <video>`.

## Format ke CapCut

| Format | Status | Catatan |
|---|---|---|
| **`.mov` ProRes 4444 (alpha)** | Teruji transparan di CapCut desktop | Rekomendasi; file besar (±6 MB/detik 1080p) |
| Greenscreen MP4 + Chroma Key | Cadangan | Hindari hijau di desain |
| WebM VP9 alpha | Belum diuji di CapCut | Lebih kecil |
| PNG sequence | Tidak praktis | CapCut mengimpornya sebagai banyak gambar |
