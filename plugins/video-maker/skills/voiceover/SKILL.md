---
name: voiceover
description: Buat narasi, sound effect, atau backsound dengan ElevenLabs lewat API key (scripts/tts.ts), master audionya, dan sinkronkan durasi scene Remotion ke audio. Pakai saat user minta voiceover, narasi, TTS, SFX, musik latar, transkrip, atau menyesuaikan animasi dengan suara.
---

# Voiceover (ElevenLabs via API key)

Syarat: `ELEVENLABS_API_KEY` ada di `.env` (diisi user sendiri). Jangan pernah meminta user menempel key ke
chat dan jangan mencetak isinya. Panduan lengkap: `references/vo-guide.md` dan `references/audio-mix.md`
di skill `video-maker`.

## 1. Naskah

`src/projects/<slug>/narration.json`:

```json
[
  {"id": "s01-hook", "text": "Lagi nyari tempat ngopi yang nyaman, tapi tetap hemat?"},
  {"id": "s02-produk", "text": "Empat pilihan kopi, tiga menu sarapan, dan meja luas buat kerja."}
]
```

- `id` hanya huruf, angka, `-`, `_` (jadi nama file). Opsional per baris: `"voice": "<voice_id>"`.
- Angka ditulis seperti diucapkan (vo-guide §5).
- Claude sebagai *enhancer*: **tidak mengubah, menambah, atau menghapus kata** naskah user; hanya menambah
  `[tag]`, `...`, `!`, `?`. Default gaya natural (vo-guide §4a): 1 tag pembuka + maks 1 non-verbal,
  `--stability 0.5 --similarity 0.8`.

## 2. Hemat kredit dulu

```bash
npm run tts -- estimate --input src/projects/<slug>/narration.json   # tanpa API
```

Cek total durasi sesuai target sebelum generate.

## 3. Generate

```bash
npm run tts -- voices                                           # voice di akun
npm run tts -- library --lang id --gender female                # Voice Library bahasa Indonesia
npm run tts -- say --text "..." --out analysis/<slug>/vo_test.mp3 --stability 0.5   # uji satu kalimat
npm run tts -- batch --input src/projects/<slug>/narration.json --out-dir public/audio/<slug> [--voice <id>] [--force]
npm run tts -- sfx --text "soft whoosh transition" --duration 1.2 --out public/audio/sfx/whoosh.mp3
npm run tts -- sfx-kit                                          # kit SFX standar ke public/audio/sfx
npm run tts -- music --preset <id> --seconds <n> --out public/audio/<slug>/music_raw.mp3
```

- `batch` menulis `<id>.mp3`, `<id>.words.json` (timestamp kata, tanpa tag) dan `manifest.json` (durasi).
- File yang sudah ada dilewati kecuali `--force` (hindari kredit terbuang).
- Model default `eleven_v4`. Voice Library bisa dipakai langsung lewat `--voice <id>`.
- Untuk VO pendek, satu take utuh (`say` seluruh naskah) memberi intonasi yang nyambung.

## 4. Finishing

```bash
npm run audio:master -- --in <raw.mp3> --out <mastered.mp3> --preset vo      # music | sfx
npm run vo:metrics -- <take.mp3> [take_lama.mp3]                             # pitch range & LRA
npm run vo:tempo -- --in raw.mp3 --words raw.words.json --out x.mp3 --words-out x.words.json   # ke 135–160 kata/menit
```

Musik: pilih berbasis referensi, 2–3 variasi pendek di-mix dengan VO dulu, user memilih (audio-mix.md).

## 5. Sinkron

- Durasi scene = max(durasi animasi minimum, durasi audio di manifest + 0,3 s) → `timeline.ts`.
- Animasi yang pas dengan kata: ambil `start` dari `<id>.words.json`.
- Remotion: `<Audio src={staticFile('audio/<slug>/<id>.mp3')} />` di dalam `<Sequence>` scene.
- CapCut: tiap file narasi jadi klip di track audio, mulai di detik awal scene-nya.

## 6. Transkrip footage berisi suara

```bash
npm run transcribe -- --out-dir analysis/<slug>/stt [--lang id] <video...>
```

## 7. Cek & catat

- Claude tidak bisa mendengar: verifikasi lewat durasi, `ffprobe`, `vo:metrics`, lalu minta user
  mendengarkan.
- Catat voice (nama + id), model, dan sumber musik di `public/LICENSES.md`.
