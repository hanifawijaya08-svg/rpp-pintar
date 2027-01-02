'use strict';
var DEMO = (function () {
  var dok, isi, profilDok, chat, kritik, n;
  var REK = ['Kondisi anak didik: sesuaikan dengan kemampuan awal, minat, gaya belajar, dan kebutuhan khusus.', 'Prasarana: pakai alat yang benar-benar tersedia, dengan cadangan tanpa listrik.', 'Bahasa: kalimat pendek dan contoh dari sekitar anak.'];
  var TPL = [{ id: 'T1', milikSaya: false, nama: 'Modul Ajar Kurikulum Merdeka', jenis: 'Modul Ajar', kurikulum: 'Kurikulum Merdeka', bagian: ['Identitas', 'Capaian dan Tujuan Pembelajaran', 'Kegiatan Pembelajaran', 'Asesmen', 'Refleksi'].map(function (x) { return { nama: x, wajib: true }; }) }];
  var CONTOH_ISI = ['<p>Sekolah: [NAMA_SEKOLAH]<br>Mata pelajaran: Matematika, Kelas 4 SD, 2 × 35 menit.</p>', '<p>Capaian: [CP/ATP_RESMI]</p><h3>Tujuan Pembelajaran</h3><ul><li>Murid dapat menunjukkan dua pecahan senilai dengan kertas lipat.</li></ul>',
    '<h3>Pendahuluan (10 menit)</h3><p>Salam, lalu bercerita tentang membagi martabak.</p><h3>Kegiatan Inti (50 menit)</h3><ul><li>Kelompok kecil melipat kertas menjadi 2, 4, dan 8 bagian.</li><li>Murid yang perlu bantuan didampingi, yang cepat mendapat soal tantangan.</li></ul><h3>Penutup (10 menit)</h3><p>Murid menyebutkan satu contoh pecahan senilai.</p>',
    '<p>Observasi saat melipat kertas dan tiga soal singkat.</p>', '<p>Apa yang mudah dan apa yang masih membingungkan hari ini?</p>'];
  function buat(id, judul, jenis, kur, bagian, html) {
    dok.unshift({ id: id, judul: judul, jenis: jenis, kurikulum: kur, status: 'Draf', diubah: new Date().toISOString(), versi: 1 });
    isi[id] = bagian.map(function (b, i) { return { id: id + '-' + i, bagian: b, konten: html[i] || '' }; });
  }
  function reset() {
    dok = []; isi = {}; profilDok = {}; chat = []; kritik = []; n = 0; ModulManual.resetDemo();
    TPL.length = 1;
    buat('d2', 'Contoh naskah artikel: Kertas Lipat untuk Pecahan', 'Artikel SINTA', 'APA 7', ['Abstrak dan Kata Kunci', 'Pendahuluan', 'Daftar Pustaka'], ['<p>Naskah contoh. Angka dan hasil diisi dari penelitian Anda.</p><p>Kata kunci: pecahan, media konkret, matematika SD</p>', '<p>[Perlu dikonfirmasi: latar belakang penelitian]</p>', '<p>[Perlu dikonfirmasi: daftar pustaka]</p>']);
    buat('d1', 'Modul Ajar Matematika Kelas 4 - Pecahan Senilai', 'Modul Ajar', 'Kurikulum Merdeka', TPL[0].bagian.map(function (b) { return b.nama; }), CONTOH_ISI);
    profilDok.d1 = { data: { prasarana: 'Kertas lipat.' } };
  }
  function periksa(id) {
    return isi[id].filter(function (x) { return /\[/.test(x.konten); }).map(function (x) { return { tingkat: 'peringatan', kode: 'p' + x.id, pesan: 'Ada penanda belum dilengkapi di "' + x.bagian + '".' }; });
  }
  function ambil(id) {
    var d = dok.filter(function (x) { return x.id === id; })[0];
    var profil = profilDok[id] || {};
    return Object.assign({}, d, { data: Object.assign({ rekomendasi: REK, asumsi: ['1 JP = 35 menit (standar SD).'], guru: 'Guru Contoh' }, profil.data), alokasi: profil.alokasi || 70,
      struktur: profil.struktur || (d.jenis === 'Modul Ajar' ? TPL[0].bagian : []), isi: JSON.parse(JSON.stringify(isi[id])), periksa: periksa(id) });
  }
  var J = { batas: 10, sisa: 10, terpakai: 0 };
  function imporLokal() { return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); }
  function petaLokal(aksi, d, ok) {
    var kunci = 'rpp_simulasi_peta';
    var peta = JSON.parse(sessionStorage.getItem(kunci) || '[]');
    var lama = peta.find(function (item) { return item.id === d.id; });
    function ringkas(item) {
      return { id: item.id, versi: item.versi, diubah: item.diubah, mapel: item.sumber.mapel, fase: item.sumber.fase, elemen: item.sumber.elemen,
        jumlahTp: item.daftar.length, disetujui: item.daftar.filter(function (tp) { return tp.disetujui; }).length };
    }
    if (aksi === 'cp.daftar') return ok(peta.map(ringkas));
    if (aksi === 'cp.ambil') return lama ? ok(lama) : { success: false, code: 'PETA_HILANG', message: 'Peta simulasi tidak ditemukan.' };
    if ((lama ? lama.versi : 0) !== d.versi) return { success: false, code: 'PETA_KONFLIK', message: 'Versi simulasi berubah. Buka peta lagi atau simpan sebagai salinan.' };
    var baru = Object.assign({}, d, { versi: d.versi + 1, diubah: new Date().toISOString() });
    sessionStorage.setItem(kunci, JSON.stringify([baru].concat(peta.filter(function (item) { return item.id !== d.id; }))));
    return ok(ringkas(baru));
  }
  function jalan(aksi, d) {
    var ok = function (x) { return { success: true, data: x }; };
    if (aksi === 'dok.daftar') return ok(dok.slice());
    if (aksi === 'tpl.daftar') return ok(TPL);
    if (aksi === 'tpl.simpan' && imporLokal() && !d.id) {
      TPL.push({ id: 'demo-tpl-' + (++n), milikSaya: true, nama: d.nama.trim(), jenis: d.jenis, kurikulum: d.kurikulum, bagian: d.bagian });
      return ok(TPL);
    }
    if (aksi === 'kritik.saya') return ok(kritik.slice());
    if (aksi === 'cp.usulkan' && imporLokal()) return PetaCp.simulasi(d);
    if (imporLokal() && ['cp.daftar', 'cp.ambil', 'cp.simpan'].indexOf(aksi) >= 0) return petaLokal(aksi, d, ok);
    if (aksi === 'dok.buat') {
      var template = TPL.find(function (item) { return item.id === d.templateId; });
      if (!template) return { success: false, message: 'Template tidak tersedia di demo.' };
      var data = d.data, idBaru = 'x' + (++n), menitJp = Number(data.menitJp) || ({ SD: 35, SMP: 40 }[data.jenjang] || 45);
      buat(idBaru, template.jenis + ' ' + data.mapel + ' Kelas ' + data.kelas + ' - ' + data.materi, template.jenis, template.kurikulum, template.bagian.map(function (bagian) { return bagian.nama; }), []);
      profilDok[idBaru] = { data: Object.assign({}, data, { asumsi: ['1 JP = ' + menitJp + ' menit.'] }), alokasi: (Number(data.jp) || 2) * menitJp, struktur: template.bagian };
      return ok({ id: idBaru });
    }
    if (aksi === 'dok.ambil') return isi[d.id] ? ok(ambil(d.id)) : { success: false, message: 'Dokumen tidak ditemukan.' };
    if (aksi === 'dok.simpan') {
      var dokumen = dok.find(function (item) { return item.id === d.id; });
      if (!dokumen) return { success: false, message: 'Dokumen tidak ditemukan.' };
      d.isi.forEach(function (ubah) { isi[d.id].forEach(function (bagian) { if (bagian.id === ubah.id) bagian.konten = bersih(ubah.konten); }); });
      if (d.judul !== undefined) dokumen.judul = d.judul;
      dokumen.status = 'Draf'; dokumen.diubah = new Date().toISOString();
      return ok({ diubah: dokumen.diubah, periksa: periksa(d.id) });
    }
    if (aksi === 'dok.setujui') { dok.forEach(function (x) { if (x.id === d.id) x.status = 'Selesai'; }); return ok(ambil(d.id)); }
    if (aksi === 'agen.riwayat') return ok({ sesi: 'demo', pesan: chat.slice() });
    if (aksi === 'agen.kirim') {
      if (d.sesi === 'baru') chat = [];
      var awal = { format: 'Modul Ajar', kurikulum: 'Kurikulum Merdeka', templateNama: TPL[0].nama, total: 70, menit: { pendahuluan: 10, inti: 50, penutup: 10 }, data: { jp: 2, kondisi: '28 siswa', prasarana: 'tanpa proyektor' }, asumsi: ['1 JP = 35 menit (standar SD).'], isian: ['[NAMA_SEKOLAH]', '[CP/ATP_RESMI]'], rekomendasi: REK };
      var sebelumnya = chat.filter(function (pesan) { return pesan.rencana; }).pop();
      var ubah = sebelumnya && /^Perbarui rencana terakhir:\n/.test(d.pesan);
      var rencana = ubah ? JSON.parse(JSON.stringify(sebelumnya.rencana)) : awal;
      if (ubah) {
        var waktu = /^Waktu baru: (\d{1,2}) JP\./m.exec(d.pesan), media = /^Alat & Media baru: (.+)$/m.exec(d.pesan);
        if (waktu && Number(waktu[1]) >= 1 && Number(waktu[1]) <= 20) {
          rencana.data.jp = Number(waktu[1]); rencana.total = rencana.data.jp * 35;
          var tepi = Math.round(rencana.total / 7);
          rencana.menit = { pendahuluan: tepi, inti: rencana.total - 2 * tepi, penutup: tepi };
        }
        if (media) rencana.data.prasarana = media[1].slice(0, 300);
      }
      chat.push({ pengirim: 'guru', pesan: d.pesan }, { pengirim: 'asisten', pesan: ubah ? 'Rencana contoh sudah diperbarui. Periksa perubahannya sebelum menyusun draf.' : 'Ini jawaban contoh yang sudah disiapkan. Di versi penuh, rencana mengikuti instruksi Anda.', rencana: rencana });
      return ok({ sesi: 'demo', pesan: chat.slice(), jatah: J });
    }
    if (aksi === 'draf.mulai') { var id = d.id || 'd1'; if (d.sesi) { id = 'x' + (++n); buat(id, 'Modul Ajar contoh - Pecahan Senilai', 'Modul Ajar', 'Kurikulum Merdeka', TPL[0].bagian.map(function (b) { return b.nama; }), CONTOH_ISI); } else if (isi[id]) { isi[id].forEach(function (bagian, indeks) { bagian.konten = CONTOH_ISI[indeks] || ''; }); } return ok({ id: id, kelompok: 0, jatah: J }); }
    return { success: false, message: 'Fitur ini memerlukan kode akses dari Admin.' };
  }
  return { reset: reset, jalan: jalan, imporLokal: imporLokal,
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
