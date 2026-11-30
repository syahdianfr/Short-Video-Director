# Seri Ashabul Kahfi, part 1 dari 5: "Dibuka dengan pertanyaan" — naskah v1 (2026-11-29)
APPROVED: disetujui pengguna 2026-11-29 ("Naskah oke")
REVIEW: pending   <!-- diganti "reviewed by <nama ustadz>, <tanggal>" setelah pengguna mengonfirmasi -->
Bahasa: ID (ragam santai, dicek bahasa-inti: KERAS 0, TINJAU 0) · Panjang: 216 kata (perkiraan ±80 dtk dengan suara dan kecepatan episode 1)
Suara: TTS open-source (pilihan pengguna, kredit ElevenLabs habis): model Wikidepia/indonesian-tts v1.2 (VITS, Coqui), penutur SU-01899 dari data OpenSLR (relawan, CC BY-SA). **Bobot model non-komersial.** Suara "ardi"/"gadis" (dilatih dari keluaran Azure TTS) dan "wibowo" (audiobook tak jelas sumbernya) tidak dipakai. Kloning suara Mizani ditolak: suara orang sungguhan yang dilisensikan hanya lewat ElevenLabs. VO final `voice.wav` 80,5 dtk (dipercepat 1,1×), waktu kata `words.json`, batas kalimat `voice.segments.json`.
Latar suara: senandung vokal tanpa alat musik + SFX GitHub (lihat public/kahfi01/sfx/SOURCES.md; Oculus Audio Pack 1 = CC BY 4.0, wajib kredit) · Wiring: A (Remotion + three.js merender plate 3D dengan kamera dan cahaya; HyperFrames hf/kahfi01 menambah kartu doa Arab, kartu nama, label sumber, audio, render final).

## Kerangka seri (setiap part = satu blok ayat, urut mushaf)
| Part | Ayat | Isi |
|---|---|---|
| 1 | Al-Kahfi 18:9-12 | Pembuka berupa pertanyaan, ringkasan kisah, doa ayat 10, hadis 10 ayat pertama dan Dajjal |
| 2 | 18:13-16 | Pemuda beriman, hati diteguhkan, berdiri menyatakan tauhid, kaum menyembah selain Allah, keputusan ke gua |
| 3 | 18:17-18 | Matahari condong dari gua, tidur seperti terjaga, dibolak-balik, anjing di ambang pintu, rasa gentar |
| 4 | 18:19-20 | Terbangun, "sehari atau setengah hari", uang perak ke kota, berhati-hati, ancaman dirajam |
| 5 | 18:21-26 | Ditemukan, janji Allah benar, perselisihan bangunan, jumlah mereka, adab "insya Allah", 309 tahun |

## Fakta dan sumber
Teks diambil dari dataset terbuka di GitHub karena quran.com, sunnah.com dan quran.kemenag.go.id diblokir jaringan container:
- terjemahan Kemenag dari `fawazahmed0/quran-api` edisi `ind-indonesianislam`, sumber quranenc.com;
- Sahih Muslim Arab, Indonesia dan Inggris dari `fawazahmed0/hadith-api`;
- Tafsir Ibnu Katsir (ringkasan berbahasa Inggris) dari `spa5k/tafsir_api`.

| Klaim di naskah | Sumber | Status |
|---|---|---|
| Kutipan 18:9, 18:10, 18:11, 18:12 | Terjemahan Kemenag, dikutip kata per kata (catatan kaki dibuang) | cocok dengan dataset |
| Arab doa 18:10: رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحۡمَةࣰ وَهَيِّئۡ لَنَا مِنۡ أَمۡرِنَا رَشَدࣰا | Mushaf Utsmani Hafs (King Fahd Complex), dari dataset yang sama | tampil sebagai kartu teks, tidak dibacakan TTS |
| Ibnu Katsir: kisah mereka tidak lebih menakjubkan dibanding kuasa Allah menciptakan langit, bumi, pergantian siang dan malam | Tafsir Ibnu Katsir, QS 18:9 (juga dari Mujahid dan Ibnu Abbas) | cocok |
| "Kami tutup telinga mereka" = Allah menidurkan mereka bertahun-tahun | Tafsir Ibnu Katsir, QS 18:11 | cocok |
| Nama pemuda, nama raja, nama kota tidak disebut di Al-Qur'an maupun hadis sahih | Teks 18:9-26 tidak menyebutnya; tidak ditemukan hadis marfu' sahih yang menyebut nama | **cek ke ustadz** (klaim "tidak ada" sulit dibuktikan penuh) |
| "Siapa yang menghafal sepuluh ayat dari awal surat Al-Kahfi, dia akan terpelihara dari Dajjal" | Abu Darda', Sahih Muslim no. 809 (di dataset: urutan 1883, kitab 6 hadis 311). Terjemahan Indonesia: "...maka ia akan terpelihara dari (kejahatan) Dajjal" | cocok. Catatan: di jalur Syu'bah tertulis "dari akhir surat Al-Kahfi"; jalur Hisyam dan Hammam "dari awal". Naskah memakai "awal" (lafaz utama Muslim) |
| Doa itu ayat ke-10, jadi termasuk sepuluh ayat pertama | Penomoran mushaf: doa ada di 18:10 | cocok |

**Sengaja tidak dipakai di part 1:**
- **Sebab turunnya surat** (Quraisy mengutus an-Nadr dan Uqbah ke pendeta Yahudi di Madinah). Diriwayatkan Ibnu Ishaq dari "seorang tua dari Mesir" yang tidak disebut namanya, dari Ikrimah, dari Ibnu Abbas. Ada perawi majhul, jadi tidak diceritakan sebagai fakta. Kalau mau dipakai di part 5 (bab "insya Allah"), harus dengan keterangan "riwayat Ibnu Ishaq, sanadnya lemah".
- **Nama-nama pemuda, Raja Diqyanus/Decius, kota Afsus/Ephesus, nama anjing Qithmir.** Tidak ada di Al-Qur'an, tidak dari hadis sahih.
- **Jumlah pemuda.** Ditahan sampai part 5. Al-Qur'an sengaja membiarkannya terbuka (18:22). Pendapat "tujuh" dari Ibnu Abbas sanadnya sahih menurut Ibnu Katsir, tapi itu mawquf, bukan sabda Nabi ﷺ.
- **Keutamaan membaca Al-Kahfi hari Jumat.** Hadisnya di luar Bukhari-Muslim dan derajatnya diperselisihkan.

## Rencana visual dan adab (kamera selalu bergerak)
Visual adalah ilustrasi, bukan klaim. Supaya tidak "mengarang lewat gambar":
- **Arsitektur dan pakaian netral:** batu kasar, wol, tanpa kolom kuil Romawi. Gaya Romawi diam-diam membenarkan versi Ephesus/Decius.
- **Jumlah pemuda dibuat tidak terbaca** di part 1-4: rombongan sebagian tertutup batu, bayangan, atau keluar frame.
- **Nabi ﷺ disebut** → kaligrafi "مُحَمَّد ﷺ" saja, tanpa sosok. Ini sama dengan episode 1.
- **Abu Darda'** (sahabat, perawi hadis) tidak disebut dan tidak tampil.

| # | VO | Tampil di layar | Kamera |
|---|---|---|---|
| 1 | Hook | Langit malam penuh bintang di atas pegunungan batu | Crane turun dari langit ke punggung gunung |
| 2 | Kutipan 18:9 | Mulut gua gelap di tebing, kabut tipis | Dolly maju pelan ke mulut gua, sedikit roll |
| 3 | Ibnu Katsir: langit, bumi, siang, malam | Time-lapse matahari dan bulan melintas di atas pegunungan | Orbit lebar mengelilingi puncak |
| 4 | Mereka siapa? | Rombongan pemuda dari belakang di jalan setapak berbatu saat senja, jumlah tak terbaca | Tracking menyamping, lalu naik |
| 5 | Nama, raja, kota tidak disebut | Gerbang kota batu kosong di kabut, makin pudar | Push-in, lalu fokus dilepas (blur) |
| 6 | Ninggalin kaum, ke gua | Rombongan mendaki menuju mulut gua | Kamera mengikuti dari belakang, naik ke ambang gua |
| 7 | Doa (18:10) | Dari dalam gua: mulut gua terang, sosok-sosok duduk sebagai bayangan; kartu teks Arab doa 18:10 memudar masuk | Push-in sangat pelan, tanpa guncangan |
| 8 | "Kami tutup telinga mereka" | Mereka tertidur: sosok-sosok berbaring berselimut jubah, punggung ke kamera, makin dalam makin gelap; suara angin dan langkah memudar sampai sunyi | Tarik mundur keluar dari gua |
| 9 | "Kemudian Kami bangunkan" | Time-lapse: tanaman tumbuh di sekitar mulut gua, siang-malam berganti, berakhir di fajar yang tenang. **Tidak ada cahaya matahari masuk ke gua** (QS 18:17) | Kamera melayang dari luar mendekati mulut gua |
| 10 | Ringkasan | Pegunungan dari udara | Crane naik |
| 11 | Nabi ﷺ bersabda | Kaligrafi "مُحَمَّد ﷺ" di langit fajar, tanpa sosok | Drift pelan ke atas |
| 12 | Ayat kesepuluh | Kartu teks Arab doa 18:10 lagi, ditandai sebagai ayat ke-10 dengan nomor ayat Arab ١٠; di belakangnya bagian dalam gua saat fajar, mereka masih tidur, cahaya tidak masuk | Push-in lambat |
| 13 | Pelajaran | Pemuda masa kini (karakter episode 1) duduk di tangga malam, menunduk | Orbit setengah lingkaran |
| 14 | Penutup | Kembali ke mulut gua saat fajar | Dolly masuk ke gelap |

**Koreksi visual dari QS 18:17:** matahari tidak menyinari bagian dalam gua. Di dunia 3D, mulut gua menghadap utara dan matahari selalu lewat di belakang tebing (timur, selatan, lalu barat); saat terbit dan terbenam ia hanya menyerempet muka tebing. Rencana awal "cahaya pagi masuk ke gua" dibatalkan.

**Untuk review ustadz:**
- Pemuda Ashabul Kahfi bukan nabi dan bukan sahabat, tetapi atas keputusan pengguna wajah mereka tidak pernah ditampilkan di seri ini (punggung, siluet, bayangan).
- Teks ayat ditampilkan sebagai kartu Arab yang benar, memudar pelan, tidak dibacakan suara AI. Pengucapan ayat oleh TTS rawan salah makhraj.

## Revisi setelah QC pratinjau (2026-11-29)
QC frame 0-1667 dari render pratinjau menemukan kesalahan dari sisi saya. Semua sudah diperbaiki sebelum render 2K:
- Puncak gunung berbentuk kerucut sehingga mirip piramida. Diganti punggung gunung dengan beberapa puncak.
- Titik-titik debu di dalam gua terbaca sebagai bintang. Debu dihapus.
- Segitiga langit bocor dari ujung gua karena tutup belakangnya berlubang. Lubang ditutup.
- Sosok duduk berbentuk bidak catur. Diganti punggung bersorban dan berjubah, tangan terangkat berdoa; dari belakang hanya siku yang tampak.
- Rombongan di shot 7 bisa dihitung (3 orang). Sekarang mereka bergerombol, sebagian terpotong frame, dan yang masuk gua memudar ke gelap.
- Gerbang kota bermahkota benteng mirip kastel Eropa. Diganti dinding polos.
- Tanaman berbentuk dadu bersegi. Diganti semak gambar tangan.
- Malam terlihat ungu pekat. Diganti cahaya bulan biru dari timur laut; matahari tetap tidak pernah masuk gua (18:17).
- Saat "Kami tutup telinga mereka" (18:11) mereka kini digambarkan tidur berbaring, bukan duduk.

## Anjing mereka (keputusan pengguna 2026-11-29: "Tambahkan sekarang")
QS 18:18: "...sedang anjing mereka membentangkan kedua lengannya di depan pintu gua." Di part 1 anjing tampil hanya di shot saat mereka tidur dan ambang gua terlihat (shot 9 akhir, 10, 11, 13, 15): berbaring di ambang, kaki depan terbentang, tidur. Shot 11 ditambahkan saat QC per frame: tanpanya anjing memudar di peralihan dari shot 10 padahal fajarnya sama. Tidak ada narasi tentang anjing di part 1; ayatnya dibacakan di part 3, dan bilangan "yang keempat adalah anjingnya" dst. (18:22) di part 5. Tanpa nama: "Qithmir" tidak ada di Al-Qur'an maupun hadis sahih. Tidak digambarkan berjalan bersama mereka karena Al-Qur'an tidak menyebut kapan anjing itu ikut.

## QC per frame plate final (2026-11-30)
- Bintik hitam sebaris di atas mulut gua (shot 2, 6, 7, 9, 10, 11, 15): retak satu piksel di sambungan potongan batu mulut gua dengan dinding tebing, gua gelap tembus terlihat. Ditutup lapisan batu tersembunyi di balik sambungan.
- Garis tegak lurus di tebing tepat di atas mulut gua: tekstur batu tidak menyambung saat diulang. Tekstur dibuat menyambung.
- Kartu nama "محمد ﷺ" kini muncul pada kata "Muhammad" (59,0 s), penuh saat kamera sudah naik ke langit.
- Shot 3 (time-lapse lebar): petak pucat bertepi lurus di tanah depan (frame 290–420). Bukan bayangan (diuji tanpa menerima shadow map), tetapi batas gelap-terang dua nada (peta N·L membuktikannya). Penyebab: dua suku batu di puncak gunung memanjang 3–5× ke utara–selatan (bagus sebagai alur erosi dari depan tebing), dan dari atas jadi pita terang-gelap lurus. Mesh lebar juga terlalu kasar (17 m). Perbaikan khusus mesh lebar: suku batu dibuat tidak memanjang, mesh 600 segmen (8,7 m), normal sedikit bergelombang. Shot lain memakai rumus lama. Hanya shot 3 yang memakai mesh ini; frame 285–455 dirender ulang.

## Render final (2026-11-30)
- File: `out/kahfi01/kahfi01_final.mp4` (tidak masuk git). Dibuat dari plate `out/kahfi01/plate_final.mp4` lewat HyperFrames `hf/kahfi01` (render `-q delivery`).
- 1440×2560, 30 fps, 2445 frame (81,5 s), H.264 yuv420p sekitar 13,9 Mb/s, AAC 48 kHz stereo. Loudness terintegrasi −14,0 LUFS, LRA 2,5 LU, true peak −1,3 dBFS.
- `hyperframes check`: 0 error. Satu peringatan: `refs.html` punya 6 label ayat; itu sengaja.

## Keputusan
1. Suara: TTS open-source generik (dipilih pengguna).
2. Wajah pemuda: tidak pernah ditampilkan di seluruh seri (pengguna memilih opsi 2, 2026-11-29). Mereka hanya tampil dari belakang, sebagai siluet, atau dalam bayangan.
3. Wiring: A (hybrid), kamera aktif dengan rig bergaya onetake (metode, bukan kode: onetake berlisensi non-komersial).
