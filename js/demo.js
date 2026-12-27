'use strict';
var DEMO = (function () {
  var dok, isi, chat, kritik, n;
  var REK = ['Kondisi anak didik: sesuaikan dengan kemampuan awal, minat, gaya belajar, dan kebutuhan khusus.', 'Prasarana: pakai alat yang benar-benar tersedia, dengan cadangan tanpa listrik.', 'Bahasa: kalimat pendek dan contoh dari sekitar anak.'];
  var TPL = [{ id: 'T1', milikSaya: false, nama: 'Modul Ajar Kurikulum Merdeka', jenis: 'Modul Ajar', kurikulum: 'Kurikulum Merdeka', bagian: ['Identitas', 'Capaian dan Tujuan Pembelajaran', 'Kegiatan Pembelajaran', 'Asesmen', 'Refleksi'].map(function (x) { return { nama: x, wajib: true }; }) }];
  var CONTOH_ISI = ['<p>Sekolah: [NAMA_SEKOLAH]<br>Mata pelajaran: Matematika, Kelas 4 SD, 2 × 35 menit.</p>', '<p>Capaian: [CP/ATP_RESMI]</p><ul><li>Murid dapat menunjukkan dua pecahan senilai dengan kertas lipat.</li></ul>',
    '<h3>Pendahuluan (10 menit)</h3><p>Salam, lalu bercerita tentang membagi martabak.</p><h3>Kegiatan Inti (50 menit)</h3><ul><li>Kelompok kecil melipat kertas menjadi 2, 4, dan 8 bagian.</li><li>Murid yang perlu bantuan didampingi, yang cepat mendapat soal tantangan.</li></ul><h3>Penutup (10 menit)</h3><p>Murid menyebutkan satu contoh pecahan senilai.</p>',
    '<p>Observasi saat melipat kertas dan tiga soal singkat.</p>', '<p>Apa yang mudah dan apa yang masih membingungkan hari ini?</p>'];
  function buat(id, judul, jenis, kur, bagian, html) {
    dok.unshift({ id: id, judul: judul, jenis: jenis, kurikulum: kur, status: 'Draf', diubah: new Date().toISOString(), versi: 1 });
    isi[id] = bagian.map(function (b, i) { return { id: id + '-' + i, bagian: b, konten: html[i] || '' }; });
  }
  function reset() {
    dok = []; isi = {}; chat = []; kritik = []; n = 0;
    buat('d2', 'Contoh naskah artikel: Kertas Lipat untuk Pecahan', 'Artikel SINTA', 'APA 7', ['Abstrak dan Kata Kunci', 'Pendahuluan', 'Daftar Pustaka'], ['<p>Naskah contoh. Angka dan hasil diisi dari penelitian Anda.</p><p>Kata kunci: pecahan, media konkret, matematika SD</p>', '<p>[Perlu dikonfirmasi: latar belakang penelitian]</p>', '<p>[Perlu dikonfirmasi: daftar pustaka]</p>']);
    buat('d1', 'Modul Ajar Matematika Kelas 4 - Pecahan Senilai', 'Modul Ajar', 'Kurikulum Merdeka', TPL[0].bagian.map(function (b) { return b.nama; }), CONTOH_ISI);
  }
  function periksa(id) {
    return isi[id].filter(function (x) { return /\[/.test(x.konten); }).map(function (x) { return { tingkat: 'peringatan', kode: 'p' + x.id, pesan: 'Ada penanda belum dilengkapi di "' + x.bagian + '".' }; });
  }
  function ambil(id) {
    var d = dok.filter(function (x) { return x.id === id; })[0];
    return Object.assign({}, d, { data: { rekomendasi: REK, asumsi: ['1 JP = 35 menit (standar SD).'], guru: 'Guru Contoh' }, alokasi: 70, isi: JSON.parse(JSON.stringify(isi[id])), periksa: periksa(id) });
  }
  var J = { batas: 10, sisa: 10, terpakai: 0 };
  function jalan(aksi, d) {
    var ok = function (x) { return { success: true, data: x }; };
    if (aksi === 'dok.daftar') return ok(dok.slice());
    if (aksi === 'tpl.daftar') return ok(TPL);
    if (aksi === 'kritik.saya') return ok(kritik.slice());
    if (aksi === 'dok.ambil') return ok(ambil(d.id));
    if (aksi === 'dok.simpan') { d.isi.forEach(function (u) { Object.keys(isi).forEach(function (k) { isi[k].forEach(function (x) { if (x.id === u.id) x.konten = u.konten; }); }); }); return ok({ periksa: periksa(d.id) }); }
    if (aksi === 'dok.setujui') { dok.forEach(function (x) { if (x.id === d.id) x.status = 'Selesai'; }); return ok(ambil(d.id)); }
    if (aksi === 'agen.riwayat') return ok({ sesi: 'demo', pesan: chat.slice() });
    if (aksi === 'agen.kirim') {
      chat.push({ pengirim: 'guru', pesan: d.pesan }, { pengirim: 'asisten', pesan: 'Ini jawaban contoh yang sudah disiapkan. Di versi penuh, rencana mengikuti instruksi Anda.', rencana: {
        format: 'Modul Ajar', kurikulum: 'Kurikulum Merdeka', templateNama: TPL[0].nama, total: 70, menit: { pendahuluan: 10, inti: 50, penutup: 10 }, data: { jp: 2, kondisi: '28 siswa', prasarana: 'tanpa proyektor' }, asumsi: ['1 JP = 35 menit (standar SD).'], isian: ['[NAMA_SEKOLAH]', '[CP/ATP_RESMI]'], rekomendasi: REK } });
      return ok({ sesi: 'demo', pesan: chat.slice(), jatah: J });
    }
    if (aksi === 'draf.mulai') { var id = 'd1'; if (d.sesi) { id = 'x' + (++n); buat(id, 'Modul Ajar contoh - Pecahan Senilai', 'Modul Ajar', 'Kurikulum Merdeka', TPL[0].bagian.map(function (b) { return b.nama; }), CONTOH_ISI); } return ok({ id: id, kelompok: 0, jatah: J }); }
    return { success: false, message: 'Fitur ini memerlukan kode akses dari Admin.' };
  }
  return { reset: reset, jalan: jalan,
    pencatatKritik: function () {
      var riwayat = kritik;
      return function (data) {
        if (riwayat !== kritik || !Demo) return [];
        riwayat.unshift({ jenis: data.jenis, menu: data.menu, pesan: data.pesan, nilai: data.nilai, status: 'Baru', dibuat: new Date().toISOString(), balasan: '' });
        return riwayat.slice();
      };
    },
    boot: function () { return { me: { id: 'demo', email: 'tamu@demo', nama: 'Tamu Demo', peran: 'Tamu Demo', aktif: true, sekolah: '', mapel: 'Matematika', jenjang: 'SD', kelas: '4', fase: 'B' }, jatah: J, dokumen: dok.slice() }; },
    sinta: function (form) { form.judul.value = 'Kertas Lipat untuk Pecahan (contoh)'; form.metode.value = 'Penelitian tindakan kelas (contoh).'; form.hasil.value = 'Diisi dari data Anda.'; }
  };
})();
