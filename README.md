# Video Maker Kit

Bikin video **motion graphics 2D** untuk konten marketing (Reels/TikTok 9:16, YouTube 16:9) bersama Claude:
pilih style S1–S8 **atau pakai referensi sendiri**, naskah voice over, storyboard yang patuh safe zone, animasi Remotion, narasi ElevenLabs,
QC otomatis, sampai draft CapCut.

Ada dua versi:

| Versi | Untuk | Hasil |
|---|---|---|
| **Plugin Claude Code** `video-maker` | Claude Code (Pro, Max, Team, atau API) | Video MP4 jadi: render Remotion, narasi, QC, draft CapCut |
| **Plugin lite** `video-maker-lite` | Claude chat (claude.ai) | Brief, style, naskah VO, storyboard, preview animatic HTML, dan **MP4 pendek (±10–30 detik)** |

Tanpa AI video generation: visual hanya dari animasi kode (2D, dan 3D lewat Blender) + footage/foto milik sendiri.

## 1. Plugin Claude Code

Di Claude Code:

```text
/plugin marketplace add irvandi183/video-maker-2d
/plugin install video-maker@video-maker-kit
/video-maker:setup
```

`setup` mengecek Node.js dan ffmpeg, menyalin template project Remotion ke folder kerja, `npm install`,
membuat `.env`, lalu merender dua still demo. Setelah itu:

```text
/video-maker:video-baru promo menu baru kedai kopi, Reels 30 detik
```

Punya referensi atau dokumentasi acara sendiri:

```text
/video-maker:reference-analysis tiru gaya D:/referensi/contoh.mp4, warnanya pakai brand saya
/video-maker:recap-footage D:/foto-gathering jadi Reels 40 detik
```

Video miniatur 3D (style S8): atap terbuka, isinya masuk satu per satu mengikuti narasi, label menempel ke benda.

```text
/video-maker:explainer-3d kedai kopi 5 x 4 meter, tunjukkan isinya satu per satu
```

S1–S8 hanya titik awal. Yang ditiru dari referensi adalah gayanya; logo, karakter, foto, dan musik pihak lain
diganti milik sendiri.

### Butuh

- **Node.js ≥ 23.6** dan **ffmpeg** (setup menjelaskan cara pasangnya; tidak memasang sendiri).
- Render pertama mengunduh Chrome Headless Shell (±100 MB, sekali).
- **ElevenLabs API key milik sendiri** untuk narasi/SFX/musik/transkrip (isi sendiri di `.env`). Tanpa key,
  semua animasi tetap jalan.
- Opsional: **Blender 4.2+** (gratis) untuk video miniatur 3D.
- Opsional: CapCut desktop + CapCut MCP untuk draft otomatis (lihat skill `capcut-edit`).

### Isi plugin

| Skill | Fungsi |
|---|---|
| `video-maker` | Aturan inti, katalog style S1–S8, safe zone, desain, audio, QC (dimuat otomatis) |
| `setup` | Siapkan project dari template |
| `video-baru` | Brief → style → naskah → storyboard → rencana build |
| `reference-analysis` | Pakai referensi sendiri (video, poster, moodboard, brand) sebagai gaya video |
| `recap-footage` | Folder foto + klip acara jadi satu video recap multi-panel |
| `motion-build` | Bangun/ubah animasi Remotion |
| `explainer-3d` | Video miniatur 3D dengan Blender: bangunan, ruang, toko, stan |
| `voiceover` | Narasi, SFX, musik ElevenLabs + sinkron |
| `render-export` | Render MP4, overlay alpha, still |
| `color-correct` | Koreksi warna footage (bila diminta) |
| `capcut-edit` | Susun footage + overlay + audio di CapCut |

Template project berisi theme untuk kedelapan style, composition contoh S1/S3/S7, contoh Reels S3 utuh (`ReelsExample`), contoh 3D (scene Blender `coffee_shop` + `Explainer3dExample`), 11 template promo (stiker,
label harga, pin lokasi, dll.) dan overlay sederhana (title, lower third, caption), layout recap foto + klip untuk 16:9 dan 9:16, theme awal untuk referensi sendiri, skrip QC/safe zone/audio master, dan test.

## 2. Plugin lite untuk Claude chat

Sekali saja, di claude.ai atau aplikasi Claude:

1. Nyalakan **Settings → Capabilities → Code execution and file creation** (di tampilan baru:
   *Create and edit files*).
2. Buka **Plugins** di sidebar (claude.ai/customize/plugins) → **Add → Add marketplace**, isi `irvandi183/video-maker-2d`.
3. Pilih **video-maker-lite** → **Add**.
4. Mulai chat: "Bikin Reels 15 detik untuk promo menu baru kedai kopi, jadikan MP4".

MP4 dirender dengan Remotion di sandbox Claude chat: project dan font dipasang dari npm, jadi jaringan ke npm harus
diizinkan (paket Team/Enterprise diatur admin). Batasnya: video pendek, hasil maksimal 30 MB, VO dan musik berupa file yang
diunggah sendiri. Versi lite tidak bisa memanggil ElevenLabs, membuka CapCut, atau membuat 3D dengan Blender; untuk itu rencana produksinya
ditempel ke Claude Code.

**Tanpa GitHub:** unduh [`dist/video-maker-lite.zip`](dist/video-maker-lite.zip), lalu **Plugins → Add → Upload
plugin**. Bila sidebar masih menampilkan **Customize**: Skills → **+** → Create skill → Upload a skill.

Plugin penuh `video-maker` ada di marketplace yang sama, tapi skill-nya ditulis untuk project di komputer (Node.js,
ffmpeg, Remotion). Untuk chat, pilih versi lite.

### Tanpa menu Plugins: cukup tempel prompt

Nyalakan code execution seperti langkah 1 di atas, tempel prompt ini di chat baru, lalu ganti bagian bawahnya:

```text
Pakai skill video-maker-lite dari GitHub untuk membuat video MP4.

1. Di sandbox kamu (code execution), jalankan:
   git clone --depth 1 https://github.com/irvandi183/video-maker-2d.git ~/video-maker-2d
   Pakai git clone. Jangan unduh ZIP atau file raw, host itu biasanya diblokir.
2. Baca sampai habis:
   ~/video-maker-2d/plugins/video-maker-lite/skills/video-maker-lite/SKILL.md
   Ikuti alurnya, termasuk file di folder references/ dan scripts/ saat dibutuhkan.
3. Jangan menulis project Remotion dari nol. Pakai project yang dibawa skill itu.
4. Kalau git clone atau npm install gagal, tunjukkan pesan errornya ke saya. Jangan diam-diam pakai cara lain.

Video yang saya mau:
- Topik: promo menu baru kedai kopi
- Format: Reels 9:16, 15 detik
- Style: tanyakan ke saya dulu
- Hasil akhir: file MP4
```

Ini bukan instalasi permanen: skill hanya dipakai di chat itu. Supaya tidak menempel terus, buat **Project** di Claude dan
taruh baris pertama serta poin 1–4 di instruksi Project; di setiap chat cukup tulis video yang dimau.

## Font & aset

- Semua font di template adalah Google Fonts (OFL). Font berlisensi milik sendiri bisa dipasang di
  `src/theme/display-font.ts` dan disimpan di `public/fonts/` (di-ignore git). Versi chat memakai font yang sama dari
  paket npm `@fontsource`.
- Tidak ada footage, foto, logo, musik, atau suara pihak lain di repo ini.

## Mengubah repo ini

Versi chat memakai sebagian `plugins/video-maker/template`. Setelah mengubah template atau skill lite, jalankan
`python tools/build_lite.py` supaya `project.tar.gz` dan `dist/video-maker-lite.zip` ikut baru (`--check` untuk
memeriksa).

## Lisensi

MIT. Lihat [LICENSE](LICENSE). Remotion punya lisensi sendiri (gratis untuk perorangan dan tim kecil, perusahaan lebih besar
perlu lisensi): cek [remotion.dev/license](https://www.remotion.dev/license) sebelum dipakai di perusahaan.
