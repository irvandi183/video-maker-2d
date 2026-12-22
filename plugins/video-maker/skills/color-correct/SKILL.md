---
name: color-correct
description: Koreksi warna footage user (eksposur, white balance, kontras, saturasi, angkat bayangan wajah, denoise malam) jadi salinan kerja 1080×1920/30 fps plus preview sebelum|sesudah. Pakai hanya saat user meminta grading/koreksi warna, atau footage jelas gelap/kusam dan user setuju dikoreksi.
---

# Color correct

File asli **tidak pernah diubah**. Hasil = salinan kerja di `public/footage/<slug>/`.

**Default: pertahankan warna kamera.** Grade "halus" yang dinilai bagus dari angka RGB bisa membuat video
terlihat jelek di mata user. Selalu tunjukkan still sebelum|sesudah dengan 2–3 opsi dulu, render hanya
setelah user memilih.

## 1. Preview opsi

```bash
npm run grade -- --in "<video asli>" --out public/footage/<slug>/<nama>.mp4 --look natural --from 11.5 --to 22.5 --preview analysis/<slug>/grade_natural.png
```

| Look | Untuk | Isi |
|---|---|---|
| `natural` | Siang, indoor terang | Eksposur ke target, netralkan cast, saturasi +8%, angkat bayangan tipis |
| `warm` | Lifestyle, indoor hangat, golden hour | Seperti natural + hangat sedikit |
| `night` | Malam, lampu campur | Denoise, angkat bayangan wajah, hangat tipis |

- Skrip mengukur 1 frame/detik lalu membangun rantai ffmpeg (`src/lib/color-grade.ts`). Kontras tidak
  pernah diturunkan.
- Sekalian scale/crop ke 1080×1920 dan 30 fps. Audio asli ikut tanpa diubah levelnya.
- Potong per segmen yang dipakai (`--from/--to`), jangan grade seluruh video panjang.

## 2. Cek

1. Lihat preview PNG (kiri asli, kanan hasil): kulit wajar, lampu tidak pecah, bayangan wajah terbaca, tidak
   ada cast hijau/magenta.
2. Kirim preview ke user, tunggu pilihan. Terlalu kuat/lemah: ganti `--look` atau ubah `LOOKS` di
   `src/lib/color-grade.ts`.
3. Klip dari kamera berbeda: grade masing-masing lalu bandingkan berdampingan.

## 3. Batas

- Bukan pengganti grading manual untuk iklan premium; tujuannya nyaman ditonton dan konsisten.
- Filter/adjust tambahan masih bisa ditumpuk di CapCut.
- Fitur seperti eye contact atau hapus objek tidak ada di sini; arahkan ke fitur editor (mis. CapCut).
