# Aturan desain: headline, lower third, layout

> Versi lite: perintah `npm run ...` dan path `src/...` di file ini hanya berlaku di Claude Code dengan plugin video-maker.

Berlaku untuk semua grafis promo/explainer (template Remotion & overlay editor). Tunjukkan opsi desain
(2–3 still) ke user sebelum membangun penuh: judul generik "tidak didesain" mudah ditolak.

## 1. Font

| Peran | Font | Catatan |
|---|---|---|
| Utama | Display font (default Figtree, Google OFL) | Ganti dengan font berlisensi milik user lewat `src/theme/display-font.ts`. Font komersial tidak pernah di-commit |
| Penekanan (opsional) | Serif italic (Instrument Serif / Playfair Display Italic) | Untuk satu kata emosi |
| Script (opsional) | Script OFL dari Google Fonts | Hanya 1 kata, tidak untuk kalimat |

Maksimal 2 keluarga font per video.

## 2. Hierarki headline (wajib)

1. **Satu bintang.** Hanya satu elemen terbesar per layar (1–2 kata atau satu angka).
2. **Rasio ukuran** (px pada 1080×1920):

   | Level | Contoh | Ukuran | Berat |
   |---|---|---|---|
   | L1 kicker | "Menu Spesial" | 48–60 | Light Italic + Bold untuk nama |
   | L2 headline | "Rasa Baru" | 180–220 (angka hero sampai 660) | Black |
   | L3 sub | "Sudah ada" | 0,4–0,5× headline | ExtraBold |
   | Aksen | tag/badge/angka | bentuk & warna beda | Black |
   | Detail | syarat, alamat | 32–40 | Medium |

3. **Maks 3 ukuran teks + 1 aksen** per layar.
4. **Kontras dua sumbu**: ukuran + berat, atau ukuran + warna. Ukuran saja terlalu lemah di HP.
5. **Warna punya tugas**: brand → headline; aksen (kuning/oranye) → penawaran & angka saja; netral → detail.
6. **Leading & tracking**: headline Black leading 0,9–0,95, tracking −1 s/d −2%; kicker caps +5–10%.
7. **Keterbacaan di atas footage**: outline putih tebal (±6–8% tinggi huruf) + drop shadow lembut, atau
   panel/scrim. Tidak ada teks tipis langsung di atas footage ramai. Kontras caption ≥ 4,5:1.
8. **Safe zone 9:16**: lihat [safe-zone.md](safe-zone.md).

## 3. Gerak masuk/keluar

- Urutan masuk = urutan baca: kicker → headline → sub → aksen, jeda 4–8 frame.
- Headline: pop dengan overshoot (spring ±6 frame) atau naik dari mask. Aksen: gerak fisik (tag berayun,
  pin jatuh-mantul, chip pop).
- Keluar lebih cepat dari masuk (6–10 frame), serempak atau terbalik.
- Setiap elemen yang masuk dapat SFX (pop/whoosh), 2–4 frame sebelum geraknya.
- Transisi antar scene 3–4 frame dengan motion blur (whip/zoom).

## 4. Retensi

| Teknik | Aturan |
|---|---|
| Hook | 1,5–3 detik pertama: shot terkuat + klaim tebal (angka, pertanyaan, atau kata raksasa). Suara/SFX di 0,5 s pertama |
| Ritme | Ganti visual tiap 1,5–3 detik (cut, panel berganti, teks baru) |
| Struktur 15–45 s | Hook → bukti (3–5 poin) → penawaran → satu CTA |
| Multi-panel | 3 panel atas-tengah-bawah untuk banyak hal dalam waktu singkat |
| Perbandingan | Dua panel A vs B |
| Caption | Selalu ada (banyak orang menonton tanpa suara), ≤ 7 kata per elemen |
| CTA kata kunci | "Komen “INFO” untuk detailnya" + coretan tangan di bawah kata kunci |
| Jujur | Jangan tampilkan fitur/angka yang tidak benar; tandai klaim yang belum diverifikasi |

## 5. Layout 3 panel (1080×1920)

| Zona | y (px) | Isi |
|---|---|---|
| Header | 0–170 | Judul kecil / brand (di luar safe zone: dekoratif saja) |
| Panel 1 | 170–690 | 1040×520 (2:1), margin 20, radius 40 |
| Panel 2 | 706–1226 | idem, jarak 16 |
| Panel 3 | 1242–1762 | idem |
| Footer | 1762–1920 | Dekoratif; CTA tetap di area aman |

Panel 2:1 paling cocok untuk footage landscape; footage portrait akan terpotong banyak.

## 6. Footage portrait di video 16:9 (recap, company profile)

Jangan taruh semua klip portrait di tengah dengan sisi hitam. Variasikan per scene
(`src/lib/panels.ts`, `panelRects(layout)`):

| Layout | Isi | Cocok untuk |
|---|---|---|
| `center` | Satu gambar utuh di tengah, sisi kosong diisi latar bergerak (debu, cahaya) | Foto/klip tunggal yang tidak boleh terpotong |
| `fill` | Satu gambar di-scale (bukan di-stretch) sampai penuh 16:9 | Sumber landscape ≥ 1080p; foto kecil jadi lembut |
| `split2` | 2 panel 960×1080 | Dua momen sejajar (A dan B) |
| `split3` | 3 panel 640×1080 | Tiga klip portrait yang berhubungan |
| `bento` | 1 panel tinggi kiri + 2 panel lebar kanan | Campur portrait + landscape |

- **Panel menempel tanpa celah hitam** (default `margin 0, gap 0`); celah hitam terlihat belum jadi.
- Semua panel tampil sepanjang scene; masuk bersamaan dengan zoom halus 1,08 → 1, stagger 4 frame.
- Bila klip dalam satu scene tidak berhubungan, cukup satu gambar.
- Pilih isi panel sesuai kalimat VO yang sedang diucapkan.
- Footage harus bisa diganti di CapCut: di draft, tiap panel jadi klip sendiri di track-nya (posisi + skala).

## 7. Caption di atas foto terang

- Bayangan rapat + glow gelap (`0 1px 3px` dan `0 0 8px` hitam 70%, plus `0 2px 22px` 45%), tanpa kotak.
- `textWrap: 'balance'` agar dua baris seimbang; nama brand diberi no-break space supaya tidak terpotong.
- Teks caption bisa dimatikan lewat prop (mis. `captions: false`) untuk versi tanpa teks.
