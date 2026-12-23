# Katalog style visual (S1–S8)

Kode style dipakai di brief: "pakai **S3**" atau "style 3" = Kinetic type. Gabungan boleh, sebut
eksplisit, misalnya "S5 + teks S3". S1–S8 adalah titik awal siap pakai, **bukan batas**: user yang punya
referensi sendiri memakai **REF**.

**Aturan:** saat ideasi/brief, usulkan style beserta alasannya lalu **tanya dulu** kode style mana yang
dipakai sebelum membangun, dan selalu sebut pilihan "pakai referensi sendiri". Jangan memilih diam-diam. Bila
user sudah menyebut kodenya atau mengirim referensi, langsung pakai itu.

## Ringkasan

| Kode | Nama | Rasa | Cocok untuk | Rasio umum |
|---|---|---|---|---|
| **S1** | Flat vector | Ramah, rapi, gaya agency | Explainer langkah demi langkah, edukasi umum | 9:16, 16:9 |
| **S2** | Blueprint | Teknis, meyakinkan | Spesifikasi, konstruksi, material, kualitas | 9:16, 16:9 |
| **S3** | Kinetic type | Promo, cepat, ramai | Hook, promo/harga, CTA, reel pendek, teks di atas footage | 9:16 |
| **S4** | Doodle | Santai, mengajari | Tips & "cara ...", edukasi ringan, tanya-jawab | 9:16 |
| **S5** | Isometrik | Premium, rapi, seperti ilustrasi aplikasi | Overview lokasi, alur proses, sistem, fitur produk | 9:16, 16:9 |
| **S6** | Cutout retro | Kertas potong, playful, "patah-patah" | Explainer jenaka, hybrid dengan foto asli | 9:16 |
| **S7** | Dark cinematic trailer | Premium, tenang, sinematik | Trailer produk/aplikasi, launching, brand profile | 16:9 |
| **S8** | Miniatur 3D | Seperti maket hidup, bersih, jelas | Isi bangunan/ruang/toko/stan, denah, "apa saja yang didapat" | 9:16 |
| **REF** | Referensi user | Mengikuti video, poster, moodboard, atau brand milik user | User sudah punya gaya sendiri | Bebas |

## Detail per style

### S1: Flat vector
- **Visual:** bentuk geometris lembut tanpa outline, dipisah tone warna. Langit biru, tanah pasir, objek
  teal, teks navy, satu aksen oranye untuk angka/fokus.
- **Font:** display font (Figtree di template), maks 3 ukuran + hero.
- **Gerak:** satu dunia kontinu di bawah kamera ber-easing (turun, zoom, pan), objek jatuh dengan gravitasi +
  squash, teks naik dari mask dengan spring. Caption pill putih, kata aktif disorot.
- **Musik:** bouncy pop ringan.
- **Kode template:** `Camera`, `PopIn`, `DrawPath`, scenery (`Paper`, `Ground`, `CloudLayer`), theme
  `flat-travel` (gaya flat + line-art). Contoh: composition `StyleDemo`.

### S2: Blueprint
- **Visual:** kertas biru blueprint + grid, noise, vignette, bingkai lembar gambar. Garis putih/cyan muda,
  arsiran, garis ukur, callout dengan leader line, title block, stempel. Aksen oranye safety hanya untuk
  kata kunci/stempel.
- **Font:** display font Black/ExtraBold (judul) + IBM Plex Mono (label & caption).
- **Gerak:** semua tergambar (draw-on, `DrawPath`) dengan kursor plotter; satu kamera menyelam ke penampang
  lalu pan. Caption di strip mono dengan tepi penggaris.
- **Musik:** bed korporat/teknis yang tenang.
- **Kode template:** theme awal `src/theme/s2-blueprint.ts` (warna, IBM Plex Mono, ukuran, stroke); scene dibangun
  dari `DrawPath`, `Camera`, `lib/path.ts`. Belum ada composition contoh.

### S3: Kinetic type
- **Visual:** tipografi jadi pahlawan. Blok warna per scene (sunburst kuning, hijau, ink gelap), stiker
  miring, hang-tag berayun, angka besar dengan extrude. Kuning hanya untuk info kunci.
- **Font:** display font Black dengan outline stiker putih; kicker Light Italic + Bold.
- **Gerak:** kata menghantam di beat (overshoot + squash), whip antar scene dengan speed lines, sapuan
  warna. Caption 3 kata, kata aktif di chip miring.
- **Musik:** bouncy pop / house ringan 110–124 BPM.
- **Kode template:** `src/components/styles/s3-kinetic/` (`Kin`, `Sunburst`, `SceneWhip`, `SpeedLines`,
  `ExtrudeText`, `Pill`, `Kicker`, `KineticCaptions`), theme `s3-kinetic`, plus template promo
  (`src/templates/promo/`). Contoh: composition `KineticDemo`.

### S4: Doodle
- **Visual:** papan putih hangat bergrain, coretan spidol hitam, biru untuk air, hijau untuk centang, stabilo
  kuning untuk kata kunci, panah & lingkaran tangan.
- **Font:** Permanent Marker (judul) + Caveat Bold (catatan, caption). Keduanya Google Fonts.
- **Gerak:** garis tergambar dengan boil ringan (garis sedikit goyang tiap 2–3 frame, seeded), papan pan
  antar scene, transisi dihapus penghapus. Caption ditulis kata per kata.
- **Musik:** retro funky ringan.
- **Kode template:** theme awal `src/theme/s4-doodle.ts` (Permanent Marker + Caveat, warna, boil); scene dibangun
  dari `DrawPath` + `lib/cutout.ts` (`boil`). Belum ada composition contoh.

### S5: Isometrik
- **Visual:** ilustrasi isometrik 2:1, tiap benda 3 sisi shading dari kiri atas, langit pastel, kartu info
  putih melayang, aksen oranye untuk titik, angka, dan pertanyaan.
- **Font:** display font, maks 3 ukuran + aksen.
- **Gerak:** satu dunia di bawah `Camera` dengan zoom ber-easing, balok menumpuk dengan spring, tanah
  terbelah, kartu tumbuh baris demi baris. Caption pill, kata aktif oranye.
- **Musik:** bed korporat tenang.
- **Kode template:** theme awal `src/theme/s5-iso.ts` (warna pastel 3 sisi lewat `shades()`, kartu, bayangan);
  tulis helper proyeksi `iso(x, y, z)` di `src/lib/` (dengan test). Belum ada composition contoh.

### S6: Cutout retro
- **Visual:** kertas potong dengan bayangan keras, grain kertas, palet retro (mustard, pink, teal, oranye),
  stiker display font, sobekan kertas menyapu saat ganti scene, slot foto asli dengan selotip (hybrid).
- **Font:** display font.
- **Gerak:** pose ditahan 3 frame ("on threes", 10 pose/detik) + boil acak-tetap, sengaja patah-patah.
- **Musik:** retro funky.
- **Kode template:** `src/components/cutout/`, theme `cutout`, helper `src/lib/cutout.ts` (`stepFrame`,
  `boil`).

### S7: Dark cinematic trailer
- **Visual:** panggung hampir hitam, pita cahaya emas lembut yang bergerak, satu warna aksen, UI tiruan
  melayang miring 3D dengan bayangan dalam, vignette. Latar harus hidup: kilau berjalan, kamera latar
  berayun pelan, debu cahaya melayang.
- **Font:** DM Sans (judul/UI) + DM Mono (ID, angka, label kecil). Default **bold kontras** (kata biasa 400,
  kata kunci 800 putih/emas).
- **Gerak:** kata masuk satu per satu dari blur ke tajam tepat saat diucapkan VO; kata besar dari blur kuat
  + zoom; kursor bergerak dan klik dengan cincin; kamera menyusuri dashboard 3D. Ganti babak = redup ke
  gelap, bukan potong keras.
- **Musik:** ambient sinematik / tech-launch elektronik pelan, turun di bawah VO, naik di jeda dan logo.
  Hindari "lagu motivasi" piano + strings untuk trailer brand.
- **Kode template:** `src/components/styles/s7-cinematic/` (`BlurLine`, `BlurStack`, `BigWord`,
  `SectionLabel`, `LightField`, `Motes`, `Cursor`), theme `s7-cinematic`. Contoh: composition `CinematicDemo`.

### S8: Miniatur 3D
- **Visual:** satu model 3D bersih di latar polos, bayangan lembut, warna bahan asli. Kartu putih dengan garis tipis yang
  mengikuti benda, disc nomor warna aksen.
- **Font:** display font Black (judul) + Bold (keterangan).
- **Gerak:** tanpa cut. Kamera mengitari pelan dan berpindah ber-easing, atap dan dinding depan terangkat, benda jatuh dan
  mendarat tepat di kata VO, lalu malam turun dan lampu menyala.
- **Musik:** ringan dan hangat, 90–110 BPM; bunyi jatuh di tiap pendaratan.
- **Butuh:** Blender 4.2+ di komputer (skill `explainer-3d`).
- **Kode template:** `blender/` (model, kamera, cahaya), `src/components/styles/s8-miniature/`, theme `s8-miniature`.
  Contoh: scene `coffee_shop`, composition `Explainer3dExample`.

### REF: referensi user
- **Sumber:** video, gambar, poster, moodboard, atau panduan brand dari user.
- **Cara:** skill `reference-analysis` (tanya apa yang diambil → analisis → theme khusus → 2–3 still untuk disetujui).
- **Campur:** "REF warna + gerak S3", "gerak video A, tampilan poster B".
- **Kode template:** `src/projects/_example/reference/theme.ts` disalin ke `src/theme/<slug>.ts`.
- **Batas:** yang ditiru gayanya; logo, karakter, foto, dan musik pihak lain diganti.

## Memakai style di proyek baru

1. Brief menyebut kode style. Bila belum, tanya dulu.
2. Style tanpa composition contoh (S2, S4, S5): mulai dari theme awalnya + primitive yang ada; primitive yang dipakai
   ≥ 2 proyek dipindah ke `src/components/styles/s<N>-<nama>/`.
3. Semua style termasuk REF tetap memakai safe zone ([safe-zone.md](safe-zone.md)) dan cek `npm run safezone`
   sebelum dikirim. Narasi + backsound + SFX ([audio-mix.md](audio-mix.md)) dan caption kata per kata adalah
   default; user boleh meminta tanpa.
4. REF yang mau dipakai lagi diberi kode berikutnya (S9, S10, ...) dan dicatat di `docs/STYLES.md` proyek.
