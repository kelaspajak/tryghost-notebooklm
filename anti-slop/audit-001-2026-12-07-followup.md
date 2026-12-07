# Audit 001 follow-up — perbaikan aksesibilitas

- **Tanggal:** 2026-12-07
- **Branch:** `fix/a11y-audit-001`
- **Dasar:** `anti-slop/audit-001-2026-12-07.md` (semua nomor disetujui)
- **Verifikasi:** `gscan .` PASS (Ghost 6.x), CSS + JS di-build ulang, rasio kontras dihitung ulang. Belum dijalankan di instance Ghost/browser.

## Status per temuan

| # | Status | Perubahan | Bukti |
|---|---|---|---|
| 1 | FIXED | `--muted-foreground` light `#6b7280` → `#5b6270` (`screen.css`) | 5.57:1 di `#f3f4f6`, 4.95:1 di `#e5e7eb`, 6.13:1 di putih |
| 2 | FIXED | Judul + meta hero topik dibungkus panel solid `bg-background` (`tag.hbs`) | Kontras tidak lagi bergantung pada isi gambar |
| 3 | FIXED | `button, select` min 44×44 di base CSS; CTA link `h-11`/`min-h-11`; ikon sosial 44×44 | `min-width:2.75rem;min-height:2.75rem` ada di CSS build |
| 4 | FIXED | `<main>` pembungkus di `default.hbs` jadi `<div id="site-main" tabindex="-1">`; tiap template punya satu `<main>` | `grep` menunjukkan satu `<main>` per dokumen |
| 5 | FIXED | Media query `prefers-reduced-motion` + helper `scrollToY()` di `theme.js` | Guard `reduceMotion.matches` + blok CSS `reduce` |
| 6 | FIXED | Filter jadi `role="group"`, tombol punya `aria-pressed` (statis + JS) | `index.hbs` + `theme.js` |
| 7 | FIXED | Menu kartu: `aria-expanded`/`aria-controls`, fokus pindah, `Escape`, balik fokus | `theme.js` `closeTagMenus()` |
| 8 | PARTIAL | Logo 24×24, avatar 64×64, `fetchpriority` + `loading` hero `page`/`tag` sudah ditambah | lihat catatan di bawah |
| 9 | FIXED | `select` diberi `<label for>` terlihat + `cursor-pointer` (`tag.hbs`) | label + `id="mobilePostSelect"` |
| 10 | REVIEWED | Border tetap `#e4e4e7`/`#2c2c30` | lihat catatan |
| 11 | VERIFIED | Tombol Search tidak dihapus | Search native tersedia di semua situs Ghost (v5+), bukan kontrol mati |
| 12 | FIXED | Tabel konten `display:block; overflow-x:auto` | `screen.css` |
| 13 | FIXED | Aturan `.icon` 1.25rem + `aria-hidden`/`focusable="false"` di partial ikon sosial | `screen.css` + 11 partial |
| 14 | FIXED | `alt=""` untuk logo (teks situs di sebelahnya) dan hero topik (h1 di sebelahnya) | `default.hbs`, `tag.hbs` |
| 15 | FIXED | `error.hbs` memakai `<main>` | `error.hbs` |
| 16 | FIXED | Skip link "Skip to main content" di awal `<body>` | `default.hbs` |

## Catatan penyimpangan

### #8 — dimensi gambar dinamis
Ghost hanya mengekspos URL `feature_image`, bukan lebar/tinggi intrinsik, di konteks theme. Jadi `width`/`height` tidak bisa diisi tanpa mengarang rasio. Yang dikerjakan: dimensi untuk gambar berukuran tetap (logo, avatar), `fetchpriority="high"` dan `loading="eager"` untuk hero `page`/`tag`, dan hero `tag` memakai posisi absolut sehingga tidak menyumbang CLS. Sisa risiko: feature image `post`/`page` masih bisa menggeser layout saat dimuat. Solusi jangka panjang: unggah gambar dengan rasio konsisten atau tambahkan `aspect-ratio` per desain.

### #10 — kontras border
Border 1px tetap tipis. WCAG 1.4.11 hanya mewajibkan kontras 3:1 untuk informasi yang **diperlukan** mengenali kontrol; ikon di dalam tombol sudah 4.63:1, dan focus ring tidak bergantung pada border. Menggelapkan semua border ke 3:1 akan mengubah bahasa visual theme secara besar, jadi sengaja tidak diubah.

### Terjemahan
Key baru `"Skip to main content"` belum diterjemahkan; `{{t}}` akan menampilkan teks Inggris bila locale tidak punya key itu. Label select memakai key lama `"Choose a post in this topic"` yang sudah ada di `locales/id.json`.

## Sisa verifikasi (butuh runtime)

- Jalankan theme di Ghost, tab-through: skip link, drawer, menu kartu, filter, select.
- Uji 200% zoom di viewport sempit.
- Uji mode terang dan gelap di halaman index, post, tag, page, author, 404.
- Cek CLS feature image `post`/`page` (lihat #8).
