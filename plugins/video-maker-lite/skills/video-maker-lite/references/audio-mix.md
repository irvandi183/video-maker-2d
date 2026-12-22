# Audio mix: VO, backsound, SFX

> Versi lite: perintah `npm run ...` dan path `src/...` di file ini hanya berlaku di Claude Code dengan plugin video-maker.

Setiap video yang di-compile **wajib** punya tiga lapis audio: narasi, backsound (musik), dan SFX. Stem
disiapkan terpisah supaya volumenya masih bisa diatur di editor.

## Lapisan & level

| Lapis | Sumber | Finishing | Target |
|---|---|---|---|
| Narasi | ElevenLabs (`npm run tts`) | `npm run audio:master -- --preset vo` | −16 LUFS |
| Backsound | Musik milik user / berlisensi / Eleven Music | `--preset music` + ducking | 8–10 dB di bawah suara saat ada suara (±−25 LUFS); ±−18 LUFS saat tanpa suara (konten energik) |
| SFX | Kit SFX (`npm run tts -- sfx-kit`) | `--preset sfx` | ±−20 LUFS per cue |

- Narasi selalu paling jelas. Musik tanpa vokal saat ada narasi.
- **Batas bawah musik:** musik ±−40 LUFS di bawah suara terdengar "anyep" (hampir hilang). Musik yang
  hanya 4–5 dB di bawah suara terlalu keras. Jaga selisih 8–12 LU, ukur di stem musik bagian yang ada
  suaranya (`ffmpeg -i music.mp3 -af ebur128 -f null -`), bukan hanya loudness mix akhir.
- Pad gelap di bawah 200 Hz hilang di speaker HP: pilih musik dengan isi mid yang terdengar.
- Mix akhir: `npm run finish:mix -- --in <render.mp4> --out <final.mp4>` (limiter true peak −1,5 dBTP).

## Sumber musik

| Opsi | Catatan |
|---|---|
| Musik milik user / pustaka bebas royalti | Paling aman; catat di `public/LICENSES.md` |
| **Eleven Music** | `npm run tts -- music --preset <id> --seconds <n> --out <file>`; instrumental; API untuk paket berbayar. Cek *music terms* ElevenLabs untuk pemakaian komersial |
| Pustaka musik CapCut | Ditambahkan manual oleh user di CapCut. Musik "trending" berhak cipta tidak dipakai di render kita |

Preset prompt ada di `src/audio/music-prompts.json`; prompt musik ditulis dalam bahasa Inggris.

### Pilih musik berbasis referensi (wajib)

Preset generik sering salah rasa (gitar akustik + ukulele + tepuk tangan terdengar seperti "tutorial
memasak"). Alur:

1. Kumpulkan 3–5 referensi yang audio + visualnya pas (dari user atau riset).
2. Analisis: BPM, kerapatan cut, kurva energi, kapan musik naik, instrumen dominan, vokal/tidak.
3. Tulis prompt dari temuan itu.
4. Generate 2–3 variasi pendek, **mix dengan VO**, user pilih → baru generate durasi penuh.

Hindari klise stok: ukulele, tepuk tangan, siulan, glockenspiel ceria, gitar "happy corporate", dan
piano + strings "lagu motivasi" untuk trailer brand.

| Format | Gaya awal | Tempo |
|---|---|---|
| Brand premium | Soft piano, ambient corporate | 70–90 BPM |
| Keluarga / lifestyle hangat | Warm lo-fi / soft electric guitar + pads | 85–100 BPM |
| Reels / promo energik | Upbeat pop / house ringan | 110–124 BPM |
| Trailer produk/aplikasi (S7) | Tech-launch elektronik / ambient sinematik | 90–120 BPM |

## Kit SFX

Definisi di `src/audio/sfx-kit.json`; `npm run tts -- sfx-kit` membuat `public/audio/sfx/<id>.mp3`
(yang sudah ada dilewati).

| Cue | Dipakai saat |
|---|---|
| `whoosh-soft` / `whoosh-fast` | Transisi, pan kamera, whip |
| `pop-ui` | Ikon/kartu muncul |
| `click-tap` | Tap layar HP |
| `ding-price` | Reveal harga / promo |
| `pin-drop` | Pin lokasi jatuh |
| `text-type` | Typewriter (sangat pelan) |
| `riser-short` | Menjelang reveal / logo |
| `logo-shimmer` | End card / logo |

Aturan: SFX tepat di frame beat (`timeline.ts`), maks ±1 SFX per 1,5 detik, whoosh mulai 2–4 frame
**sebelum** gerakan.

## Ducking

Musik diturunkan saat narasi bicara (pre-render):

```powershell
ffmpeg -i music.mp3 -i narration_full.mp3 -filter_complex "[0:a][1:a]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[duck]" -map "[duck]" music_ducked.mp3
```

`narration_full.mp3` = semua narasi di posisi timeline-nya. Tambahkan fade musik `afade=t=in:d=0.5` dan
`afade=t=out:st=<durasi-1.5>:d=1.5`. Di Remotion, ducking juga bisa lewat `volume` per frame pada `<Audio>`.

## Susunan track di editor

```
video      ← footage / animasi 2D penuh (main track)
overlay    ← animasi 2D alpha
narration  ← VO
music      ← backsound (sudah di-ducking)
sfx        ← cue SFX di beat animasi
```
