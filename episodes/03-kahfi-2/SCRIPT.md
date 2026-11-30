# Seri Ashabul Kahfi, part 2 dari 5: "Berani beda" — naskah v1 (2026-11-30)
APPROVED: pending
REVIEW: pending   <!-- diganti "reviewed by <nama ustadz>, <tanggal>" setelah pengguna mengonfirmasi -->
Bahasa: ID santai (bahasa-inti `--ragam santai`: KERAS 0, TINJAU 1 — "terbaik" ada di dalam kutipan hadis, jadi sah) · Panjang: 262 kata (v2, hook baru), perkiraan 90-95 dtk dengan suara manusia bertempo santai (target skill 55–75 dtk; part 1 81,5 dtk)
Suara: direkam sendiri oleh pengguna (keputusan 2026-11-30), naskah rekam `NASKAH_REKAM.md`. Latar suara dan wiring sama dengan part 1 (senandung vokal + SFX; wiring A: Remotion + three.js plate, HyperFrames `hf/kahfi02`)
Naskah VO: `vo.txt`

## Ayat yang dibahas: QS Al-Kahfi 18:13-16
Bagian akhir part 1: "Kenapa mereka sampai harus lari? Itu part dua." Part 2 menjawab pertanyaan itu.

## Fakta dan sumber
Teks dari dataset terbuka di GitHub (situs resmi diblokir jaringan container):
- terjemahan Kemenag dari `fawazahmed0/quran-api` edisi `ind-indonesianislam`;
- hadis Bukhari Arab, Indonesia, Inggris dari `fawazahmed0/hadith-api` (raw.githubusercontent.com);
- Tafsir Ibnu Katsir (ringkasan bahasa Inggris) dari `spa5k/tafsir_api`, QS 18:13-16.

| Klaim di naskah | Sumber | Status |
|---|---|---|
| Hook: kalau kaum menemukan mereka, mereka bisa dirajam atau dipaksa kembali ke agama kaumnya, dan itu ucapan para pemuda sendiri | QS 18:20 (Kemenag): "...niscaya mereka akan melempari kamu dengan batu, atau memaksamu kembali kepada agama mereka..." — diucapkan para pemuda setelah bangun | cocok; hook tidak mengklaim mereka mengucapkannya sebelum berdiri |
| Kutipan 18:13, 18:14, 18:15 (sebagian), 18:16 (sebagian) | Terjemahan Kemenag, kata per kata. 18:14 dipotong sebelum "Sungguh, kalau kami berbuat demikian..."; 18:16 dipotong sebelum "...dan menyediakan sesuatu yang berguna bagimu dalam urusanmu" | cocok dengan dataset |
| Anak muda lebih mudah menerima kebenaran daripada orang tua yang sudah kaku pada kebiasaannya | Tafsir Ibnu Katsir, 18:13 | cocok |
| Dari 18:13 ("Kami tambahkan petunjuk") Imam Bukhari dan ulama lain menyimpulkan iman bisa bertambah | Tafsir Ibnu Katsir, 18:13. Bukhari memakai ayat ini di Kitab al-Iman, bab bertambah dan berkurangnya iman | cocok; **cek bab ke ustadz** |
| "Mereka saling berpesan" (18:16 adalah ucapan para pemuda kepada sesama mereka) | Tafsir Ibnu Katsir, 18:16 ("The young men said to one another") | cocok |
| Hadis kambing di puncak gunung, lari membawa agama dari fitnah | Sahih al-Bukhari no. 19, dari Abu Sa'id al-Khudri, sahih. Dikutip Ibnu Katsir di 18:16. Terjemahan naskah menyesuaikan lafaz Arab "مَوَاقِعَ الْقَطْرِ" (tempat turunnya hujan) | cocok |
| Menyendiri (uzlah) hanya untuk masa fitnah; di luar itu tidak disyariatkan karena kehilangan salat berjamaah dan Jumat | Tafsir Ibnu Katsir, 18:16 | cocok |
| Part 3 tentang matahari di atas gua | QS 18:17 | sesuai kerangka seri |

**Sengaja tidak dipakai (riwayat tanpa sanad sampai ke Nabi ﷺ):**
Ibnu Katsir menukil "sejumlah mufassir" bahwa mereka anak para bangsawan, keluar ke hari raya kaumnya, duduk satu per satu di bawah pohon, menghadap raja bernama Diqyanus, dilucuti pakaiannya, lalu diberi tenggat. Beliau sendiri menulis "it has been mentioned" dan "it was said". Tidak ada sanad ke Nabi ﷺ, kemungkinan besar dari kisah Ahli Kitab. Karena itu adegan raja, hari raya dan pohon tidak digambarkan; "berdiri" (قَامُوا) dibiarkan umum.

**Ditahan untuk opsi lain:** perbandingan dengan gua Tsaur (Sahih al-Bukhari no. 3653, "Apa dugaanmu tentang dua orang yang Allah adalah ketiganya?"). Sahih dan dikutip Ibnu Katsir, tetapi menambah nama Nabi ﷺ dan sahabat Abu Bakar, serta 15–20 dtk durasi.

## Rencana visual dan adab (kamera selalu bergerak)
Aturan part 1 tetap: wajah pemuda tidak pernah tampil, jumlah mereka tidak terbaca, arsitektur netral tanpa kuil Romawi, Nabi ﷺ hanya kaligrafi.
**Berhala tidak pernah digambarkan sebagai patung.** Kaum tampil dari belakang menghadap asap persembahan di balik dinding; yang mereka sembah selalu di luar frame.

| # | VO | Tampil di layar | Kamera |
|---|---|---|---|
| 1 | Hook: kenapa harus lari | Jalan setapak menuju gua saat senja (aset part 1), jejak kaki di debu | Dolly mundur dari mulut gua ke jalan |
| 2 | 18:13 | Gerbang kota dalam kabut, pagi | Crane turun ke gerbang |
| 3 | Ibnu Katsir: anak muda | Halaman kota: orang tua duduk bersandar di dinding (kartu, wajah boleh karena orang biasa), kelompok pemuda berjalan lewat, punggung saja | Tracking menyamping |
| 4 | Iman bertambah | Lampu minyak di jendela, nyalanya membesar pelan | Push-in |
| 5 | Diuji di depan kaumnya | Kerumunan dari belakang menghadap asap di balik dinding | Crane naik di atas kerumunan |
| 6 | 18:14 berdiri | Di tengah kerumunan yang menunduk, beberapa sosok berdiri tegak (punggung, terpotong frame); angin dan debu lewat, mereka diam | Low angle, roll pelan lalu stabil |
| 7 | "Tuhan langit dan bumi" | Dari punggung mereka, kamera naik ke langit lalu cakrawala pegunungan | Tilt-up dan crane |
| 8 | 18:15 tanpa bukti | Asap persembahan menipis, kosong | Drift |
| 9 | 18:16 saling berpesan | Malam: beberapa siluet berkumpul di balik dinding, cahaya bulan; satu menunjuk ke arah pegunungan | Push-in pelan |
| 10 | "...ke dalam gua itu" | Mulut gua dari jauh di bawah bulan | Crane ke arah gua |
| 11 | Hadis Bukhari 19 | Kaligrafi "مُحَمَّد ﷺ" lalu kawanan kambing di punggung gunung saat hujan reda, penggembala dari belakang (orang biasa) | Orbit lebar |
| 12 | Catatan Ibnu Katsir: salat berjamaah dan Jumat | Pemuda masa kini (karakter episode 1) melepas sandal di pintu masjid, deretan sandal | Push-in rendah |
| 13 | Pelajaran | Pemuda masa kini masuk saf, dari belakang | Drift |
| 14 | Penutup | Mulut gua siang, matahari di atas tebing, tidak masuk ke gua | Crane naik ke matahari |

**Untuk review ustadz:**
- Tafsir "berdiri" (18:14): naskah tidak memilih antara "berdiri di hadapan raja" dan "bangkit menyatakan tauhid".
- Kesimpulan "iman bisa bertambah" disebut atas nama Imam Bukhari dan ulama lain, mengikuti Ibnu Katsir.
- Hadis Bukhari no. 19 diterjemahkan maknanya oleh naskah, bukan terjemahan resmi.

## Keputusan pengguna (2026-11-30)
1. Adegan "berdiri" (18:14): tanpa sosok raja dan tanpa menyebut riwayat Diqyanus.
2. Durasi: dibiarkan ±88 dtk (kalimat iman bertambah dan peringatan uzlah tetap).
3. Gua Tsaur: tidak dimasukkan ke part 2.
4. Revisi 1: hook dibuat lebih kuat (v2, sumber 18:20); VO direkam sendiri oleh pengguna. Produksi menunggu file suara.
