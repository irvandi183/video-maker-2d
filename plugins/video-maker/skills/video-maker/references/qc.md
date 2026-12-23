# QC otomatis (`npm run qc`)

Pemeriksa video 9:16 sebelum dikirim. **FAIL = belum boleh dikirim.** Exit code 1 bila ada FAIL. QC tidak
menggantikan cek visual: lembar safe zone selalu dilihat dengan mata.

```powershell
npm run qc -- --in out/<slug>/<file>.mp4 [--comp <CompositionId> [--props props/<p>.json]] [--script "<narration.json>#<lineId>" --stt] [--report analysis/qc/<slug>]
```

| Flag | Fungsi |
|---|---|
| `--in` | Render MP4 yang dicek (wajib) |
| `--comp` + `--props` | Baca data QC dari composition (`props.qc`) dan render **QC mask** (teks saja) untuk cek safe zone tiap 0,2 s |
| `--script` + `--stt` | Transkrip ElevenLabs Scribe (pakai kredit) → WER naskah vs suara + kecepatan VO |
| `--report` | Folder laporan `.qc.md`, `.qc.json`, lembar safe zone, mask, transkrip |
| `--min-dur` / `--max-dur` | Ganti batas durasi |

## Daftar cek

| Grup | Cek | Ambang | Level |
|---|---|---|---|
| Format | Ukuran, fps, codec | 1080×1920, 30 fps, h264 yuv420p | ukuran FAIL, lain WARN |
| Format | Durasi | target 20–35 s, batas 15–40 s | WARN |
| Audio | Loudness | −16 LUFS ±1,5 (±3 = WARN) | FAIL di luar ±3 |
| Audio | True peak | ≤ −1 dBTP; > 0 = clipping | WARN / FAIL |
| Audio | Suara mulai cepat | hening awal ≤ 0,6 s | WARN |
| Audio | Lubang suara | tidak ada hening > 1,2 s di tengah | WARN |
| Visual | Frame hitam | 0 | FAIL |
| Visual | Gambar beku | ≤ 1,5 s (kecuali end card 3 s terakhir) | WARN |
| Visual | Ritme | jeda event visual ≤ 3,5 s; median ≤ 3 s | WARN |
| Narasi | Sesuai naskah | WER ≤ 15% (≤ 30% = WARN) | FAIL |
| Narasi | Kecepatan VO | 135–160 kata/menit; < 115 / > 165 | WARN |
| Komposisi | Kata per teks | ≤ 7 kata per elemen | FAIL |
| Komposisi | Waktu baca | ≥ maks(25 f; 0,3 s + 0,06 s/huruf) setelah animasi masuk | FAIL |
| Komposisi | Suara hook | kata VO pertama ≤ 0,5 s atau SFX di 6 frame awal | FAIL |
| Komposisi | Teks hook | teks pertama ≤ 1 s | WARN |
| Komposisi | Nama proyek/brand | disebut ≤ 5 s | FAIL |
| Komposisi | Satu CTA | mulai ≥ 3 s sebelum akhir, tampil ≥ 2 s | FAIL |
| Komposisi | Kepadatan SFX | ≤ 1 per 1,5 s | WARN |
| Komposisi | Musik di bawah VO | selisih 8–12 LU (stem); < 6 FAIL; > 15 WARN | FAIL / WARN |
| Komposisi | Safe zone | teks tidak masuk UI ≥ 2 sampel berturut | FAIL |

## Data QC dari composition

Composition yang ingin dicek penuh mengisi `props.qc` di `calculateMetadata`:

```ts
qc: {
  texts: [{id, text, from, duration}],   // frame
  cta: {from, to}, projectAt: 3.6, firstWordSec: 0.1,
  sfx: [frame, …],
  audio: {voice: 'audio/<slug>/vo.mp3', music: 'audio/<slug>/music.mp3', musicVolume: 1},
}
```

Mode `qcMask: true` harus merender **hanya teks** (misalnya filter magenta di atas hitam), supaya QC bisa
mengukur posisi teks.

## Pelajaran

| Temuan | Penyebab | Perbaikan |
|---|---|---|
| Codec `yuvj420p` | Render programatik tanpa `colorSpace: 'bt709'` | Samakan opsi render dengan `remotion.config.ts` |
| True peak > −1 dBTP | VO + musik + SFX menumpuk | `npm run finish:mix` |
| WER tinggi palsu | Transkrip lama dipakai ulang | Transkrip ulang bila lebih tua dari video |
| Caption tak terbaca | Teks gelap di plate gelap | Caption putih di plate; cek kontras ≥ 4,5:1 |
