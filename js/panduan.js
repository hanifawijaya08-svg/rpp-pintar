'use strict';

var panduanMasuk = [
  'Klik tombol masuk dengan Google, lalu pilih akun Gmail yang Anda gunakan untuk mengajar.',
  'Guru yang baru pertama kali masuk langsung mendapat <strong>uji coba gratis 14 hari</strong>, tanpa kode atau nomor WhatsApp. Lihat sisa waktu di bagian atas aplikasi. Saat tersisa tiga hari atau kurang, muncul pengingat.',
  'Setelah uji coba berakhir, dokumen yang sudah disimpan tetap ada. Minta kode akses untuk melanjutkan. Anda tetap bisa membuka <strong>Kritik &amp; Saran</strong> dari layar aktivasi.',
  'Jika muncul <strong>Masukkan Kode Akses</strong> dan belum punya kode, pilih <strong>Minta Kode Akses</strong> dan isi nomor WhatsApp aktif. Admin mengirim kode lewat WhatsApp atau lewat email Google Anda jika pengiriman WhatsApp gagal. Gunakan akun Google yang sama, masukkan kode, lalu tekan <strong>Aktifkan</strong>.',
  'Sudah mengajukan kode? Lihat status permintaan di layar aktivasi atau tekan <strong>Segarkan Status</strong>. Jika masih menunggu Admin, Anda tidak perlu mengajukan ulang.',
  'Setelah akses aktif, Anda akan masuk ke <strong>Beranda</strong>. Di komputer, menu ada di sebelah kiri. Di HP, tekan tombol menu di kiri atas untuk melihat pilihan.',
  'Ingin mencoba dulu? Pilih <strong>Coba Demo</strong> di halaman masuk. Demo memakai data contoh dan tidak menyimpan hasil pekerjaan Anda. Khusus Kritik &amp; Saran, pesan benar-benar dikirim ke Admin.'
];

var panduanGalat = 'Kalau Google menampilkan <strong>Error 401: invalid_client</strong>, hubungi Admin. Sertakan pesan error, tetapi jangan kirim kata sandi, kode akses, atau kunci API.';

function langkahPanduan(langkah, jenis) {
  return '<' + jenis + ' class="panduan-langkah">' + langkah.map(function (isi) { return '<li>' + isi + '</li>'; }).join('') + '</' + jenis + '>';
}

function unduhPanduan() {
  return '<a class="tombol utama" href="output/pdf/panduan-pengguna-rpp-pintar.pdf" download>Unduh Panduan (PDF)</a>';
}

H.panduan = {
  bukaMasuk: function () {
    var panduan = modal('<h2>Panduan Masuk</h2>' + langkahPanduan(panduanMasuk, 'ol') + '<p class="kotak awas">' + panduanGalat + '</p>' +
      '<div class="baris kanan"><button class="tombol" id="bantuan-login" type="button">Hubungi Admin untuk Kendala Masuk</button>' + unduhPanduan() + '<button class="tombol" type="button" data-tutup>Tutup</button></div>');
    $('#bantuan-login', panduan.el).onclick = function () { panduan.tutup(); App.chatWa(); };
  },
  render: function (el) {
    var menu = App.menu().map(function (item) { return item[0]; });
    function topik(judul, langkah, rute, terbuka, jenis) {
      return '<details class="kartu"' + (terbuka ? ' open' : '') + '><summary>' + judul + '</summary><div class="panduan-isi">' +
        langkahPanduan(langkah, jenis || 'ol') + (rute ? '<a class="tombol mini" href="#/' + rute + '">Buka ' + judul + '</a>' : '') + '</div></details>';
    }

    el.innerHTML = kepala('Panduan Pengguna', 'Unduh PDF untuk dibaca tanpa internet, atau pilih topik di bawah.', unduhPanduan()) + '<div class="panduan">' +
      topik('Masuk dan aktifkan akses', panduanMasuk, '', true) +
      (Demo ? '<p class="kotak awas">Anda sedang dalam Mode Demo. Beberapa menu dan fitur berbagi hanya tersedia setelah masuk dengan akun aktif.</p>' : '') +
      topik('Beranda', [
        'Jika belum punya dokumen, gunakan kartu <strong>Mulai Modul Ajar Pertama</strong>. Pilih <strong>Susun Manual</strong> untuk menulis tanpa AI atau <strong>Susun dengan AI</strong> untuk dibantu menyiapkan draf.',
        'Cari dokumen berdasarkan judul atau gunakan penyaring <strong>Jenis</strong>, <strong>Kurikulum</strong>, dan <strong>Status</strong>. Klik <strong>Buka</strong> untuk melanjutkan pekerjaan.',
        'Pilih <strong>Duplikat</strong> untuk membuat salinan tanpa mengubah dokumen asli. Gunakan <strong>Hapus</strong> hanya jika yakin; dokumen dan riwayatnya tidak dapat dipulihkan.',
        '<strong>Unduh daftar (CSV)</strong> menyimpan daftar yang sedang tampil, bukan isi dokumennya.'
      ], 'beranda') +
      topik('Buat RPP Baru', [
        'Klik <strong>Buat RPP Baru</strong> di sidebar atau <strong>Buat dari Formulir</strong> di Beranda.',
        'Pilih <strong>Susun Manual</strong> jika ingin menulis sendiri, atau <strong>Susun dengan AI</strong> jika ingin dibantu menyiapkan draf. Kedua pilihan ada di bagian atas halaman.',
        'Pilih jenis dokumen, kurikulum, dan template. Isi mata pelajaran dan materi pokok. Untuk menyesuaikan kelas, jumlah jam pelajaran (JP), atau kondisi kelas, buka <strong>Data tambahan (opsional)</strong>. Jangan masukkan nama siswa.',
        'Pilih <strong>Buka Editor</strong> untuk mulai menulis sendiri, atau <strong>Buat Draf dengan AI</strong> dan tunggu sampai draf terbuka di Editor.'
      ], 'buat') +
      topik('Asisten RPP', [
        'Pilih <strong>Mulai Terpandu</strong>. Contoh: Kurikulum Merdeka, Matematika kelas 4 SD, Pecahan Senilai, 2 JP. Isi kondisi kelas serta alat dan media bila perlu, tanpa data pribadi siswa.',
        'Pilih <strong>Siapkan di Kolom Chat</strong>. Baca dan koreksi teksnya, lalu tekan <strong>Kirim</strong> untuk meminta rencana. Jika sudah punya instruksi, pilih <strong>Tulis Sendiri</strong>.',
        'Jika informasi penting belum lengkap, jawab pertanyaan singkat dari asisten. Jika rencana sudah bisa disusun, periksa asumsi dan <strong>Usulan tujuan pembelajaran</strong> bila ada. Usulan itu bukan capaian resmi dan bisa Anda koreksi lewat chat.',
        'Baca <strong>Ringkasan Rencana</strong>. Bila perlu, klik <strong>Ubah Rencana</strong> dan isi hanya yang ingin diubah. Contoh: isi <strong>Waktu baru (JP)</strong> dengan 3 untuk mengubah 2 JP menjadi 3 JP. Klik <strong>Perbarui Rencana</strong>.',
        'Periksa ringkasan hasil revisi. Draf baru dibuat setelah Anda menekan <strong>Setuju, Susun Draf</strong>. Tinjau draf di Editor. Untuk topik lain, pilih <strong>Percakapan baru</strong>.'
      ], 'asisten') +
      topik('Mulai dari CP: Peta Pembelajaran Saya', [
        'Di <strong>Asisten RPP → Mulai dari CP</strong>, pilih fase dan isi mata pelajaran serta elemen. Tempel teks Capaian Pembelajaran (CP) asli tanpa mengubahnya.',
        'Pilih <strong>Tambah TP Manual</strong> atau <strong>Usulkan TP dengan AI</strong>. Periksa tujuan dan kutipannya, lalu klik <strong>Setujui TP</strong> jika sudah sesuai.',
        'Klik <strong>Simpan ke Akun</strong> meskipun belum semua TP disetujui. Untuk melanjutkan, kembali ke <strong>Mulai dari CP</strong> dan klik <strong>Buka</strong> pada peta di daftar <strong>Peta Pembelajaran Saya</strong>. Penyimpanan ini tidak otomatis membuat ATP atau Modul Ajar.',
        'Setelah peta dibuka, cek nama peta dan jumlah TP yang disetujui. Klik <strong>Lanjutkan Tinjau TP</strong> untuk langsung menuju TP pertama yang belum disetujui. Jika belum ada TP, pilih <strong>Mulai Susun TP</strong>; jika semua sudah disetujui, pilih <strong>Lihat Semua TP</strong>.'
      ]) +
      topik('Menyusun Modul Ajar Tanpa AI', [
        'Pilih <strong>Susun Manual</strong>, isi data dasar, lalu pilih <strong>Buka Editor</strong> untuk mengisi bagian modul satu per satu. Di bagian atas aplikasi, gunakan <strong>Gaya Tampilan</strong> untuk memilih <strong>Standar</strong> atau <strong>Klasik</strong>. Pilihan ini berlaku di semua menu dan tersimpan di browser Anda.',
        'Klik <strong>Lihat Petunjuk</strong> di bawah judul bagian. Panduan mengikuti bagian yang sedang dibuka dan kurikulum (Kurikulum Merdeka atau K13). Petunjuk tidak masuk ke naskah atau hasil cetak, dan tidak mengisi bagian wajib.',
        'Buka <strong>Periksa Modul</strong> untuk melihat bagian wajib yang kosong dan penanda seperti [NAMA_SEKOLAH]. Klik temuan untuk membuka bagian tersebut. Pemeriksaan ini tidak menggunakan AI atau token.',
        'Jika ada yang terlewat, pengingat akan muncul sebentar. Jika belum diperbaiki, pengingat bisa muncul lagi setelah tiga menit. Pilih <strong>Buka bagian</strong> untuk memperbaiki, atau <strong>Tutup pengingat</strong> jika ingin melanjutkan pekerjaan.',
        'Pilih <strong>Mode Mengajar</strong> untuk melihat ringkasan tujuan, alat dan media, serta urutan kegiatan. Isi ringkasan diambil dari modul tanpa AI. Pilih tombol di ringkasan untuk membaca bagian lengkapnya.',
        'Saat memilih <strong>Kembali ke Editor</strong>, bagian yang tadi dikerjakan tetap terbuka. Dari Beranda, gunakan <strong>Lanjutkan dari bagian terakhir</strong> untuk kembali ke draf.'
      ]) +
      topik('Editor dan Pratinjau', [
        'Dari Beranda, klik <strong>Buka</strong> pada dokumen. Pilih bagian yang ingin diedit. Lihat status di dekat judul: tunggu sampai muncul <strong>Tersimpan pukul …</strong> sebelum menutup halaman. Jika muncul <strong>Belum tersimpan</strong>, tulisan masih ada di Editor. Periksa koneksi, lalu pilih <strong>Coba lagi</strong>.',
        'Untuk bantuan AI, tulis permintaan perubahan atau pilih <strong>Haluskan Bahasa</strong>. Bandingkan isi lama dan usulan sebelum menerima perubahan.',
        'Pilih <strong>Simpan versi</strong> jika ingin menyimpan titik pemulihan. Buka <strong>Riwayat Versi</strong> untuk melihat atau memulihkan versi yang tersedia.',
        'Periksa bagian wajib dan data resmi. Centang <strong>Sudah saya tinjau</strong>, lalu pilih <strong>Pratinjau</strong> dan cek tampilan akhir.',
        'Dengan akun aktif, pilih format <strong>PDF</strong>, <strong>Word</strong>, atau <strong>Google Docs</strong>, lalu tekan <strong>Unduh</strong>. Untuk berbagi, gunakan <strong>Kirim Email</strong> atau <strong>Salin</strong>.'
      ]) +
      topik('Artikel SINTA', [
        'Isi judul, penulis, afiliasi, dan data penelitian yang Anda miliki. Masukkan metode, hasil, dan rujukan berdasarkan sumber asli.',
        'Tekan <strong>Susun Naskah</strong>, lalu periksa hasil dan kutipannya di Editor. Sesuaikan format dengan petunjuk jurnal tujuan.',
        'Menu ini membantu menyiapkan naskah, bukan mengirim artikel ke jurnal atau menjamin artikel diterima.'
      ], 'sinta') +
      topik('Template', [
        'Lihat susunan bagian pada setiap template. Tanda bintang (*) berarti bagian itu wajib diisi.',
        'Saat membuat RPP dari formulir, pilih template yang sesuai dengan jenis dokumen dan kurikulum.',
        Demo ? 'Untuk membandingkan atau membuat template sendiri, masuk dengan akun aktif.' : 'Pilih <strong>Bandingkan</strong> untuk melihat perbedaan, <strong>Buat Template</strong> untuk memulai dari awal, atau <strong>Salin</strong> untuk membuat salinan template yang sudah ada. Gunakan <strong>Ubah</strong> atau <strong>Hapus</strong> jika tombolnya tersedia.'
      ], 'template') +
      (menu.indexOf('profil') >= 0 ? topik('Profil &amp; AI Saya', [
        'Lengkapi nama, sekolah, mata pelajaran, jenjang, kelas, dan fase, lalu tekan <strong>Simpan Profil</strong>. Data ini membantu mengisi informasi dasar saat membuat dokumen.',
        'Untuk mengganti foto, pilih <strong>Unggah / ganti foto</strong> dan gunakan file JPG atau PNG maksimal 2 MB. Pilih <strong>Hapus foto</strong> untuk menghapusnya.',
        'Jika jatah AI bersama habis, Anda bisa memakai kunci sendiri. Di bagian <strong>Kunci AI Pribadi</strong>, klik <strong>dapatkan kunci</strong> pada penyedia pilihan Anda: Gemini, Groq, atau Mistral. Tautan akan membuka situs penyedia. Kuota gratis, jika tersedia, mengikuti aturan penyedia.',
        'Masuk ke situs penyedia, pilih <strong>Create API Key</strong> (Buat Kunci API), lalu salin kuncinya. Kembali ke RPP Pintar, tempel kunci di kolom penyedia yang sama, tekan <strong>Simpan</strong>, lalu pilih <strong>Uji Koneksi</strong>. Jangan bagikan kunci lewat chat.',
        'Jika tersedia, pilih <strong>Hubungkan akun OpenRouter</strong>, masuk, lalu setujui izin. Pemakaian mengikuti kuota atau saldo akun OpenRouter Anda.'
      ], 'profil') : '') +
      (menu.indexOf('kritik') >= 0 ? topik('Kritik &amp; Saran', [
        'Pilih jenis masukan dan menu yang terkait. Jika ada masalah, jelaskan langkah yang Anda lakukan dan pesan yang muncul, tanpa menyertakan data rahasia.',
        'Anda boleh menjawab salah satu pertanyaan: apa yang membantu, atau bagian mana yang masih membingungkan? Ajakan setelah menyimpan Modul Ajar boleh dilewati.',
        Demo ? 'Isi penilaian jika ingin, lalu tekan <strong>Kirim</strong>. Pesan dikirim ke Admin sebagai Pengunjung Demo; jangan cantumkan data pribadi atau rahasia. Riwayat hanya ada selama sesi ini dan balasan Admin tidak muncul di Demo.' : 'Isi penilaian jika ingin, lalu tekan <strong>Kirim</strong>. Lihat status dan balasan Admin di riwayat pada halaman yang sama.'
      ], 'kritik') : '') +
      (menu.indexOf('admin') >= 0 ? topik('Admin', [
        'Klik <strong>Segarkan Data</strong> untuk memuat ulang tab Admin yang sedang dibuka, misalnya saat ada permintaan kode baru. Tombol ini tidak menghapus data atau cache server.',
        '<strong>Pengguna:</strong> lihat akun, masa akses, dan pemakaian AI. Aktifkan atau nonaktifkan akun dan ubah peran jika diperlukan.',
        '<strong>Kode Akses:</strong> permintaan guru muncul di bagian atas tabel. Pilih <strong>Masa</strong> dan kanal di kolom <strong>Kirim</strong>, lalu klik <strong>Buat Kode</strong> dan <strong>Kirim Kode</strong>. Pilihan awalnya <strong>WA (Fonnte)</strong>. Jika Fonnte gagal, klik <strong>Pakai Email</strong> untuk mengirim kode yang sama melalui Gmail Admin. Opsi <strong>Buat Kode Manual</strong> tetap tersedia.',
        '<strong>Jatah &amp; Fonnte:</strong> atur batas pemakaian AI dan pengaturan notifikasi WhatsApp.',
        '<strong>Penyedia AI:</strong> kelola penyedia, model, kunci, dan urutan prioritas. Tekan <strong>Uji</strong> untuk mengecek koneksi.',
        '<strong>Instruksi AI:</strong> pilih fungsi, uji instruksi dengan contoh, lalu simpan versi baru. Pulihkan versi lama jika perlu.',
        '<strong>Kritik &amp; Saran:</strong> baca masukan, tulis balasan, pilih status, lalu tekan <strong>Simpan</strong>. Unduh CSV jika perlu.',
        '<strong>Log:</strong> lihat waktu, akun, dan hasil aktivitas untuk membantu memeriksa masalah.'
      ], 'admin', false, 'ul') : '') +
      topik('Panduan, bantuan, dan keluar', [
        'Buka <strong>Panduan</strong> kapan saja dan tekan judul topik untuk membuka atau menutup langkahnya.',
        'Di bagian atas aplikasi, pilih <strong>Gaya Tampilan</strong> (Standar atau Klasik) dan <strong>Tema</strong> (Terang, Gelap, atau Senja). Keduanya bisa dipilih secara terpisah, termasuk di HP.',
        'Untuk menghubungi Admin, tekan tombol <strong>Chat Admin</strong> yang melayang di pojok bawah, lalu isi formulir yang muncul.',
        panduanGalat,
        'Sebelum menutup aplikasi, pastikan perubahan sudah tersimpan. Tekan ikon <strong>Keluar</strong> di kanan atas, terutama jika memakai perangkat bersama.'
      ]) + '<p class="kotak">Selalu periksa hasil AI sebelum dipakai. Jangan masukkan nama, nomor telepon, atau data pribadi siswa.</p></div>';
  }
};
