# Catatan perubahan

## 1.6.0 — Imsakiyah, pengingat kalender, kiblat, target khatam, onboarding
- **Jadwal imsakiyah** di halaman Kalender: tabel imsak–isya untuk bulan yang tampil atau 30 hari Ramadhan, hari ini dan hari Ramadhan ditandai. Tombol **Cetak / simpan PDF** (gaya cetak khusus, muat satu halaman).
- **Pengingat kalender (.ics)**: unduh jadwal shalat dan imsak (plus alarm sahur 30 menit sebelum imsak, label "berbuka" untuk Maghrib di bulan Ramadhan). Alarm dibunyikan aplikasi Kalender, jadi tetap berbunyi walau RamadhanPro tertutup.
- **Arah kiblat**: derajat dan arah mata angin dari lokasi tersimpan, plus kompas opsional lewat sensor perangkat (izin diminta saat diaktifkan, otomatis mati saat pindah halaman).
- **Target khatam** di Mutabaah: halaman dibaca selama 30 hari Ramadhan, sisa halaman, halaman per hari yang dibutuhkan, dan perkiraan dengan ritme sekarang (1 juz = 20 halaman).
- **Onboarding 3 langkah** untuk pengguna baru: nama → kota dan awal Ramadhan (terisi dari perkiraan Hijriah) → izin notifikasi. Hanya nama yang wajib; "Lanjut tanpa mengisi nama" tetap ada.
- Modul baru: `imsakiyah.js`, `tilawah.js`, `compass.js` (logika murni, dites), `views/jadwal.js`. Pencarian memuat 4 entri baru.
- Tes: 111 (dari 96), termasuk `imsakiyah.test.mjs` dan `tilawah.test.mjs`.
- Pengguna lama tidak melihat onboarding. Halaman lain tidak berubah (HTML 130 kombinasi fase × tema × mode × halaman dibandingkan; hanya panel baru yang berbeda).
- Catatan: pengingat bawaan aplikasi tetap hanya aktif saat aplikasi terbuka; gunakan berkas .ics untuk alarm yang andal.

## 1.5.6 — Kode dipecah menjadi modul (tanpa perubahan tampilan)
- `src/app.js` turun dari ±93 KB menjadi ±30 KB; kini hanya berisi penghubung: pendengar kejadian (router event), render, pengingat, pemasangan PWA, pencarian, dan layar masuk.
- Modul baru: `store.js` (state bersama: `db`, `ui`, `defaults`, `mergeSnapshot`), `domain.js` (perhitungan fase, skor, jadwal), `components.js` (header, navigasi, kartu, footer), `icons.js`, `constants.js`, `util/date.js`, `util/html.js`, dan satu berkas per halaman di `src/views/` (`home`, `daily`, `calendar`, `plan`, `report`, `settings`).
- `db` kini satu objek tetap; isinya diganti lewat `replaceDb()` (dipakai saat reset dan pulihkan cadangan). State tampilan (`view`, `selectedDate`, `calMonth`, `storageInfo`) ada di `ui`.
- Tes keamanan (atribut `value` harus di-escape, tanpa `eval`/`document.write`) dan tes penangan `data-action` kini memeriksa semua berkas di `src/`, bukan hanya `app.js`.
- Tes baru: `tests/date.test.mjs`, `tests/store.test.mjs`.
- Diperiksa dengan membandingkan HTML 130 kombinasi (fase × tema × mode × halaman, ditambah alur klik, ekspor, reset, impor) sebelum dan sesudah: identik.

## 1.5.5 — Rapikan tampilan HP landscape
- Topbar HP landscape tetap satu baris: kolom pencarian menyusut, ikon pasang/bantuan/profil tidak lagi turun ke bawah.
- Sidebar landscape dilebarkan sedikit (208px) dan teks salam diberi ruang agar tidak menabrak garis tepi.
- Blok “Sahabat / Catatanmu tersimpan privat…” di dasar sidebar dihapus (tidak berfungsi; info privasi sudah ada di halaman Akun).

## 1.5.4 — Notifikasi pembaruan aplikasi
- Saat ada versi baru, banner “Versi baru tersedia” muncul di awal aplikasi dibuka (setelah layar pembuka). Tombol **Perbarui** memuat ulang ke versi terbaru; **Nanti** menutupnya dan banner muncul lagi saat aplikasi dibuka berikutnya.
- Pengecekan pembaruan berjalan saat aplikasi dibuka, saat tab/aplikasi kembali ke layar, dan tiap 1 jam.
- Pembaruan tidak lagi diterapkan diam-diam (`registerType: 'prompt'`); pendaftaran service worker kini manual lewat `src/update.js`.
- Tes baru: `tests/update.test.mjs`.

## 1.5.3 — Perbaikan sidebar HP landscape & navigasi Akun
- HP (landscape): sidebar tidak lagi terpotong. Sidebar kini bisa menggulir sendiri dan, di layar pendek (tinggi ≤ 560px), isinya dipadatkan: avatar mengecil, menu lebih rapat, catatan bawah disembunyikan.
- Menu “Akun” dihapus dari sidebar dan navigasi bawah; halaman Akun dibuka lewat ikon profil di pojok kanan atas. Navigasi bawah HP kini 5 kolom.
- Teks Panduan diperbarui agar menunjuk ke ikon profil di pojok kanan atas.

## 1.5.2 — Pencarian baru & tombol “+” dihapus
- HP (potret): tombol bulat “+” di kanan bawah dihapus; bilah navigasi kini memakai lebar penuh.
- Pencarian dirombak total (`src/search.js`): hasil muncul langsung saat mengetik, bukan hanya saat menekan Enter.
- Mencari ke dalam isi aplikasi: 40+ fitur/bagian (jadwal, hidrasi, zakat, qadha, tarawih, kartu Lebaran, tema, cadangan, dst.) **dan setiap doa** (judul, lafaz Arab, transliterasi, terjemah).
- Toleran ejaan dan salah ketik: “sholat/salat/solat”, “dzikir/zikir”, “itikaf/iktikaf”, “zakta” → tetap ketemu.
- Memilih hasil membuka halaman yang tepat, menggulir ke bagiannya, menyorotnya sebentar, dan membuka doa yang dipilih.
- Navigasi keyboard (↑ ↓ Enter Esc), tombol hapus (×), saran cepat saat kolom kosong, dan penyorotan kata yang cocok. Daftar hasil menyesuaikan posisi saat keyboard HP terbuka.
- Tes baru: `tests/search.test.mjs`.
- HP: navigasi bawah tidak lagi ikut naik-turun saat halaman digulir. Halaman dikunci setinggi layar dan hanya area isi (`.shell`) yang menggulir, sehingga perubahan tinggi bilah alamat browser tidak menggeser navigasi.

## 1.5.1 — Pengerasan keamanan untuk peluncuran
- Perbaikan keamanan: nilai `dependents`/`wealth` dari berkas cadangan tidak lagi bisa menyisipkan atribut HTML. Kunci pengaturan tambahan kini hanya menerima angka/boolean, semua atribut `value` di-escape, dan pengaturan yang dimuat dari penyimpanan lokal ikut disanitasi.
- Content-Security-Policy ketat (tanpa skrip inline) lewat `public/_headers` (Cloudflare) dan tag `<meta>` saat build (GitHub Pages); tambah `X-Frame-Options`, `Cross-Origin-Opener-Policy`.
- Skrip pemasangan dipindah ke `public/early-install.js`; tambah `robots.txt`, `.node-version`, pernyataan privasi di tab Tentang; CI memakai `npm ci`.

## 1.5.0 — Tema Lavender (mengikuti desain contoh)
- Tampilan baru: latar lavender, sidebar ungu melayang dengan avatar inisial + sapaan, area utama krem membulat, header dengan judul halaman, kolom cari, dan tombol bulat ungu.
- Beranda: banner hero (ilustrasi + sapaan sesuai jam + tombol), empat kartu statistik pastel (skor hari ini, hari konsisten, shalat tercatat, halaman Qur’an) lengkap dengan sparkline 7 hari dari data nyata.
- HP: bilah navigasi melayang berbentuk pil ungu dengan item aktif putih dan tombol “+” untuk langsung mencatat mutabaah.
- Kolom cari di header mengarahkan ke fitur yang cocok (mis. “zakat”, “kalender”, “tema”).
- Tema Muslim = lavender violet, Muslimah = orchid/rose; mode Gelap tetap tersedia dengan palet ungu tua. Tampilan bawaan kini **Terang**; pengguna lama dialihkan ke Terang satu kali (bisa diganti lagi di Akun → Tema).
- Efek kaca/aurora lama dihapus; semua warna kini berasal dari token di `src/styles.css` bagian 4.
- Kalender kini berupa kalender bulanan penuh yang mengikuti tanggal hari ini: bisa pindah bulan, tombol “Hari ini”, tanggal Hijriah di tiap kotak, dan 30 hari Ramadhan ditandai.
- Format tanggal di seluruh aplikasi: tanggal/bulan/tahun (contoh 20/2/2027; tanggal di header tetap “4 November 2026”), termasuk kolom isian tanggal (ketik langsung atau pilih lewat ikon kalender; tidak lagi bergantung bahasa browser).
- Ikon aplikasi (tab browser, PWA, apple-touch) kini sama dengan ikon splash: bulan sabit putih di atas gradien ungu. Avatar sidebar memakai ikon, bukan inisial.
- Sapaan memakai salam “Assalamu’alaikum, Nama!” di sidebar dan banner Beranda (menggantikan “Hi” dan “Selamat pagi/siang/sore”).
- Urutan menu: Beranda, Rencana, Kalender, Mutabaah, Rapor, Akun.
- `tests/theme-contrast.test.mjs` ditulis ulang untuk desain baru (4 kombinasi tema × mode, WCAG AA).

## 1.4.3 — Perbaikan build Cloudflare Pages
- `package-lock.json` kini memuat `@fontsource/inter` dan `@fontsource/sora` (5.3.0). Sebelumnya lock tidak sinkron sehingga `npm clean-install` di Cloudflare gagal (`Missing: @fontsource/inter@5.3.0 from lock file`) dan situs terus menampilkan deploy lama.
- Tes baru memastikan `package-lock.json` selalu sinkron dengan `package.json`.
- README: pengaturan Cloudflare Pages disederhanakan; cara darurat `SKIP_DEPENDENCY_INSTALL` dipindah ke bagian pemecahan masalah.

## 1.4.2 — Tes lebih tahan terhadap kondisi repo
- Pemeriksaan "file lama sudah dihapus", `vercel.json`, dan `.node-version` kini hanya **peringatan**, bukan kegagalan. Mengunggah ke GitHub tidak menghapus file lama, dan file berawalan titik sering terlewat.
- `npm test` memakai reporter `spec`: log CI menampilkan nama tes yang gagal dengan jelas (✖).

## 1.4.1 — Penyesuaian Cloudflare Pages
- `vercel.json` diganti `public/_headers` (format header Cloudflare Pages).
- `.node-version` (22) agar build memakai Node yang cocok dengan Vite 7.
- README: panduan pengaturan build Cloudflare Pages, termasuk `SKIP_DEPENDENCY_INSTALL` untuk mengatasi `npm clean-install` yang gagal saat `package-lock.json` tidak sinkron.

## 1.4.0 — Pemasangan langsung dan tanggal Hijriah
- Tombol **Pasang** kini langsung memunculkan jendela pemasangan resmi browser (Chrome/Edge/Samsung Internet), bukan petunjuk. Tombol menonjol saat pemasangan siap, tersembunyi setelah aplikasi terpasang, dan ada juga di popup Panduan. Di iPhone/iPad, Safari memang tidak menyediakan pemasangan lewat kode, jadi hanya muncul petunjuk singkat.
- Event pemasangan ditangkap sedini mungkin (skrip kecil di `<head>`) agar tidak terlewat sebelum aplikasi selesai dimuat.
- Tanggal Hijriah tampil **di atas** tanggal Masehi pada header.
- Tes baru untuk logika pemasangan dan urutan tanggal.

## 1.3.0 — Pengemasan
- Skrip inline dipindah ke `src/app.js`; konten doa, kutipan, dan kota ke `src/data/` agar mudah diperiksa.
- Gambar pratinjau `og-image.png` dan tag Open Graph otomatis (alamat situs dibaca dari lingkungan build).
- Header keamanan dan cache (sekarang lewat `public/_headers`).
- Tes kesiapan build dan tes "tombol tanpa penangan".
- `.editorconfig`, CHANGELOG.

## 1.2.0 — Tampilan dan aksesibilitas
- Gaya dipindah ke `src/styles.css` (urutan lapisan tidak berubah).
- Aksen mode terang digelapkan: sebelumnya kontras hanya 1,6:1 (muslim) dan 2,1:1 (muslimah) pada fase Persiapan/Syawal.
- Fallback tanpa `backdrop-filter`, dukungan kontras tinggi, warna paksa, "kurangi transparansi"; efek hover tidak menempel di layar sentuh; blur lebih ringan di HP.
- Tes kontras WCAG AA untuk 20 kombinasi tema × mode × fase.

## 1.1.x — Akurasi ibadah, data, dan fondasi
- Preset Kemenag RI (Subuh 20°, Isya 18°, ihtiyath +2 menit) dan koreksi manual per waktu.
- Tanggal Hijriah (Umm al-Qura) dengan koreksi ±2 hari dan perkiraan awal Ramadhan.
- Pengingat waktu salat yang benar-benar bekerja (selama aplikasi terbuka) dengan penjelasan jujur.
- IndexedDB sebagai sumber utama, skema data bernomor, validasi impor cadangan, perlindungan penyimpanan, pengingat cadangan.
- Tampilan diperbarui per bagian: ketikan, fokus, dan posisi gulir tidak hilang.
- PWA dirapikan (satu konfigurasi), router event tunggal, font dipasang lokal (offline, tanpa Google Fonts).
- Perbaikan: tombol "location" yang memanggil fungsi tidak ada; penyimpanan lokal rusak yang bisa menimpa data sehat.
