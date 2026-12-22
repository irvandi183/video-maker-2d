# Render MP4 di Claude chat

Claude chat punya komputer kecil (Node.js, ffmpeg, browser) yang bisa merender Remotion. Skill ini membawa project
Remotion siap pakai di `assets/project.tar.gz`: theme S1–S7, komponen gerak, template promo, dan contoh Reels utuh.

**Cocok untuk:** video 2D 10–30 detik. Animasi sederhana 1080×1920 berjalan sekitar 12 frame per detik, jadi video
15 detik butuh ±1 menit, ditambah pemasangan. Video lebih panjang, narasi lewat API, transkrip, dan CapCut: Claude Code.

**Syarat:** *Code execution and file creation* menyala, dan jaringan ke npm diizinkan (paket Team/Enterprise: diatur
admin). Bila `npm install` ditolak jaringan, katakan apa adanya dan tawarkan animatic HTML.

`<skill>` di bawah = folder skill ini.

## 1. Siapkan project (sekali per chat)

```bash
bash <skill>/scripts/setup.sh ~/video && cd ~/video
```

Semua perintah berikutnya dijalankan dari `~/video`. Setelah chat lama dibuka lagi, folder ini bisa hilang: jalankan
ulang `setup.sh`, lalu tulis ulang file video dari chat.

## 2. Bahan dari user

File unggahan ada di `/mnt/user-data/uploads/`. **Salin** ke `public/<slug>/`, jangan mengubah aslinya.

- Foto/logo: `<Img src={staticFile('<slug>/logo.png')} />`. Klip video: potong dan kecilkan dulu dengan
  `npm run grade`, lalu `<OffthreadVideo />`.
- VO: tidak bisa dibuat dari sini. Beri user naskahnya (langkah 3 alur utama), user merekam atau membuatnya di web
  ElevenLabs, lalu mengunggah MP3. Belum ada VO = render tanpa suara dulu, dan bilang begitu.
- Musik: hanya file milik user atau yang lisensinya jelas.

```bash
npm run audio:master -- --in /mnt/user-data/uploads/vo.mp3 --out public/<slug>/vo.mp3 --preset vo
npm run audio:master -- --in /mnt/user-data/uploads/musik.mp3 --out public/<slug>/musik.mp3 --preset music
# waktu mulai/selesai tiap kalimat = di antara jeda
ffmpeg -hide_banner -i public/<slug>/vo.mp3 -af silencedetect=noise=-35dB:d=0.25 -f null - 2>&1 | grep silence_
```

Cocokkan jeda dengan kalimat naskah. Jumlah jeda tidak sama dengan jumlah kalimat? Ubah `d` (0,15–0,4).

## 3. Bangun videonya

**S3 vertikal:** salin contoh utuh (hook → poin → penawaran → CTA + caption), lalu ubah `config.ts`.

```bash
SLUG=promo-menu
cp -r src/projects/_example/reels src/projects/$SLUG
sed -i "s#'\.\./\.\./\.\./#'../../#" src/projects/$SLUG/*   # folder tujuannya satu tingkat lebih atas
```

- `COPY`: teks layar. `SCENES`: `start`/`end` tiap adegan dalam detik dan `say` (yang diucapkan = caption).
- Jumlah poin, isi adegan, dan warna diubah di `Reels.tsx`.

Daftarkan di `src/projects/index.tsx`:

```tsx
import type {ReactElement} from 'react';
import {Composition} from 'remotion';
import {DURATION, FPS, SIZE} from './promo-menu/config';
import {ReelsExample} from './promo-menu/Reels';

export function ProjectCompositions(): ReactElement {
  return (
    <Composition id="PromoMenu" component={ReelsExample} durationInFrames={DURATION} fps={FPS} {...SIZE}
      defaultProps={{voFile: 'promo-menu/vo.mp3', musicFile: 'promo-menu/musik.mp3', musicVolume: 0.3}} />
  );
}
```

`voFile`/`musicFile` = `null` bila tidak ada.

**Style lain:** tulis composition sendiri dengan pola yang sama, memakai:

| Butuh | Ada di |
|---|---|
| S1 flat | `components/scenery` (`Paper`, `Ground`, `CloudLayer`), `components/props` (`Phone`, `Plane`), `components/text/Headline`; contoh `compositions/` (`StyleDemo`) |
| S3 kinetic | `components/styles/s3-kinetic` (`Kin`, `Sunburst`, `SceneWhip`, `ExtrudeText`, `Pill`, `Kicker`, `KineticIcon`, `KineticCaptions`) |
| S6 cutout | `components/cutout` (`Cut`, `Sticker`, `PaperBg`, `PaperSwipe`, `CutoutCaptions`), theme `theme/cutout.ts` |
| S7 cinematic | `components/styles/s7-cinematic` (`BlurStack`, `BigWord`, `SectionLabel`, `LightField`, `Motes`); contoh `CinematicDemo` |
| S2, S4, S5 | hanya warna dan font: `theme/s2-blueprint.ts`, `s4-doodle.ts`, `s5-iso.ts`; gambarnya dibuat sebagai SVG di kode |
| Referensi user (REF) | salin `projects/_example/reference/theme.ts` ke `theme/<slug>.ts`, isi warna dan font dari referensi |
| Gerak umum | `components/motion` (`PopIn`, `TypeOn`, `DrawPath`, `FollowPath`, `Camera`), `lib/easing.ts`, `lib/timing.ts` |
| Promo siap isi, recap foto | `templates/promo`, `templates/recap` |

Aturan kode: gerak hanya dari `useCurrentFrame()` (bukan CSS transition/animation atau `Math.random()`), warna dari
`src/theme/`, teks di area aman ([safe-zone.md](safe-zone.md)), frame pertama sudah berisi (jadi sampul).

**Font:** Google Fonts tidak bisa diunduh dari sini, jadi skrip render memakai font yang sama dari npm. Font baru:
`npm install @fontsource/<nama-font>`, lalu tulis seperti biasa
`import {loadFont} from '@remotion/google-fonts/<NamaFont>'`. Yang tersedia hanya huruf latin.

## 4. Lihat dulu, baru render

```bash
node chat/stills.mjs --comp PromoMenu --frames 0,1.5s,5s,8s,10s,13s      # out/stills/PromoMenu_sheet.png
```

**Buka gambarnya.** Cek: teks terbaca dan tidak terpotong, tidak bertumpuk dengan caption, ejaan, harga, warna. Ambil
satu waktu di setiap adegan, setelah semua elemennya masuk. Perbaiki dulu, baru render penuh:

```bash
node chat/render.mjs --comp PromoMenu --out out/promo-menu.mp4
npm run finish:mix -- --in out/promo-menu.mp4 --out /mnt/user-data/outputs/promo-menu_v01.mp4   # tanpa suara: langsung --out ke sini
npm run safezone -- --in /mnt/user-data/outputs/promo-menu_v01.mp4 --out out/safezone.png --at 1.5,8,13
```

- Render berjalan per potongan 5 detik. **Perintah terputus karena batas waktu? Jalankan perintah yang sama lagi**:
  potongan yang sudah jadi tidak diulang. Terlalu lama sekali jalan: `--part 60`.
- Hasil di atas 29 MB otomatis dikecilkan, karena batas unduh Claude chat 30 MB per file.
- Revisi = nama file baru (`_v02`), yang lama tidak ditimpa.

## 5. Serahkan

Buka lembar safe zone sekali lagi, lalu beri user file MP4 dan sebutkan: durasi, apa yang sudah dilihat, dan bahwa suara
belum didengar (Claude tidak bisa mendengar). Sebutkan juga placeholder yang masih tersisa.

**Lisensi Remotion:** gratis untuk perorangan, organisasi nirlaba, dan perusahaan sampai 3 karyawan. Perusahaan lebih
besar perlu lisensi: [remotion.dev/license](https://www.remotion.dev/license). Sampaikan sekali bila videonya untuk
perusahaan.

## Masalah umum

| Pesan | Tindakan |
|---|---|
| `Font "X" is not installed` | `npm install @fontsource/x` |
| `No browser in /opt/pw-browsers` lalu gagal mengunduh | cari dengan `find / -name "*headless*shell*" -type f 2>/dev/null`, lalu `VIDEO_BROWSER=<path> node chat/render.mjs ...` |
| Browser mati di tengah jalan | `--concurrency 1`, lalu jalankan lagi |
| Tulisan jadi kotak | hurufnya di luar latin; ganti teks atau font |
