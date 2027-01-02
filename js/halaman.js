/* Halaman guru: beranda, buat, asisten, editor, pratinjau, sinta, template, profil, kritik. */
'use strict';
var STATUS_BADGE = { 'Draf': '', 'Selesai': 'sukses' };
function opsi(daftar, pilih) { return daftar.map(function (x) { return '<option' + (x === pilih ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
function muatTpl() { return S.tpl ? Promise.resolve(S.tpl) : API.panggil('tpl.daftar').then(function (t) { return (S.tpl = t); }); }
function segarDok() { return API.panggil('dok.daftar').then(function (d) { S.dok = d; App.simpanBoot(); return d; }); }
function kepala(judul, sub, kanan) { return '<div class="kepala-hal"><div><h1>' + judul + '</h1><p class="redup">' + sub + '</p></div><div class="baris">' + (kanan || '') + '</div></div>'; }

/* ---------- Beranda ---------- */
H.beranda = { render: function (el) {
  el.innerHTML = kepala('Beranda', 'Kelola dokumen RPP dan Modul Ajar Anda.', '<a class="tombol utama" href="#/buat">Buat dari Formulir</a><a class="tombol" href="#/asisten">Susun dengan Asisten RPP</a>') +
    '<section class="kartu baris antara" id="modul-pertama" aria-labelledby="judul-modul-pertama" hidden>' +
    '<div><h2 id="judul-modul-pertama">Mulai Modul Ajar Pertama</h2><p class="redup">Tulis sendiri dari template, atau minta AI menyiapkan draf untuk Anda tinjau.</p></div>' +
    '<div class="baris"><a class="tombol utama" href="#/buat/manual">Susun Manual</a><a class="tombol" href="#/buat/ai">Susun dengan AI</a></div></section>' +
    '<div id="lanjut-modul"></div>' +
    '<div class="kartu"><div class="saring"><div><label>Pencarian</label><input id="cari" placeholder="Cari judul dokumen…"></div><div><label>Jenis</label><select id="f-jenis"><option value="">Semua Jenis</option>' + opsi(['Modul Ajar', 'RPP', 'RPP 1 Lembar', 'Artikel SINTA']) +
    '</select></div><div><label>Kurikulum</label><select id="f-kur"><option value="">Semua Kurikulum</option>' + opsi(['Kurikulum Merdeka', 'K13', 'Kurikulum Sekolah', 'APA 7']) + '</select></div><div><label>Status</label><select id="f-status"><option value="">Semua Status</option>' + opsi(['Draf', 'Selesai']) + '</select></div></div></div>' +
    '<div id="daftar"><p class="redup">Memuat…</p></div><div class="baris kanan"><button class="tombol mini" id="b-csv">Unduh daftar (CSV)</button></div>';
  var saring = function () {
    var q = $('#cari', el).value.toLowerCase(), j = $('#f-jenis', el).value, k = $('#f-kur', el).value, s = $('#f-status', el).value;
    return (S.dok || []).filter(function (d) { return (!q || d.judul.toLowerCase().indexOf(q) >= 0) && (!j || d.jenis === j) && (!k || d.kurikulum === k) && (!s || d.status === s); });
  };
  var gambar = function () {
    if (!$('#daftar', el) || !S.dok) return;
    var mulaiModul = !Demo && S.me.peran === 'Guru' && S.dok.length === 0;
    $('#modul-pertama', el).hidden = !mulaiModul;
    var terakhir = ModulManual.baca(), draf = S.dok.find(function (d) { return d.id === terakhir.id && d.jenis === 'Modul Ajar' && d.status === 'Draf'; });
    $('#lanjut-modul', el).innerHTML = draf ? '<div class="kartu baris antara"><div><strong>Lanjutkan draf terakhir</strong><div class="redup">' + esc(draf.judul) + '</div></div><a class="tombol aksen" href="#/editor/' + esc(draf.id) + '">Lanjutkan dari bagian terakhir</a></div>' : '';
    var r = saring();
    $('#daftar', el).innerHTML = r.length ? '<div class="bungkus-tabel"><table class="tabel kartu-hp"><thead><tr><th>Judul</th><th>Jenis</th><th>Kurikulum</th><th>Status</th><th>Diubah</th><th>Aksi</th></tr></thead><tbody>' +
      r.map(function (d) { return '<tr data-id="' + esc(d.id) + '"><td><strong>' + esc(d.judul) + '</strong></td><td data-label="Jenis">' + esc(d.jenis) + '</td><td data-label="Kurikulum"><span class="badge">' + esc(d.kurikulum) + '</span></td><td data-label="Status"><span class="badge ' + (STATUS_BADGE[d.status] || '') + '">' + esc(d.status) + '</span></td><td data-label="Diubah">' + tgl(d.diubah) +
        '</td><td data-label="Aksi"><div class="baris aksi-dokumen"><a class="tombol mini aksen" href="#/editor/' + esc(d.id) + '" aria-label="Buka dokumen" title="Buka dokumen">' + ik('buka') + '<span>Buka</span></a><button class="tombol mini" data-a="dup" aria-label="Duplikat dokumen" title="Duplikat dokumen">' + ik('salin') + '<span>Duplikat</span></button><button class="tombol mini bahaya" data-a="hapus" aria-label="Hapus dokumen" title="Hapus dokumen">' + ik('hapus') + '<span>Hapus</span></button></div></td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="kosong">' + (S.dok.length ? 'Tidak ada dokumen yang cocok.' : mulaiModul ? 'Dokumen yang Anda buat akan muncul di sini.' : 'Belum ada dokumen. Mulai dengan Asisten RPP atau Buat dari Formulir.') + '</div>';
  };
  $$('.saring input,.saring select', el).forEach(function (x) { x.oninput = gambar; });
  $('#daftar', el).onclick = function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return; var id = b.closest('tr').dataset.id;
    if (b.dataset.a === 'dup') aksi(b, function () { return API.panggil('dok.duplikat', { id: id }).then(function (r) { S.dok = r.dokumen; App.simpanBoot(); gambar(); toast('Dokumen diduplikat.', 'sukses'); }); });
    else tanya('Hapus dokumen ini beserta riwayatnya? Tidak dapat dibatalkan.', 'Hapus').then(function (ya) { if (ya) aksi(b, function () { return API.panggil('dok.hapus', { id: id }).then(function (d) { S.dok = d; App.simpanBoot(); gambar(); }); }); });
  };
  $('#b-csv', el).onclick = function () {
    var sel = function (v) { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var baris = [['Judul', 'Jenis', 'Kurikulum', 'Status', 'Diubah']].concat(saring().map(function (d) { return [d.judul, d.jenis, d.kurikulum, d.status, tgl(d.diubah)]; }));
    unduhBlob(new Blob(['\ufeff' + baris.map(function (r) { return r.map(sel).join(','); }).join('\r\n')], { type: 'text/csv' }), 'daftar_dokumen.csv');
  };
  gambar(); if (!S.dok || S.dok.length === 0) segarDok().then(gambar).catch(function (e) { toast(e.message, 'error'); });
} };
function unduhBlob(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }

/* ---------- Susun draf (dipakai asisten, formulir, SINTA) ---------- */
function susunDraf(mulai, wadah) {
  var kotak = document.createElement('div'); kotak.className = 'kartu progres';
  kotak.innerHTML = logo('lompat') + '<div style="flex:1"><div id="p-teks">Menyiapkan draf…</div><div class="batang" style="margin-top:8px"><i style="width:4%"></i></div></div>';
  wadah.appendChild(kotak); kotak.scrollIntoView({ block: 'center' });
  return API.panggil('draf.mulai', mulai).then(function (m) {
    if (m.jatah) S.jatah = m.jatah;
    var i = 0, lanjut = function () {
      if (i >= m.kelompok) return m.id;
      $('#p-teks', kotak).textContent = 'Menyusun draf… (kelompok bagian ' + (i + 1) + ' dari ' + m.kelompok + ')';
      return API.panggil('draf.bagian', { id: m.id }).then(function (r) { if (r.jatah) S.jatah = r.jatah; i++; $('.batang i', kotak).style.width = (i / m.kelompok * 100) + '%'; return r.sisa ? lanjut() : m.id; });
    };
    return Promise.resolve(lanjut()).then(function (id) { S.dok = null; location.hash = '#/editor/' + id; });
  }).finally(function () { kotak.remove(); });
}

/* ---------- Buat dari formulir ---------- */
H.buat = { render: function (el, caraAwal) {
  el.innerHTML = kepala('Buat Dokumen', 'Pilih cara menyusun sebelum mengisi data dokumen.') +
    '<section class="kartu" aria-labelledby="judul-cara-susun"><h2 id="judul-cara-susun">1. Pilih cara menyusun</h2><div class="grid2 cara-susun">' +
    '<button type="button" class="pilihan-susun" data-cara-susun="manual" aria-pressed="false" aria-controls="data-dokumen"><strong>Susun Manual</strong><span>Mulai dari template kosong dan tulis sendiri tanpa AI.</span></button>' +
    '<button type="button" class="pilihan-susun" data-cara-susun="ai" aria-pressed="false" aria-controls="data-dokumen"><strong>Susun dengan AI</strong><span>Isi data dokumen dan minta AI menyiapkan draf untuk Anda tinjau.</span></button>' +
    '</div></section><section class="kartu data-dokumen" id="data-dokumen" aria-labelledby="judul-data-dokumen" hidden><h2 id="judul-data-dokumen" tabindex="-1">2. Isi data dokumen</h2><div id="isi-data-dokumen" aria-busy="true"><p class="redup" role="status">Memuat template…</p></div></section>';
  var cara = '', panelData = $('#data-dokumen', el), isiData = $('#isi-data-dokumen', el), pilihan = $$('[data-cara-susun]', el);
  function terapkanCara() {
    var tambahan = $('#tambahan-dokumen', el);
    if (!tambahan) return;
    tambahan.open = cara === 'ai';
    $('#buat-lanjut', el).textContent = cara === 'ai' ? 'Buat Draf dengan AI' : 'Buka Editor';
  }
  pilihan.forEach(function (tombol) {
    tombol.onclick = function () {
      if (cara !== tombol.dataset.caraSusun) {
        cara = tombol.dataset.caraSusun;
        pilihan.forEach(function (item) { item.setAttribute('aria-pressed', String(item === tombol)); });
        terapkanCara();
      }
      panelData.hidden = false;
      $('#judul-data-dokumen', el).focus();
    };
  });
  var pintasan = pilihan.find(function (tombol) { return tombol.dataset.caraSusun === caraAwal; });
  if (pintasan) pintasan.onclick();
  muatTpl().then(function (tpl) {
    if (!el.isConnected) return;
    var me = S.me;
    isiData.innerHTML = '<form id="f-buat"><div class="grid2"><div class="medan"><label for="j">Jenis</label><select id="j">' + opsi(['Modul Ajar', 'RPP', 'RPP 1 Lembar']) + '</select></div>' +
      '<div class="medan"><label for="k">Kurikulum</label><select id="k">' + opsi(['Kurikulum Merdeka', 'K13', 'Kurikulum Sekolah']) + '</select></div></div><div class="medan"><label for="t">Template</label><select name="templateId" id="t" required></select></div>' +
      '<div class="grid2"><div class="medan"><label for="buat-mapel">Mata pelajaran</label><input id="buat-mapel" name="mapel" value="' + esc(me.mapel) + '" required></div><div class="medan"><label for="buat-materi">Materi pokok</label><input id="buat-materi" name="materi" required></div></div>' +
      '<details id="tambahan-dokumen" class="tambahan-dokumen"><summary>Data tambahan (opsional)</summary><div class="grid2"><div class="medan"><label for="buat-jenjang">Jenjang</label><select id="buat-jenjang" name="jenjang">' + opsi(['SD', 'SMP', 'SMA', 'SMK'], me.jenjang) + '</select></div><div class="medan"><label for="buat-kelas">Kelas</label><input id="buat-kelas" name="kelas" value="' + esc(me.kelas) + '"></div>' +
      '<div class="medan"><label for="buat-fase">Fase</label><input id="buat-fase" name="fase" value="' + esc(me.fase) + '"></div><div class="medan"><label for="buat-jp">Jumlah JP</label><input id="buat-jp" name="jp" type="number" min="1" max="20" value="2"></div>' +
      '<div class="medan"><label for="buat-menit">Menit per JP (kosong = standar jenjang)</label><input id="buat-menit" name="menitJp" type="number" min="20" max="60"></div><div class="medan"><label for="buat-tahun">Tahun ajaran</label><input id="buat-tahun" name="tahunAjaran" placeholder="2026/2027"></div></div>' +
      '<div class="medan"><label for="buat-capaian">Capaian pembelajaran / KI-KD (tempel dari dokumen resmi)</label><textarea id="buat-capaian" name="capaian"></textarea></div><div class="medan"><label for="buat-tujuan">Tujuan pembelajaran</label><textarea id="buat-tujuan" name="tujuan"></textarea></div>' +
      '<div class="kotak">Perhatikan kondisi anak didik, prasarana yang benar-benar tersedia, dan bahasa yang mudah dimengerti sesuai jenjang.</div>' +
      '<div class="grid2"><div class="medan"><label for="buat-kondisi">Kondisi anak didik (tanpa nama siswa)</label><textarea id="buat-kondisi" name="kondisi"></textarea></div><div class="medan"><label for="buat-prasarana">Prasarana</label><textarea id="buat-prasarana" name="prasarana"></textarea></div></div></details>' +
      '<div class="baris kanan"><button class="tombol utama" id="buat-lanjut" type="submit">Buka Editor</button></div></form><div id="progres"></div>';
    var isiTpl = function () {
      var r = tpl.filter(function (t) { return t.jenis === $('#j', el).value && t.kurikulum === $('#k', el).value; });
      $('#t', el).innerHTML = r.length ? r.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.nama) + '</option>'; }).join('') : '<option value="">Tidak ada template yang cocok</option>';
    };
    $('#j', el).onchange = $('#k', el).onchange = isiTpl; isiTpl(); terapkanCara();
    var form = $('#f-buat', el), tombolLanjut = $('#buat-lanjut', el);
    form.addEventListener('invalid', function (e) {
      var tambahan = e.target.closest('details'); if (tambahan) tambahan.open = true;
    }, true);
    form.onsubmit = function (e) {
      e.preventDefault();
      if (!cara || tombolLanjut.disabled) return;
      var d = Object.fromEntries(new FormData(form)), gunakanAi = cara === 'ai';
      d.sekolah = me.sekolah; d.guru = me.nama;
      pilihan.forEach(function (item) { item.disabled = true; });
      aksi(tombolLanjut, function () {
        return API.panggil('dok.buat', { templateId: d.templateId, data: d }).then(function (r) {
          S.dok = null;
          if (!el.isConnected) return;
          if (gunakanAi) return susunDraf({ id: r.id }, $('#progres', el)).catch(function (er) { if (el.isConnected) location.hash = '#/editor/' + r.id; throw er; });
          location.hash = '#/editor/' + r.id;
        });
      }).finally(function () { pilihan.forEach(function (item) { item.disabled = false; }); });
    };
  }).catch(function (e) {
    isiData.innerHTML = '<p role="alert">Template tidak dapat dimuat. Muat ulang halaman untuk mencoba lagi.</p>';
    toast(e.message, 'error');
  }).finally(function () { isiData.removeAttribute('aria-busy'); });
} };

/* ---------- Asisten RPP ---------- */
var CONTOH = [
  ['Modul Ajar', 'Buatkan Modul Ajar Kurikulum Merdeka Matematika Kelas 4 SD materi Pecahan Senilai, 2 JP. Kondisi kelas: 28 siswa, kemampuan beragam. Tanpa proyektor.'],
  ['RPP 1 Lembar', 'Buatkan RPP 1 lembar Bahasa Indonesia Kelas 7 SMP materi Teks Deskripsi, 2 JP.'],
  ['RPP K13', 'Buatkan RPP K13 IPA Kelas 8 SMP materi Sistem Pencernaan, 3 JP.'],
  ['Ubah RPP', 'Saya ingin mengubah durasi menjadi 3 JP dan memakai metode diskusi kelompok.'],
  ['Audit RPP', 'Tolong audit RPP berikut, cek keselarasan tujuan, kegiatan, dan asesmen:\n\n(tempel RPP di sini)']
];
function kartuRencana(r, tombol, dokId, perubahan, revisi) {
  var b = [['Mata pelajaran', r.data.mapel], ['Kelas / Jenjang', [r.data.kelas, r.data.jenjang].filter(Boolean).join(' / ') || 'Belum disebut'], ['Materi pokok', r.data.materi],
    [r.data.tujuan ? 'Tujuan pembelajaran' : 'Usulan tujuan pembelajaran', r.data.tujuan || r.tujuanUsulan || 'Belum ada'],
    ['Format', r.format], ['Kurikulum', r.kurikulum], ['Template', r.templateNama], ['JP dan total menit', r.data.jp + ' JP (' + r.total + ' menit)'],
    ['Pendahuluan / Inti / Penutup', r.menit.pendahuluan + ' / ' + r.menit.inti + ' / ' + r.menit.penutup + ' menit'], ['Kondisi kelas', r.data.kondisi || 'Belum disebut'], ['Alat & Media', r.data.prasarana || 'Belum disebut'],
    ['Asumsi', r.asumsi.join(' ') || '-'], ['Isian yang belum ada', r.isian.join(', ') || '-']];
  return '<div class="rencana"><h3 tabindex="-1">Ringkasan Rencana</h3>' + (perubahan ? '<p class="kotak" role="status">' + esc(perubahan) + '</p>' : '') + '<dl>' + b.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' +
    '<div class="kotak"><strong>Rekomendasi Pendampingan</strong><ul>' + r.rekomendasi.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
    (dokId ? '<a class="tombol" href="#/editor/' + esc(dokId) + '">Buka draf</a>' : tombol ? revisi ? kartuRevisiRencana(r, revisi) :
      '<div class="baris"><button class="tombol utama" type="button" data-a="setuju">Setuju, Susun Draf</button><button class="tombol" type="button" data-a="ubah">Ubah Rencana</button></div>' : '') + '</div>';
}
function kartuRevisiRencana(r, revisi) {
  return '<form id="f-revisi-rencana" aria-labelledby="judul-revisi-rencana"><h4 id="judul-revisi-rencana">Apa yang ingin diubah?</h4>' +
    '<p class="redup">Isi yang ingin diubah saja. Jika dibiarkan kosong, bagian itu tetap. Memperbarui rencana belum membuat draf.</p>' +
    '<div class="grid2"><div class="medan"><label for="revisi-jp">Waktu baru (JP)</label><p id="revisi-jp-lama" class="kecil redup">Saat ini: ' + esc(r.data.jp) + ' JP</p>' +
    '<input id="revisi-jp" name="jp" type="number" min="1" max="20" value="' + esc(revisi.jp) + '" aria-describedby="revisi-jp-lama" placeholder="Contoh: 3"></div>' +
    '<div class="medan"><label for="revisi-media">Alat &amp; Media baru</label><p id="revisi-media-lama" class="kecil redup">Saat ini: ' + esc(r.data.prasarana || 'Belum disebut') + '</p>' +
    '<textarea id="revisi-media" name="prasarana" maxlength="300" aria-describedby="revisi-media-lama" placeholder="Contoh: kertas lipat, tanpa proyektor">' + esc(revisi.prasarana) + '</textarea></div></div>' +
    '<div class="baris"><button class="tombol utama" type="submit">Perbarui Rencana</button><button class="tombol" type="button" data-a="batal-revisi">Batal</button></div>' +
    '<p class="kecil redup">Untuk perubahan lain, tuliskan permintaan Anda di kolom chat.</p></form>';
}
function teksRevisiRencana(lama, revisi) {
  var jp = Number(revisi.jp), media = revisi.prasarana.trim().replace(/\s+/g, ' '), baris = [];
  if (Number.isInteger(jp) && jp >= 1 && jp <= 20 && jp !== Number(lama.data.jp)) baris.push('Waktu baru: ' + jp + ' JP. Sesuaikan menit setiap tahap.');
  if (media && media !== String(lama.data.prasarana || '').trim().replace(/\s+/g, ' ')) baris.push('Alat & Media baru: ' + media);
  return baris.length ? ['Perbarui rencana terakhir:', ...baris, 'Pertahankan rincian lain yang tidak perlu berubah. Tampilkan ringkasan rencana yang baru.'].join('\n') : '';
}
function perubahanRencana(lama, baru, dariFormulir) {
  if (!lama) return '';
  var bagian = [], mediaLama = lama.data.prasarana || 'Belum disebut', mediaBaru = baru.data.prasarana || 'Belum disebut';
  if (Number(lama.data.jp) !== Number(baru.data.jp)) bagian.push('Waktu: ' + lama.data.jp + ' JP → ' + baru.data.jp + ' JP');
  if (mediaLama !== mediaBaru) bagian.push('Alat & Media: ' + mediaLama + ' → ' + mediaBaru);
  return bagian.length ? 'Perubahan dari rencana sebelumnya: ' + bagian.join(' · ') : dariFormulir ? 'Waktu dan Alat & Media belum berubah. Periksa ringkasan sebelum menyetujui.' : '';
}
function teksAsistenTerpandu(data) {
  var rapikan = function (nilai) { return String(nilai || '').trim().replace(/\s+/g, ' '); };
  var mapel = rapikan(data.mapel), kelas = rapikan(data.kelas), materi = rapikan(data.materi), jp = Number(data.jp);
  if (!mapel || !kelas || !materi || !Number.isInteger(jp) || jp < 1 || jp > 20) return '';
  var k13 = data.kurikulum === 'K13';
  var baris = [k13 ? 'Bantu saya menyusun RPP Kurikulum 2013 (K13).' : 'Bantu saya menyusun Modul Ajar Kurikulum Merdeka.',
    'Mata pelajaran: ' + mapel, 'Jenjang dan kelas: ' + data.jenjang + ', kelas ' + kelas, 'Materi pokok: ' + materi, 'Alokasi waktu: ' + jp + ' JP'];
  var kondisi = rapikan(data.kondisi), prasarana = rapikan(data.prasarana);
  if (kondisi) baris.push('Kondisi kelas: ' + kondisi);
  if (prasarana) baris.push('Alat dan prasarana: ' + prasarana);
  return baris.join('\n');
}
H.asisten = { sesi: null, render: function (el, halaman) {
  var petaCpTersedia = !Demo || DEMO.imporLokal();
  if (halaman === 'cp' && petaCpTersedia) return PetaCp.render(el);
  el.classList.add('layar-asisten');
  var profil = S.me || {};
  el.innerHTML = '<div class="obrolan"><div class="baris antara"><h1>Asisten RPP</h1><span class="badge biru" id="sisa"></span></div>' +
    '<div class="kartu"><h2>Bagaimana Anda ingin memulai?</h2><p class="redup">Gunakan formulir singkat atau langsung tulis instruksi Anda.</p><div class="baris">' +
    '<button class="tombol utama" type="button" id="b-asisten-terpandu" aria-expanded="false" aria-controls="panel-asisten-terpandu">Mulai Terpandu</button>' +
    '<button class="tombol" type="button" id="b-asisten-tulis">Tulis Sendiri</button>' +
    (petaCpTersedia ? '<a class="tombol" href="#/asisten/cp">Mulai dari CP</a>' : '') + '</div></div>' +
    '<section class="kartu" id="panel-asisten-terpandu" aria-labelledby="judul-asisten-terpandu" hidden><h2 id="judul-asisten-terpandu">Siapkan Instruksi</h2>' +
    '<p class="redup">Isi data berikut. Instruksi bisa dikoreksi dan baru dikirim ke AI saat Anda menekan <strong>Kirim</strong> di kolom chat.</p>' +
    '<form id="f-asisten-terpandu"><div class="grid2"><div class="medan"><label for="terpandu-kurikulum">Kurikulum</label><select id="terpandu-kurikulum" name="kurikulum">' + opsi(['Kurikulum Merdeka', 'K13']) + '</select></div>' +
    '<div class="medan"><label for="terpandu-jenjang">Jenjang</label><select id="terpandu-jenjang" name="jenjang">' + opsi(['SD', 'SMP', 'SMA', 'SMK'], profil.jenjang) + '</select></div>' +
    '<div class="medan"><label for="terpandu-mapel">Mata pelajaran</label><input id="terpandu-mapel" name="mapel" maxlength="100" value="' + esc(profil.mapel) + '" required></div>' +
    '<div class="medan"><label for="terpandu-kelas">Kelas</label><input id="terpandu-kelas" name="kelas" maxlength="30" value="' + esc(profil.kelas) + '" required></div>' +
    '<div class="medan"><label for="terpandu-materi">Materi pokok</label><input id="terpandu-materi" name="materi" maxlength="200" required></div>' +
    '<div class="medan"><label for="terpandu-jp">Jumlah jam pelajaran (JP)</label><input id="terpandu-jp" name="jp" type="number" min="1" max="20" value="2" required></div>' +
    '<div class="medan"><label for="terpandu-kondisi">Kondisi kelas (opsional)</label><textarea id="terpandu-kondisi" name="kondisi" maxlength="300" aria-describedby="terpandu-privasi"></textarea><small id="terpandu-privasi" class="redup">Cukup gambaran umum. Jangan tulis nama atau data pribadi siswa.</small></div>' +
    '<div class="medan"><label for="terpandu-prasarana">Alat dan prasarana (opsional)</label><textarea id="terpandu-prasarana" name="prasarana" maxlength="300" placeholder="Contoh: kertas lipat, tanpa proyektor"></textarea></div></div>' +
    '<div class="baris kanan"><button class="tombol utama" type="submit">Siapkan di Kolom Chat</button></div></form></section>' +
    '<div class="baris"><span class="redup kecil">Contoh instruksi:</span>' +
    CONTOH.map(function (c, i) { return '<button class="chip" data-c="' + i + '">' + c[0] + '</button>'; }).join('') + '<button class="chip" data-baru>+ Percakapan baru</button></div><div id="pesan" style="display:flex;flex-direction:column;gap:12px"></div></div>' +
    '<div class="kirim-bawah"><form id="f-chat"><textarea id="teks" rows="3" aria-label="Instruksi untuk Asisten RPP" placeholder="Tulis instruksi: mapel, kelas, materi, JP, kondisi kelas…" maxlength="12000"></textarea><button class="tombol utama">Kirim</button></form></div>';
  var pesan = [], self = this, revisi = null, menunggu = true;
  var panelTerpandu = $('#panel-asisten-terpandu', el), tombolTerpandu = $('#b-asisten-terpandu', el), kolomChat = $('#teks', el);
  var tinggiOtomatis = '', tinggiManual = 0;
  function ukurChat(reset) {
    var tinggi = kolomChat.style.height, posisi = kolomChat.scrollTop;
    if (reset) tinggiManual = 0;
    else if (tinggi && tinggi !== tinggiOtomatis) tinggiManual = parseFloat(tinggi) || 0;
    kolomChat.style.overflowY = 'hidden';
    kolomChat.style.height = '0px';
    var batas = kolomChat.offsetHeight - kolomChat.clientHeight;
    tinggiOtomatis = Math.max(kolomChat.scrollHeight + batas, tinggiManual) + 'px';
    kolomChat.style.height = tinggiOtomatis;
    kolomChat.style.overflowY = '';
    kolomChat.scrollTop = reset ? 0 : posisi;
  }
  kolomChat.oninput = function () { ukurChat(false); };
  function bukaTerpandu(buka) {
    panelTerpandu.hidden = !buka;
    tombolTerpandu.setAttribute('aria-expanded', String(buka));
  }
  tombolTerpandu.onclick = function () {
    bukaTerpandu(panelTerpandu.hidden);
    if (!panelTerpandu.hidden) $('#terpandu-kurikulum', el).focus();
  };
  $('#b-asisten-tulis', el).onclick = function () { bukaTerpandu(false); kolomChat.focus(); };
  $('#f-asisten-terpandu', el).onsubmit = function (e) {
    e.preventDefault();
    var teks = teksAsistenTerpandu(Object.fromEntries(new FormData(e.target)));
    if (!teks) return toast('Isi mata pelajaran, kelas, materi pokok, dan jumlah JP antara 1–20.', 'error');
    var isiAwal = kolomChat.value;
    var ganti = function () {
      if (!el.isConnected || kolomChat.value !== isiAwal) return;
      kolomChat.value = teks;
      ukurChat(false);
      bukaTerpandu(false);
      kolomChat.focus();
      toast('Instruksi siap. Periksa atau ubah dulu sebelum menekan Kirim.');
    };
    if (isiAwal.trim() && isiAwal !== teks) return tanya('Ganti teks yang belum dikirim dengan instruksi dari formulir?', 'Ganti Teks').then(function (ya) { if (ya) ganti(); });
    ganti();
  };
  var gambar = function () {
    if (S.jatah) $('#sisa', el).textContent = 'Sisa jatah AI bersama: ' + S.jatah.sisa + ' / ' + S.jatah.batas;
    var sebelumnya = null;
    $('#pesan', el).innerHTML = pesan.length ? pesan.map(function (p, i) {
      var kartu = '';
      if (p.rencana) {
        var dariFormulir = i > 0 && /^Perbarui rencana terakhir:/.test(pesan[i - 1].pesan);
        kartu = kartuRencana(p.rencana, !menunggu && i === pesan.length - 1, p.dokumenId, perubahanRencana(sebelumnya, p.rencana, dariFormulir), revisi);
        sebelumnya = p.rencana;
      }
      return '<div class="gelembung ' + (p.pengirim === 'guru' ? 'guru' : '') + '"><div class="kecil redup">' + (p.pengirim === 'guru' ? 'Anda' : 'Asisten RPP') + '</div>' + esc(p.pesan) + kartu + '</div>';
    }).join('') : '<div class="gelembung">Halo. Tuliskan RPP atau Modul Ajar yang Anda perlukan. Sebutkan juga kondisi anak didik dan prasarana di kelas, tanpa nama siswa. Draf baru saya susun setelah Anda menyetujui rencananya.</div>';
    var formulirRevisi = $('#f-revisi-rencana', el);
    if (formulirRevisi) formulirRevisi.onsubmit = function (e) {
      e.preventDefault();
      if (menunggu) return;
      revisi = Object.fromEntries(new FormData(formulirRevisi));
      var teks = teksRevisiRencana(pesan[pesan.length - 1].rencana, revisi);
      if (!teks) return toast('Isi waktu baru atau alat dan media yang berbeda dari rencana saat ini.', 'error');
      return kirimInstruksi(e.submitter, teks, true);
    };
  };
  function kirimInstruksi(tombol, teks, dariRevisi) {
    if (!teks || menunggu) return;
    menunggu = true;
    var drafDikirim = kolomChat.value;
    return aksi(tombol, function () {
      pesan.push({ pengirim: 'guru', pesan: teks }, { pengirim: 'asisten', pesan: dariRevisi ? 'Sedang memperbarui rencana…' : 'Sedang membaca instruksi Anda…' });
      gambar();
      return API.panggil('agen.kirim', { sesi: self.sesi, pesan: teks }).then(function (h) {
        if (!el.isConnected) return;
        self.sesi = h.sesi; pesan = h.pesan; S.jatah = h.jatah; revisi = null; menunggu = false;
        if (!dariRevisi && kolomChat.value === drafDikirim) { kolomChat.value = ''; ukurChat(true); }
        gambar();
        var judul = $$('#pesan .rencana h3', el).pop();
        if (dariRevisi && pesan.length && pesan[pesan.length - 1].rencana && judul) judul.focus();
        else window.scrollTo(0, document.body.scrollHeight);
      }, function (er) {
        pesan.splice(-2); menunggu = false;
        if (el.isConnected) { gambar(); if (dariRevisi) $('#revisi-jp', el).focus(); }
        throw er;
      });
    });
  }
  gambar();
  API.panggil('agen.riwayat', { sesi: this.sesi }).then(function (h) {
    if (!el.isConnected) return;
    self.sesi = h.sesi; pesan = h.pesan;
  }).catch(function (e) { if (el.isConnected) toast(e.message, 'error'); }).finally(function () {
    menunggu = false; if (el.isConnected) gambar();
  });
  el.onclick = function (e) {
    var c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]');
    if (c) { kolomChat.value = CONTOH[c.dataset.c][1]; ukurChat(false); kolomChat.focus(); }
    if (menunggu) return;
    if (e.target.closest('[data-baru]')) { self.sesi = 'baru'; pesan = []; revisi = null; gambar(); }
    if (a && a.dataset.a === 'ubah') { revisi = { jp: '', prasarana: '' }; gambar(); $('#revisi-jp', el).focus(); }
    if (a && a.dataset.a === 'batal-revisi') { revisi = null; gambar(); $('[data-a="ubah"]', el).focus(); }
    if (a && a.dataset.a === 'setuju' && !revisi) {
      menunggu = true;
      return aksi(a, function () { return susunDraf({ sesi: self.sesi }, $('#pesan', el)).finally(function () { menunggu = false; }); });
    }
  };
  $('#f-chat', el).onsubmit = function (e) {
    e.preventDefault();
    return kirimInstruksi(e.submitter, kolomChat.value.trim(), false);
  };
} };

/* ---------- Editor ---------- */
function petunjukBagian(jenis, kurikulum, nama) {
  if (!['Modul Ajar', 'RPP', 'RPP 1 Lembar'].includes(jenis)) return '';
  var k13 = kurikulum === 'K13';
  if (!k13 && kurikulum !== 'Kurikulum Merdeka') return '';
  var judul = nama.toLowerCase();
  if (/\bidentitas\b/.test(judul)) return k13 ?
    'Tulis sekolah, mata pelajaran, kelas atau semester, materi pokok, dan alokasi waktu.' :
    'Tulis mata pelajaran, fase atau kelas, topik, dan alokasi waktu. Catat kondisi belajar murid yang perlu diperhatikan.';
  if (k13 && /\b(kompetensi inti|kompetensi dasar|indikator|ki|kd|ipk)\b/.test(judul)) return /\btujuan\b/.test(judul) ?
    'Ambil KD dari silabus. Rumuskan indikator, lalu tulis kemampuan yang dapat ditunjukkan murid setelah belajar.' :
    'Cek KI dan KD pada silabus, lalu jabarkan KD yang dipilih menjadi indikator yang dapat diamati.';
  if (/\b(tujuan|capaian|cp|atp)\b/.test(judul)) return k13 ?
    'Lihat KD dan indikator yang dipilih. Tuliskan kemampuan yang dapat ditunjukkan murid setelah belajar.' :
    'Rujuk Capaian Pembelajaran sesuai fase, lalu pilih tujuan dari Alur Tujuan Pembelajaran. Tulis hasil belajar yang dapat diamati.';
  if (/\b(refleksi|tindak lanjut|remedial|pengayaan)\b/.test(judul)) return k13 ?
    'Gunakan hasil penilaian untuk memilih kompetensi yang perlu dilatih ulang dan menyiapkan pengayaan bagi murid yang sudah menguasainya.' :
    'Catat kegiatan yang berhasil, kesulitan murid, dan langkah berikutnya: bantuan, latihan ulang, atau pengayaan.';
  if (/\b(asesmen|penilaian|evaluasi)\b/.test(judul)) return k13 ?
    'Pilih bukti yang sesuai dengan indikator. Siapkan teknik penilaian, instrumen, dan pedoman penskoran.' :
    'Tentukan bukti dan kriteria ketercapaian tujuan. Rencanakan cek awal, umpan balik selama belajar, dan cek hasil di akhir.';
  if (/\b(langkah|kegiatan|skenario)\b/.test(judul)) return k13 ?
    'Susun pendahuluan, inti, dan penutup. Tentukan durasi serta kegiatan yang membantu murid mencapai indikator.' :
    'Rancang kegiatan agar murid memahami, mengaplikasikan, dan merefleksikan materi. Sesuaikan waktu dengan kondisi kelas.';
  if (/\b(materi|media|alat|bahan|sarana|prasarana|sumber belajar)\b/.test(judul)) return 'Pilih materi, alat, dan sumber belajar yang membantu murid mencapai tujuan dan benar-benar tersedia di kelas.';
  return 'Isi bagian ini sesuai format sekolah. Gunakan informasi yang relevan dengan tujuan dan kondisi kelas.';
}
H.editor = { keluar: null, render: function (el, id) {
  el.innerHTML = '<p class="redup">Memuat dokumen…</p>';
  var dok, aktif = 0, kotor = {}, judulKotor = null, timer, tab = 'periksa', temuanAi = [], antre, gagalSimpan = false, self = this;
  var cadangan = 'rpp_draf_' + id, cadanganTerakhir;
  var temuanModul = [], riwayatIngat = new Map(), timerIngat, timerRedup, timerTutup, targetIngat;
  function pilihBagian(indeks, fokus) {
    aktif = indeks; tampilBagian();
    if (dok.jenis === 'Modul Ajar') ModulManual.catat(dok, dok.isi[aktif]);
    if (fokus) $('#konten', el).focus();
  }
  function tutupIngat() {
    clearTimeout(timerRedup); clearTimeout(timerTutup);
    var kotak = $('#ingat-modul', el);
    if (!kotak) return;
    kotak.hidden = true; kotak.classList.remove('meredup'); targetIngat = null;
    $('#pesan-akses-modul', el).textContent = '';
  }
  function redupkanIngat() {
    clearTimeout(timerRedup); clearTimeout(timerTutup);
    var kotak = $('#ingat-modul', el);
    kotak.classList.remove('meredup');
    if (kotak.hidden || kotak.matches(':hover') || kotak.contains(document.activeElement)) return;
    timerRedup = setTimeout(function () {
      kotak.classList.add('meredup'); timerTutup = setTimeout(function () { tutupIngat(); jadwalIngat(); }, 500);
    }, 7500);
  }
  function jadwalIngat() {
    clearTimeout(timerIngat);
    var daftar = $('#periksa-modul', el), kotak = $('#ingat-modul', el);
    if (!daftar || !el.isConnected || daftar.open || $('#editor-modul', el).hidden || !kotak.hidden || !temuanModul.length ||
      !dok.isi.some(function (bagian) { return polos(bagian.konten); })) return;
    var temuan = temuanModul[0], lama = riwayatIngat.get(temuan.id);
    if (lama && (lama.tutup || lama.jumlah >= 2)) return;
    timerIngat = setTimeout(function () {
      targetIngat = temuan;
      riwayatIngat.set(temuan.id, { jumlah: lama ? lama.jumlah + 1 : 1, waktu: Date.now() });
      var pesan = temuanModul.length + ' bagian perlu diperiksa. ' + temuan.bagian + ': ' + temuan.pesan;
      $('#pesan-modul', el).textContent = pesan; kotak.hidden = false;
      $('#pesan-akses-modul', el).textContent = pesan; redupkanIngat();
    }, lama ? Math.max(0, lama.waktu + 180000 - Date.now()) : 1500);
  }
  function cekModul() {
    var daftar = $('#periksa-modul', el);
    if (!daftar) return;
    temuanModul = ModulManual.periksa(dok);
    riwayatIngat.forEach(function (item, kunci) {
      if (!temuanModul.some(function (temuan) { return temuan.id === kunci; })) riwayatIngat.delete(kunci);
    });
    if (targetIngat && !temuanModul.some(function (temuan) { return temuan.id === targetIngat.id && temuan.pesan === targetIngat.pesan; })) tutupIngat();
    if (targetIngat) $('#pesan-modul', el).textContent = temuanModul.length + ' bagian perlu diperiksa. ' + targetIngat.bagian + ': ' + targetIngat.pesan;
    $('#jumlah-modul', el).textContent = (dok.isi.length - temuanModul.length) + ' dari ' + dok.isi.length + ' bagian tanpa temuan';
    var hasil = temuanModul.map(function (temuan) {
      return '<li><button type="button" class="tombol" data-temuan="' + temuan.indeks + '"><strong>' + esc(temuan.bagian) + '</strong><span>' + esc(temuan.pesan) + '</span></button></li>';
    }).join('');
    var list = $('#temuan-modul', el);
    if (list.dataset.hasil !== hasil) { list.innerHTML = hasil; list.dataset.hasil = hasil; }
    $('#hasil-modul', el).textContent = temuanModul.length ? 'Pilih temuan untuk membuka bagian yang perlu dilengkapi.' : 'Tidak ada bagian wajib kosong atau penanda yang terdeteksi.';
    jadwalIngat();
  }
  function mengajar(buka) {
    var editor = $('#editor-modul', el), baca = $('#mode-mengajar', el);
    if (buka) {
      clearTimeout(timerIngat); tutupIngat();
      $('#judul-mengajar', el).textContent = dok.judul;
      $('#meta-mengajar', el).textContent = [dok.kurikulum, dok.status, dok.alokasi ? dok.alokasi + ' menit' : ''].filter(Boolean).join(' · ');
      $('#catatan-mengajar', el).hidden = !temuanModul.length;
      $('#catatan-mengajar', el).textContent = temuanModul.length + ' bagian masih perlu diperiksa di Editor.';
      var ringkasan = ModulManual.ringkasanMengajar(dok);
      function tautanBagian(bagian, label) {
        return bagian.indeks < 0 ? '' : '<button type="button" class="tombol mini" data-baca="' + bagian.indeks + '">' + label + '</button>';
      }
      $('#ringkasan-mengajar', el).innerHTML = '<div class="grid2 ringkasan-mengajar-grid">' +
        '<div><h3>' + (ringkasan.tujuan.gabungan ? 'Capaian dan Tujuan' : 'Tujuan Pembelajaran') + '</h3><p>' + (ringkasan.tujuan.teks ? esc(ringkasan.tujuan.teks) : '<span class="redup">Belum dicantumkan.</span>') + '</p>' + tautanBagian(ringkasan.tujuan, 'Lihat bagian tujuan') + '</div>' +
        '<div><h3>Alat dan Media</h3><p>' + (ringkasan.alat.teks ? esc(ringkasan.alat.teks) : '<span class="redup">Belum dicantumkan.</span>') + '</p>' + (ringkasan.alat.dariFormulir ? '<p class="redup kecil">Dari data prasarana dokumen.</p>' : '') + tautanBagian(ringkasan.alat, 'Lihat bagian media') + '</div></div>' +
        '<div class="ringkasan-kegiatan"><h3>Urutan Kegiatan</h3>' + (ringkasan.kegiatan.tahap.length ? '<ol>' + ringkasan.kegiatan.tahap.map(function (tahap) {
          return '<li><strong>' + esc(tahap.nama) + '</strong>' + (tahap.durasi ? ' <span class="badge">' + esc(tahap.durasi) + '</span>' : '') + (tahap.teks ? '<p>' + esc(tahap.teks) + '</p>' : '') + '</li>';
        }).join('') + '</ol>' : '<p>' + (ringkasan.kegiatan.teks ? esc(ringkasan.kegiatan.teks) : '<span class="redup">Belum dicantumkan.</span>') + '</p>') + tautanBagian(ringkasan.kegiatan, 'Lihat kegiatan lengkap') + '</div>';
      $('#navigasi-mengajar', el).innerHTML = dok.isi.map(function (bagian, indeks) {
        return '<button type="button" class="tombol" data-baca="' + indeks + '">' + esc(bagian.bagian) + '</button>';
      }).join('');
      $('#isi-mengajar', el).innerHTML = dok.isi.map(function (bagian, indeks) {
        return '<section class="kartu"><h2 id="baca-bagian-' + indeks + '" tabindex="-1">' + esc(bagian.bagian) + '</h2><div class="konten">' + (polos(bagian.konten) ? bersih(bagian.konten) : '<p class="redup">Belum diisi di Editor.</p>') + '</div></section>';
      }).join('');
    }
    editor.hidden = buka; baca.hidden = !buka;
    $(buka ? '#judul-mengajar' : '#b-mengajar', el).focus();
    if (!buka) jadwalIngat();
  }
  function adaPerubahan() { return judulKotor !== null || Object.keys(kotor).length > 0; }
  function tampilStatusSimpan() {
    var status = $('#st', el), ulang = $('#b-coba-simpan', el);
    if (!status || !el.isConnected) return;
    var tanggal = new Date(dok.diubah || '');
    var waktuSimpan = Number.isFinite(tanggal.getTime()) ? ' pukul ' + tanggal.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
    var pesan = antre ? 'Menyimpan…' : gagalSimpan ? 'Belum tersimpan' : adaPerubahan() ? 'Menunggu disimpan…' : 'Tersimpan' + waktuSimpan;
    if (status.textContent !== pesan) status.textContent = pesan;
    status.className = 'badge ' + (antre || (adaPerubahan() && !gagalSimpan) ? 'awas' : gagalSimpan ? 'bahaya' : 'sukses');
    if (!gagalSimpan && document.activeElement === ulang) status.focus();
    ulang.hidden = !gagalSimpan;
    ulang.disabled = !!antre;
  }
  function simpanCadangan(sunting) {
    if (Demo) return;
    try {
      if (!sunting && localStorage.getItem(cadangan) !== cadanganTerakhir) return;
      if (adaPerubahan()) {
        var data = JSON.stringify({ versi: 2, t: Date.now(), isi: kotor, judul: judulKotor });
        localStorage.setItem(cadangan, data); cadanganTerakhir = data;
      } else localStorage.removeItem(cadangan);
    } catch (e) { }
  }
  function tandaiSunting() {
    dok.status = 'Draf';
    if (dok.jenis === 'Modul Ajar') ModulManual.catat(dok, dok.isi[aktif]);
    $('#ditinjau', el).checked = false; aturPratinjau();
    simpanCadangan(true); tampilStatusSimpan();
    clearTimeout(timer);
    if (!gagalSimpan && !antre) timer = setTimeout(function () { simpan().catch(function () { }); }, 2500);
  }
  function ubahIsi() {
    var bagian = dok.isi[aktif]; bagian.konten = $('#konten', el).innerHTML; kotor[bagian.id] = bagian.konten;
    tandaiSunting(); cekModul();
  }
  function simpan() {
    clearTimeout(timer);
    if (antre) return antre;
    if (!adaPerubahan()) return Promise.resolve();
    var kirim = { id: id, isi: Object.keys(kotor).map(function (bagianId) { return { id: bagianId, konten: kotor[bagianId] }; }) };
    if (judulKotor !== null) kirim.judul = judulKotor;
    antre = Promise.resolve().then(function () { return API.panggil('dok.simpan', kirim); }).then(function (r) {
      kirim.isi.forEach(function (bagian) { if (kotor[bagian.id] === bagian.konten) delete kotor[bagian.id]; });
      if (kirim.judul === judulKotor) judulKotor = null;
      dok.diubah = r.diubah || new Date().toISOString(); dok.periksa = r.periksa; S.dok = null;
      simpanCadangan(false); antre = null; gagalSimpan = false;
      if (el.isConnected) { if (tab !== 'asisten') panel(); aturPratinjau(); }
      if (el.isConnected && dok.jenis === 'Modul Ajar') App.ajakMasukan();
      if (adaPerubahan()) return simpan();
      tampilStatusSimpan();
    }, function (e) {
      antre = null; gagalSimpan = true; tampilStatusSimpan(); throw e;
    });
    tampilStatusSimpan();
    return antre;
  }
  function errorAda() { return dok.periksa.some(function (p) { return p.tingkat === 'error'; }); }
  function aturPratinjau() {
    var b = $('#b-pratinjau', el), e = errorAda(); b.disabled = e || !$('#ditinjau', el).checked;
    $('#ket', el).textContent = e ? 'Masih ada error.' : $('#ditinjau', el).checked ? '' : 'Centang setelah meninjau.';
  }
  function tampilBagian() {
    var x = dok.isi[aktif];
    $('#judul-bagian', el).textContent = (aktif + 1) + '. ' + x.bagian;
    var panelPetunjuk = $('#petunjuk-bagian', el);
    var aturan = (dok.struktur || []).find(function (bagian) { return bagian.nama === x.bagian; });
    var panduan = aturan && aturan.petunjuk || petunjukBagian(dok.jenis, dok.kurikulum, x.bagian);
    panelPetunjuk.open = false;
    panelPetunjuk.hidden = !panduan;
    $('#isi-petunjuk-bagian', panelPetunjuk).textContent = panduan;
    $('#konten', el).innerHTML = bersih(x.konten);
    $$('.daftar-bagian button', el).forEach(function (b, i) {
      b.classList.toggle('aktif', i === aktif);
      if (i === aktif) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  }
  function panel() {
    var p = $('#panel', el); if (!p) return;
    $$('#tab-panel button', el).forEach(function (b) { b.classList.toggle('aktif', b.dataset.t === tab); });
    if (tab === 'periksa') p.innerHTML = (dok.periksa.length ? dok.periksa.map(function (t) {
      return '<div class="temuan ' + t.tingkat + '"><strong>' + (t.tingkat === 'error' ? 'Error' : t.tingkat === 'peringatan' ? 'Peringatan' : 'Saran') + '</strong><div>' + esc(t.pesan) + '</div>' +
        (t.tingkat === 'peringatan' ? '<input placeholder="Alasan mengabaikan…" maxlength="500"><button class="tombol mini" data-abaikan="' + esc(t.kode) + '">Abaikan</button>' : '') + '</div>';
    }).join('') : '<div class="kotak">Tidak ada temuan dari pemeriksaan aturan.</div>') +
      temuanAi.map(function (t) { return '<div class="temuan ' + t.tingkat + '"><strong>Penilaian AI (bisa keliru)</strong><div>' + esc(t.pesan) + '</div></div>'; }).join('') +
      '<button class="tombol mini lebar" id="b-periksa-ai">Periksa dengan AI</button>';
    else if (tab === 'isian') {
      var n = {}; dok.isi.forEach(function (x) { (polos(x.konten).match(/\[[^\]]{3,120}\]/g) || []).forEach(function (m) { n[m] = x.bagian; }); });
      p.innerHTML = Object.keys(n).length ? Object.keys(n).map(function (k) { return '<div class="temuan peringatan"><strong>' + esc(k) + '</strong><div class="kecil redup">di ' + esc(n[k]) + '</div></div>'; }).join('') : '<div class="kotak">Tidak ada isian yang tertinggal.</div>';
    } else if (tab === 'asumsi') p.innerHTML = '<div class="temuan"><strong>Catatan asumsi dan verifikasi</strong><ul style="padding-left:18px">' + (dok.data.asumsi || []).concat(['Cocokkan CP/KD dengan dokumen resmi sekolah.']).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' +
      (dok.data.rekomendasi ? '<div class="kotak"><strong>Rekomendasi Pendampingan</strong><ul style="padding-left:18px">' + dok.data.rekomendasi.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' : '');
    else p.innerHTML = '<label>Minta perubahan ke Asisten</label><textarea id="perintah" maxlength="1500" placeholder="Contoh: ubah metode menjadi diskusi kelompok"></textarea><button class="tombol utama mini lebar" id="b-ubah" style="margin-top:8px">Kirim</button><p class="kecil redup" style="margin-top:8px">Hasilnya ditampilkan dulu untuk Anda terima atau tolak. Dihitung satu tindakan AI.</p>';
  }
  function banding(judul, usul, catatan) {
    var m = modal('<h2>' + esc(judul) + '</h2>' + (catatan ? '<p class="kotak">' + esc(catatan) + '</p>' : '') + usul.map(function (u) {
      var lama = dok.isi.filter(function (x) { return x.id === u.id; })[0];
      return '<h3>' + esc(lama.bagian) + '</h3><div class="grid2"><div><div class="kecil redup">Semula</div><div class="temuan konten">' + bersih(lama.konten) + '</div></div><div><div class="kecil redup">Usulan</div><div class="temuan konten">' + bersih(u.html) + '</div></div></div>';
    }).join('') + '<div class="baris kanan"><button class="tombol" data-tutup>Tolak</button><button class="tombol utama" id="b-terima">Terima</button></div>', { besar: true, kunci: true });
    $('#b-terima', m.el).onclick = function () {
      usul.forEach(function (u) { dok.isi.forEach(function (x) { if (x.id === u.id) { x.konten = u.html; kotor[x.id] = u.html; } }); });
      m.tutup(); tandaiSunting(); pilihBagian(aktif); cekModul();
      simpan().catch(function () { });
    };
  }
  function gambar() {
    var modul = dok.jenis === 'Modul Ajar';
    tutupIngat();
    el.innerHTML = (modul ? '<div class="ruang-modul"><div id="editor-modul"><div class="baris antara kepala-modul"><h1>Editor Modul Ajar</h1><button class="tombol aksen" id="b-mengajar" type="button">Mode Mengajar</button></div>' : '') +
      '<div class="kepala-hal"><div class="baris"><input id="judul" aria-label="Judul dokumen" value="' + esc(dok.judul) + '" maxlength="160" style="width:min(460px,80vw);font-weight:700"><div class="baris"><span id="st" class="badge" role="status" tabindex="-1"></span><button class="tombol mini" type="button" id="b-coba-simpan" hidden>Coba lagi</button></div></div>' +
      '<div class="baris"><button class="tombol mini" id="b-versi">Simpan versi</button><button class="tombol mini" id="b-halus">Haluskan Bahasa</button><button class="tombol mini" id="b-riwayat">Riwayat Versi</button>' +
      '<label style="margin:0"><input type="checkbox" id="ditinjau"> Sudah saya tinjau</label><button class="tombol utama" id="b-pratinjau" disabled>Pratinjau</button><span class="kecil redup" id="ket"></span></div></div>' +
      (modul ? '<div class="akses-modul" id="pesan-akses-modul" role="status"></div><div class="ingat-modul baris antara" id="ingat-modul" hidden><span id="pesan-modul"></span><div class="baris"><button class="tombol mini" type="button" id="ingat-buka">Buka bagian</button><button class="tombol mini" type="button" id="ingat-tutup">Tutup pengingat</button></div></div>' +
        '<details class="kartu periksa-modul" id="periksa-modul"><summary><strong>Periksa Modul</strong> <span class="badge" id="jumlah-modul"></span></summary><p class="redup kecil">Pemeriksaan kelengkapan tanpa AI dan tanpa token.</p><p id="hasil-modul"></p><ul id="temuan-modul"></ul></details>' : '') +
      '<div class="editor"><aside class="daftar-bagian">' + dok.isi.map(function (x, i) { return '<button type="button" data-i="' + i + '">' + (i + 1) + '. ' + esc(x.bagian) + '</button>'; }).join('') + '</aside>' +
      '<section><div class="alat"><button data-f="judul" title="Judul">H</button><button data-f="bold" title="Tebal">B</button><button data-f="italic" title="Miring"><i>I</i></button><button data-f="insertUnorderedList" title="Daftar">•</button><button data-f="tabel" title="Tabel">▦</button></div>' +
      '<div class="kertas"><h2 id="judul-bagian" style="margin-bottom:12px"></h2><details class="tambahan-dokumen" id="petunjuk-bagian" hidden><summary>Lihat Petunjuk</summary><p id="isi-petunjuk-bagian"></p></details><div class="konten" id="konten" aria-labelledby="judul-bagian" contenteditable="true" role="textbox" aria-multiline="true"></div></div></section>' +
      '<aside><div class="tab" id="tab-panel"><button data-t="periksa">' + (modul ? 'Aturan dokumen' : 'Pemeriksaan') + '</button><button data-t="isian">Daftar Isian</button><button data-t="asumsi">Catatan</button><button data-t="asisten">Asisten</button></div><div id="panel"></div></aside></div>' +
      (modul ? '</div><section id="mode-mengajar" class="mode-mengajar" aria-labelledby="judul-mengajar" hidden><div class="kartu"><div class="baris antara"><span class="badge">Mode Mengajar · Hanya baca</span><button class="tombol" type="button" id="b-kembali-editor">Kembali ke Editor</button></div><h1 id="judul-mengajar" tabindex="-1"></h1><p class="redup" id="meta-mengajar"></p><p class="kotak" id="catatan-mengajar" hidden></p></div><section class="kartu ringkasan-mengajar" aria-labelledby="judul-ringkasan-mengajar"><h2 id="judul-ringkasan-mengajar">Ringkasan Mengajar</h2><div id="ringkasan-mengajar"></div></section><nav class="baris kartu" id="navigasi-mengajar" aria-label="Lompat ke bagian modul"></nav><div id="isi-mengajar"></div></section></div>' : '');
    if (modul) {
      var periksa = $('#periksa-modul', el), pengingat = $('#ingat-modul', el);
      periksa.ontoggle = function () { if (periksa.open) tutupIngat(); jadwalIngat(); };
      periksa.onclick = function (e) { var b = e.target.closest('[data-temuan]'); if (b) pilihBagian(Number(b.dataset.temuan), true); };
      $('#ingat-buka', el).onclick = function () { var indeks = targetIngat.indeks; tutupIngat(); pilihBagian(indeks, true); jadwalIngat(); };
      $('#ingat-tutup', el).onclick = function () { riwayatIngat.get(targetIngat.id).tutup = true; tutupIngat(); $('summary', periksa).focus(); jadwalIngat(); };
      ['mouseenter', 'mouseleave', 'focusin', 'focusout'].forEach(function (nama) { pengingat.addEventListener(nama, function () { queueMicrotask(redupkanIngat); }); });
      $('#b-mengajar', el).onclick = function () { mengajar(true); };
      $('#b-kembali-editor', el).onclick = function () { mengajar(false); };
      $('#mode-mengajar', el).onclick = function (e) { var b = e.target.closest('[data-baca]'); if (b) $('#baca-bagian-' + b.dataset.baca, el).focus(); };
    }
    pilihBagian(aktif); cekModul(); panel(); aturPratinjau(); tampilStatusSimpan();
    $('#b-coba-simpan', el).onclick = function () { $('#st', el).focus(); simpan().catch(function () { }); };
    $('#konten', el).oninput = ubahIsi;
    $('#konten', el).onpaste = function (e) { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
    $('.daftar-bagian', el).onclick = function (e) { var b = e.target.closest('[data-i]'); if (b) pilihBagian(+b.dataset.i); };
    $('.alat', el).onmousedown = function (e) { e.preventDefault(); };
    $('.alat', el).onclick = function (e) {
      var b = e.target.closest('[data-f]'); if (!b) return; $('#konten', el).focus();
      if (b.dataset.f === 'tabel') document.execCommand('insertHTML', false, '<table><tr><th>Judul</th><th>Judul</th></tr><tr><td> </td><td> </td></tr></table><p><br></p>');
      else if (b.dataset.f === 'judul') document.execCommand('formatBlock', false, 'h3');
      else document.execCommand(b.dataset.f); ubahIsi();
    };
    $('#judul', el).oninput = function () {
      var judul = this.value.trim();
      if (!judul || judul === dok.judul) return;
      dok.judul = judul; judulKotor = judul; tandaiSunting();
    };
    $('#judul', el).onchange = function () { this.value = dok.judul; };
    $('#ditinjau', el).onchange = aturPratinjau;
    $('#tab-panel', el).onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; panel(); } };
    $('#panel', el).onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.abaikan) aksi(b, function () { return simpan().then(function () { return API.panggil('dok.abaikan', { id: id, kode: b.dataset.abaikan, alasan: b.previousElementSibling.value }); }).then(function (p) { dok.periksa = p; panel(); }); });
      if (b.id === 'b-periksa-ai') aksi(b, function () { b.textContent = 'Memeriksa…'; return simpan().then(function () { return API.panggil('ai.periksa', { id: id }); }).then(function (r) { temuanAi = r.temuan; S.jatah = r.jatah; if (!temuanAi.length) toast('AI tidak menemukan masalah.'); }).finally(panel); });
      if (b.id === 'b-ubah') { var t = $('#perintah', el).value; aksi(b, function () { b.textContent = 'Menyusun usulan…'; return simpan().then(function () { return API.panggil('ai.ubah', { id: id, perintah: t }); }).then(function (r) { S.jatah = r.jatah; if (r.usul.length) banding('Usulan perubahan', r.usul, r.catatan); else toast('Tidak ada bagian yang diubah.'); }).finally(function () { b.textContent = 'Kirim'; }); }); }
    };
    $('#b-halus', el).onclick = function () {
      var b = this, x = dok.isi[aktif];
      aksi(b, function () { b.textContent = 'Menghaluskan…'; return simpan().then(function () { return API.panggil('ai.halus', { id: id, bagianId: x.id }); }).then(function (r) { S.jatah = r.jatah; banding('Haluskan Bahasa', [{ id: x.id, html: r.html }]); }).finally(function () { b.textContent = 'Haluskan Bahasa'; }); });
    };
    $('#b-versi', el).onclick = function () { aksi(this, function () { return simpan().then(function () { return API.panggil('dok.versi', { id: id }); }).then(function () { toast('Versi disimpan.', 'sukses'); }); }); };
    $('#b-riwayat', el).onclick = function () {
      aksi(this, function () {
        return API.panggil('dok.riwayat', { id: id }).then(function (r) {
          var m = modal('<h2>Riwayat Versi</h2>' + (r.length ? r.map(function (x) { return '<div class="temuan baris antara"><div><strong>' + esc(x.aksi) + '</strong> <span class="kecil redup">' + waktu(x.waktu) + (x.versi ? ' · v' + esc(x.versi) : '') + '</span><div class="kecil">' + esc(x.alasan) + '</div></div>' + (x.bisaPulih ? '<button class="tombol mini" data-p="' + esc(x.id) + '">Pulihkan</button>' : '') + '</div>'; }).join('') : '<p class="redup">Belum ada riwayat.</p>') + '<div class="baris kanan"><button class="tombol" data-tutup>Tutup</button></div>');
          m.el.onclick = function (e) {
            var b = e.target.closest('[data-p]'); if (!b) return;
            aksi(b, function () { return simpan().then(function () { return API.panggil('dok.pulihkan', { id: id, riwayatId: b.dataset.p }); }).then(function (d) { dok = d; m.tutup(); gambar(); toast('Versi dipulihkan.', 'sukses'); }); });
          };
        });
      });
    };
    $('#b-pratinjau', el).onclick = function () {
      aksi(this, function () { return simpan().then(function () { return API.panggil('dok.setujui', { id: id, ditinjau: true }); }).then(function (d) { H.pratinjau.dok = d; S.dok = null; location.hash = '#/pratinjau/' + id; }); });
    };
  }
  var sebelum = function (e) { if (adaPerubahan()) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', sebelum);
  self.keluar = function () { window.removeEventListener('beforeunload', sebelum); clearTimeout(timerIngat); tutupIngat(); if (dok && adaPerubahan()) simpan().catch(function (e) { toast('Perubahan belum tersimpan: ' + e.message, 'error'); }); self.keluar = null; };
  API.panggil('dok.ambil', { id: id }).then(function (d) {
    if (!el.isConnected) return;
    dok = d;
    if (d.jenis === 'Modul Ajar') {
      var terakhir = ModulManual.baca();
      if (terakhir.id === d.id) aktif = Math.max(0, d.isi.findIndex(function (bagian) { return bagian.id === terakhir.bagian; }));
    }
    var pulih; if (!Demo) try { cadanganTerakhir = localStorage.getItem(cadangan); pulih = JSON.parse(cadanganTerakhir); } catch (e) { }
    if (pulih && (pulih.versi === 2 || pulih.t > new Date(dok.diubah).getTime())) {
      dok.isi.forEach(function (bagian) {
        var teks = pulih.isi && pulih.isi[bagian.id];
        if (typeof teks === 'string') { bagian.konten = teks; kotor[bagian.id] = teks; }
      });
      if (typeof pulih.judul === 'string' && pulih.judul.trim()) { dok.judul = pulih.judul; judulKotor = pulih.judul; }
    }
    if (adaPerubahan()) dok.status = 'Draf';
    gambar(); if (adaPerubahan()) { toast('Perubahan yang belum terkirim dipulihkan.'); simpan().catch(function () { }); }
  }).catch(function (e) { el.innerHTML = '<div class="kosong">' + esc(e.message) + '</div>'; });
} };

/* ---------- Pratinjau, unduh, email, salin ---------- */
function htmlDokumen(d) {
  var artikel = d.jenis === 'Artikel SINTA';
  return '<h1>' + esc(d.judul) + '</h1>' + (artikel ? '' : '<p style="text-align:center">' + esc(d.kurikulum) + ' • ' + esc(d.jenis) + '</p>') +
    d.isi.filter(function (x) { return polos(x.konten); }).map(function (x) { return '<h2>' + esc(x.bagian) + '</h2>' + bersih(x.konten); }).join('') +
    (artikel ? '' : '<div class="ttd"><div>Mengetahui,<br>Kepala Sekolah<br><br><br><br>____________________</div><div style="text-align:right">....................., ..............<br>Guru Mata Pelajaran<br><br><br><br>' + esc(d.data.guru || '____________________') + '</div></div>');
}
var Gmail = {
  token: function () {
    return App.muatGis().then(function () {
      return new Promise(function (ok, gagal) {
        google.accounts.oauth2.initTokenClient({ client_id: App.clientId, scope: 'https://www.googleapis.com/auth/gmail.send', login_hint: S.me.email,
          callback: function (r) { r.access_token ? ok(r.access_token) : gagal({ message: 'Izin kirim email tidak diberikan.' }); },
          error_callback: function () { gagal({ message: 'Jendela izin Google ditutup atau diblokir.' }); } }).requestAccessToken();
      });
    });
  },
  b64: function (s) { var b = new TextEncoder().encode(s), o = ''; b.forEach(function (x) { o += String.fromCharCode(x); }); return btoa(o); },
  kirim: function (token, tujuan, subjek, pesan, lampiran) {
    var batas = 'rpp' + Date.now(), bungkus = function (s) { return s.replace(/(.{76})/g, '$1\r\n'); };
    var m = ['To: ' + tujuan.replace(/[\r\n]/g, ''), 'Subject: =?UTF-8?B?' + Gmail.b64(subjek.replace(/[\r\n]/g, ' ')) + '?=', 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + batas + '"', '',
      '--' + batas, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', bungkus(Gmail.b64(pesan))];
    if (lampiran) m.push('--' + batas, 'Content-Type: ' + lampiran.mime + '; name="' + lampiran.nama + '"', 'Content-Disposition: attachment; filename="' + lampiran.nama + '"', 'Content-Transfer-Encoding: base64', '', bungkus(lampiran.base64));
    m.push('--' + batas + '--');
    return fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: Gmail.b64(m.join('\r\n')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }) })
      .then(function (r) { if (!r.ok) throw { message: 'Gmail menolak pengiriman (kode ' + r.status + ').' }; });
  }
};
function salin(teks, html) {
  if (navigator.clipboard && window.ClipboardItem && html) return navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([teks], { type: 'text/plain' }) })]);
  if (navigator.clipboard) return navigator.clipboard.writeText(teks);
  return Promise.reject({ message: 'Peramban tidak mendukung salin otomatis.' });
}
H.pratinjau = { dok: null, render: function (el, id) {
  var self = this;
  var tampil = function (d) {
    if (d.status !== 'Selesai') { location.hash = '#/editor/' + id; return; }
    el.innerHTML = '<div class="kepala-hal tak-cetak"><div><h1>Pratinjau Dokumen</h1><p class="redup">' + esc(d.judul) + '</p></div><div class="baris">' +
      '<select id="fmt" style="width:auto"><option value="pdf">PDF</option><option value="docx">Word</option><option value="gdoc">Google Docs</option></select><button class="tombol utama" id="b-unduh">Unduh</button>' +
      '<button class="tombol" id="b-email">Kirim Email</button><button class="tombol" id="b-salin">Salin</button><a class="tombol" href="#/editor/' + esc(id) + '">Close</a></div></div>' +
      '<div class="kartu tak-cetak"><strong>Checklist 1 Menit</strong><div class="grid2" style="margin-top:8px">' + ['Lengkapi isian', 'Isi kode CP/KD resmi', 'Cek catatan asumsi', 'Rapikan kop dan tanda tangan'].map(function (c) { return '<label><input type="checkbox"> ' + c + '</label>'; }).join('') + '</div></div>' +
      '<div id="hasil-unduh"></div><div class="kertas dok konten ' + (Demo ? 'cap-demo' : '') + '" id="kertas">' + htmlDokumen(d) + '</div>';
    var kunciDemo = function () { if (Demo) toast('Fitur ini memerlukan kode akses dari Admin.'); return Demo; };
    $('#b-unduh', el).onclick = function () {
      if (kunciDemo()) return; var f = $('#fmt', el).value;
      aksi(this, function () {
        return API.panggil('dok.ekspor', { id: id, format: f }).then(function (r) {
          if (r.url) $('#hasil-unduh', el).innerHTML = '<div class="kotak">Google Docs sudah dibuat dan dibagikan ke Gmail Anda. <a target="_blank" rel="noopener" href="' + esc(r.url) + '">Buka dokumen</a></div>';
          else { var bin = atob(r.base64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); unduhBlob(new Blob([a], { type: r.mime }), r.nama); }
        });
      });
    };
    $('#b-salin', el).onclick = function () {
      if (kunciDemo()) return; var k = $('#kertas', el);
      aksi(this, function () { return salin(k.innerText, k.innerHTML.replace(/<table>/g, '<table border="1" style="border-collapse:collapse">')).then(function () { toast('Tersalin. Tempel di dokumen lain.', 'sukses'); }); });
    };
    $('#b-email', el).onclick = function () {
      if (kunciDemo()) return;
      var m = modal('<h2>Kirim Email</h2><form id="f-email"><div class="medan"><label>Alamat tujuan</label><input name="tujuan" type="email" multiple required></div><div class="medan"><label>Subjek</label><input name="subjek" value="' + esc(d.judul) + '" required></div>' +
        '<div class="medan"><label>Pesan</label><textarea name="pesan">Terlampir dokumen ' + esc(d.judul) + '.</textarea></div><div class="medan"><label>Lampiran</label><select name="format"><option value="pdf">PDF</option><option value="docx">Word</option></select></div>' +
        '<p class="kecil redup" style="margin-bottom:10px">Dikirim dari Gmail Anda (' + esc(S.me.email) + ').</p><div class="baris kanan"><button type="button" class="tombol" data-tutup>Batal</button><button class="tombol utama">Kirim</button></div></form>');
      $('#f-email', m.el).onsubmit = function (e) {
        e.preventDefault(); var f = Object.fromEntries(new FormData(e.target)), b = e.submitter;
        var izin = Gmail.token();                     // diminta langsung saat klik agar jendela izin tidak diblokir
        aksi(b, function () {
          return Promise.all([izin, API.panggil('dok.ekspor', { id: id, format: f.format })]).then(function (h) { return Gmail.kirim(h[0], f.tujuan, f.subjek, f.pesan, h[1]); })
            .then(function () { m.tutup(); toast('Email terkirim.', 'sukses'); API.panggil('dok.email', { id: id, tujuan: f.tujuan }).catch(function () { }); });
        });
      };
    };
  };
  if (this.dok && this.dok.id === id) { tampil(this.dok); this.dok = null; }
  else { el.innerHTML = '<p class="redup">Memuat…</p>'; API.panggil('dok.ambil', { id: id }).then(tampil).catch(function (e) { toast(e.message, 'error'); }); }
} };

/* ---------- Artikel SINTA ---------- */
H.sinta = { render: function (el) {
  var m = [['judul', 'Judul artikel', 1], ['penulis', 'Penulis'], ['afiliasi', 'Afiliasi'], ['latar', 'Latar belakang'], ['metode', 'Metode', 1], ['hasil', 'Hasil (data Anda)', 1], ['pembahasan', 'Pembahasan'], ['simpulan', 'Simpulan'], ['pustaka', 'Daftar pustaka (satu rujukan per baris, gaya APA 7)']];
  el.innerHTML = kepala('Artikel SINTA', 'Susun naskah dari data penelitian Anda.') + '<div class="kotak awas">SINTA memeringkat jurnal, bukan artikel. Ikuti panduan penulis jurnal tujuan. AI tidak mengarang data maupun pustaka.</div><div class="kartu"><form id="f-s">' +
    m.map(function (x) { var p = x[0] === 'judul' || x[0] === 'penulis' || x[0] === 'afiliasi'; return '<div class="medan"><label>' + x[1] + (x[2] ? ' *' : '') + '</label>' + (p ? '<input name="' + x[0] + '"' : '<textarea name="' + x[0] + '"') + ' maxlength="6000"' + (x[2] ? ' required' : '') + '>' + (p ? '' : '</textarea>') + '</div>'; }).join('') +
    '<div class="baris kanan"><button class="tombol utama">Susun Naskah</button></div></form><div id="progres"></div></div>';
  if (Demo) { DEMO.sinta($('#f-s', el)); }
  $('#f-s', el).onsubmit = function (e) {
    e.preventDefault(); if (Demo) return toast('Di mode demo, buka naskah contoh dari Beranda.');
    var d = Object.fromEntries(new FormData(e.target));
    aksi(e.submitter, function () { return API.panggil('sinta.buat', d).then(function (r) { S.dok = null; return susunDraf({ id: r.id }, $('#progres', el)).catch(function (er) { location.hash = '#/editor/' + r.id; throw er; }); }); });
  };
} };

/* ---------- Template ---------- */
function templateDariMarkdown(teks, namaBerkas) {
  var nama = '', bagian = [], pagar = '', aktif = null, komentar = false;
  teks.replace(/^\uFEFF/, '').split(/\r\n?|\n/).forEach(function (baris) {
    if (komentar) { komentar = baris.indexOf('-->') < 0; return; }
    var batas = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(baris);
    if (pagar) {
      if (batas && batas[1][0] === pagar[0] && batas[1].length >= pagar.length && !batas[2].trim()) pagar = '';
      return;
    }
    if (batas) { pagar = batas[1]; return; }
    if (/^ {0,3}<!--/.test(baris)) { komentar = baris.indexOf('-->') < 0; return; }
    var judul = /^ {0,3}(#{1,2})[ \t]+(.+)$/.exec(baris);
    if (!judul) {
      if (/^ {0,3}#{3,6}[ \t]+/.test(baris)) { aktif = null; return; }
      var petunjuk = /^ {0,3}Petunjuk:[ \t]*(.+)$/i.exec(baris);
      if (aktif && petunjuk && !aktif.petunjuk && petunjuk[1].trim()) aktif.petunjuk = petunjuk[1].trim();
      return;
    }
    var label = judul[2].trim().replace(/(?:^|[ \t]+)#+$/, '').trim();
    aktif = null;
    if (!label) return;
    if (judul[1] === '#') { if (!nama) nama = label; return; }
    aktif = { nama: label.replace(/\s*\?$/, ''), wajib: !/\?$/.test(label) };
    bagian.push(aktif);
  });
  if (!bagian.length) throw new Error('Tidak ada bagian yang ditemukan. Awali judul bagian dengan ## dan spasi.');
  return { id: '', nama: (nama || namaBerkas.replace(/\.md$/i, '')).slice(0, 200), jenis: 'Modul Ajar', kurikulum: 'Kurikulum Merdeka', bagian: bagian };
}
function bacaBagianTemplate(teks) {
  var bagian = [];
  teks.split(/\r\n?|\n/).forEach(function (baris) {
    var label = baris.trim();
    if (!label) return;
    var petunjuk = /^[ \t]+Petunjuk:[ \t]*(.*)$/i.exec(baris);
    if (petunjuk) {
      var terakhir = bagian[bagian.length - 1];
      if (!terakhir || terakhir.petunjuk !== undefined) throw new Error('Letakkan satu baris Petunjuk: tepat di bawah nama bagiannya.');
      terakhir.petunjuk = petunjuk[1].trim();
      return;
    }
    bagian.push({ nama: label.replace(/\s*\?$/, ''), wajib: !/\?$/.test(label) });
  });
  return bagian;
}
H.template = { render: function (el) {
  var gambar = function (tpl) {
    var impor = !Demo || DEMO.imporLokal() ? '<button class="tombol" id="b-impor">Impor Template</button>' : '';
    el.innerHTML = kepala('Template', 'Bagian bertanda * wajib diisi.', impor + (Demo ? '' : '<button class="tombol" id="b-banding">Bandingkan</button><button class="tombol utama" id="b-baru">Buat Template</button>')) +
      tpl.map(function (t) {
        var boleh = !Demo && (t.milikSaya || S.me.peran === 'Admin');
        return '<div class="kartu"><div class="baris antara"><div><h2>' + esc(t.nama) + '</h2><span class="badge">' + esc(t.jenis) + '</span> <span class="badge">' + esc(t.kurikulum) + '</span> <span class="badge biru">' + (t.milikSaya ? 'Milik saya' : 'Bawaan') + '</span></div>' +
          (Demo ? '' : '<div class="baris"><button class="tombol mini" data-salin="' + esc(t.id) + '">Salin</button>' + (boleh ? '<button class="tombol mini" data-ubah="' + esc(t.id) + '">Ubah</button><button class="tombol mini bahaya" data-hapus="' + esc(t.id) + '">Hapus</button>' : '') + '</div>') +
          '</div><p class="redup" style="margin-top:8px">' + t.bagian.map(function (b) { return esc(b.nama) + (b.wajib ? '*' : ''); }).join(' · ') + '</p></div>';
      }).join('');
    var cari = function (i) { return tpl.filter(function (t) { return t.id === i; })[0]; };
    var form = function (t, dariImpor) {
      var teks = t.bagian.map(function (b) { return b.nama + (b.wajib ? '' : ' ?') + (b.petunjuk ? '\n  Petunjuk: ' + b.petunjuk : ''); }).join('\n');
      var m = modal('<h2>' + (dariImpor ? 'Pratinjau Template' : (t.id ? 'Ubah' : 'Buat') + ' Template') + '</h2>' +
        (dariImpor ? '<p class="kotak">Periksa nama, jenis, kurikulum, dan urutan bagian sebelum menyimpan. ' + (Demo ? 'Di demo lokal, template hanya tersedia selama sesi ini.' : 'Hanya struktur yang disimpan, bukan berkas asli.') + '</p>' : '') +
        '<form id="f-t"><div class="medan"><label>Nama</label><input name="nama" maxlength="200" value="' + esc(t.nama) + '" required></div><div class="grid2"><div class="medan"><label>Jenis</label><select name="jenis">' + opsi(['Modul Ajar', 'RPP', 'RPP 1 Lembar'], t.jenis) + '</select></div><div class="medan"><label>Kurikulum</label><select name="kurikulum">' + opsi(['Kurikulum Merdeka', 'K13', 'Kurikulum Sekolah'], t.kurikulum) + '</select></div></div>' +
        '<div class="medan"><label for="bagian-template">Bagian, satu per baris sesuai urutan (akhiri dengan ? bila opsional)</label><p class="kecil redup" id="bantuan-bagian-template">Petunjuk opsional: gunakan baris baru dengan dua spasi lalu <strong>Petunjuk:</strong> di bawah nama bagian. Anda bisa mengedit, memindahkan bersama nama bagian, atau menghapus baris petunjuk. Petunjuk tampil di Editor, bukan di naskah.</p><textarea id="bagian-template" name="bagian" aria-describedby="bantuan-bagian-template" style="min-height:200px" required>' + esc(teks) + '</textarea></div>' +
        (S.me.peran === 'Admin' && !t.id ? '<label><input type="checkbox" name="bawaan"> Jadikan template bawaan untuk semua guru</label>' : '') +
        '<div class="baris kanan"><button type="button" class="tombol" data-tutup>Batal</button><button class="tombol utama">Simpan</button></div></form>');
      $('#f-t', m.el).onsubmit = function (e) {
        e.preventDefault(); var d = Object.fromEntries(new FormData(e.target)); d.id = t.id; d.bawaan = !!d.bawaan;
        try { d.bagian = bacaBagianTemplate(d.bagian); } catch (err) { return toast(err.message, 'error'); }
        if (d.bagian.some(function (bagian) { return bagian.petunjuk && bagian.petunjuk.length > 500; })) return toast('Petunjuk maksimal 500 karakter per bagian. Persingkat sebelum menyimpan.', 'error');
        if (dariImpor) {
          if (!d.nama.trim() || !d.bagian.length || d.bagian.length > 20 || d.bagian.some(function (bagian) { return !bagian.nama || bagian.nama.length > 100; })) return toast('Isi nama template dan 1–20 bagian. Nama bagian maksimal 100 karakter.', 'error');
          if (new Set(d.bagian.map(function (bagian) { return bagian.nama.toLowerCase(); })).size !== d.bagian.length) return toast('Nama bagian tidak boleh sama.', 'error');
        }
        aksi(e.submitter, function () { return API.panggil('tpl.simpan', d).then(function (r) { S.tpl = r; m.tutup(); gambar(r); toast('Template disimpan.', 'sukses'); }); });
      };
    };
    var bukaImpor = function () {
      var batasKb = 500;
      var m = modal('<h2>Impor Template</h2><p>Pilih berkas Markdown (.md). Pakai # untuk nama template, ## untuk judul bagian, dan ? di akhir judul bila opsional. Jika ada, satu baris yang diawali <strong>Petunjuk:</strong> di bawah judul akan ikut diimpor. Isi contoh lainnya tidak diambil.</p>' +
        '<p><a href="assets/contoh-template-modul-ajar.md" download>Unduh Contoh Markdown</a></p><form id="f-impor"><div class="medan"><label for="berkas-template">Berkas Markdown (maks. ' + batasKb + ' KB)</label><input id="berkas-template" type="file" accept=".md" required></div>' +
        '<div class="baris kanan"><button type="button" class="tombol" data-tutup>Batal</button><button class="tombol utama">Pratinjau</button></div></form>');
      $('#f-impor', m.el).onsubmit = function (e) {
        e.preventDefault();
        var berkas = $('#berkas-template', m.el).files[0];
        if (!berkas || !/\.md$/i.test(berkas.name)) return toast('Pilih berkas dengan ekstensi .md.', 'error');
        if (berkas.size > batasKb * 1024) return toast('Ukuran berkas maksimal ' + batasKb + ' KB.', 'error');
        aksi(e.submitter, function () { return berkas.text().then(function (teks) {
          if (!m.el.isConnected || !el.isConnected) return;
          var hasil = templateDariMarkdown(teks, berkas.name);
          m.tutup(); form(hasil, true);
        }); });
      };
    };
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.id === 'b-impor') bukaImpor();
      if (b.id === 'b-baru') form({ id: '', nama: '', jenis: 'Modul Ajar', kurikulum: 'Kurikulum Merdeka', bagian: [{ nama: 'Identitas', wajib: true }] });
      if (b.dataset.ubah) form(cari(b.dataset.ubah));
      if (b.dataset.salin) { var t = cari(b.dataset.salin); form({ id: '', nama: t.nama + ' (salinan)', jenis: t.jenis, kurikulum: t.kurikulum, bagian: t.bagian }); }
      if (b.dataset.hapus) tanya('Hapus template ini? Dokumen lama tidak berubah.', 'Hapus').then(function (ya) { if (ya) aksi(b, function () { return API.panggil('tpl.hapus', { id: b.dataset.hapus }).then(function (r) { S.tpl = r; gambar(r); }); }); });
      if (b.id === 'b-banding') {
        var n = Math.max.apply(null, tpl.map(function (t) { return t.bagian.length; })), baris = '';
        for (var i = 0; i < n; i++) baris += '<tr>' + tpl.map(function (t) { return '<td>' + (t.bagian[i] ? esc(t.bagian[i].nama) + (t.bagian[i].wajib ? '*' : '') : '') + '</td>'; }).join('') + '</tr>';
        modal('<h2>Bandingkan Template</h2><div class="bungkus-tabel"><table class="tabel"><thead><tr>' + tpl.map(function (t) { return '<th>' + esc(t.nama) + '</th>'; }).join('') + '</tr></thead><tbody>' + baris + '</tbody></table></div><div class="baris kanan"><button class="tombol" data-tutup>Tutup</button></div>', { besar: true });
      }
    };
  };
  el.innerHTML = '<p class="redup">Memuat…</p>';
  muatTpl().then(gambar).catch(function (e) { toast(e.message, 'error'); });
} };

/* ---------- Profil & AI Saya ---------- */
function potongFoto(berkas) {
  return new Promise(function (ok, gagal) {
    if (!/^image\/(jpeg|png)$/.test(berkas.type)) return gagal({ message: 'Foto harus JPG atau PNG.' });
    if (berkas.size > 2 * 1024 * 1024) return gagal({ message: 'Foto maksimal 2 MB.' });
    var img = new Image(), url = URL.createObjectURL(berkas);
    img.onload = function () {
      var s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 512;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
      g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = function () { gagal({ message: 'Berkas gambar rusak.' }); }; img.src = url;
  });
}
H.profil = { render: function (el) {
  var me = S.me, medan = [['nama', 'Nama lengkap'], ['nip_nuptk', 'NIP / NUPTK (opsional)'], ['nomor_wa', 'Nomor WA'], ['sekolah', 'Sekolah'], ['mapel', 'Mata pelajaran'], ['jenjang', 'Jenjang'], ['kelas', 'Kelas'], ['fase', 'Fase']];
  el.innerHTML = kepala('Profil &amp; AI Saya', 'Email: ' + esc(me.email), '<span class="badge sukses">' + (me.peran === 'Admin' ? 'Admin' : 'Akses s.d. ' + tgl(me.berakhir)) + '</span>') +
    '<div class="kartu"><div class="baris" style="margin-bottom:16px"><div class="avatar besar" id="pratfoto">' + (S.foto ? '<img alt="" src="' + esc(S.foto) + '">' : esc(inisial(me.nama))) + '</div><div class="baris"><label class="tombol mini" style="margin:0">Unggah / ganti foto<input type="file" id="foto" accept="image/jpeg,image/png" hidden></label><button class="tombol mini bahaya" id="hapus-foto">Hapus foto</button></div></div>' +
    '<form id="f-p"><div class="grid2">' + medan.map(function (m) { return '<div class="medan"><label>' + m[1] + '</label>' + (m[0] === 'jenjang' ? '<select name="jenjang"><option value=""></option>' + opsi(['SD', 'SMP', 'SMA', 'SMK'], me.jenjang) + '</select>' : '<input name="' + m[0] + '" value="' + esc(me[m[0]]) + '" maxlength="120">') + '</div>'; }).join('') + '</div><div class="baris kanan"><button class="tombol utama">Simpan Profil</button></div></form></div>' +
    '<div class="kartu"><h2>Kunci AI Pribadi</h2><div id="kunci"><p class="redup">Memuat…</p></div></div><div class="kartu" id="akun-or"></div>';
  var setFoto = function (f) { S.foto = f; App.gambarAvatar(); $('#pratfoto', el).innerHTML = f ? '<img alt="" src="' + esc(f) + '">' : esc(inisial(S.me.nama)); };
  $('#foto', el).onchange = function () { var f = this.files[0]; this.value = ''; if (!f) return; aksi(null, function () { return potongFoto(f).then(function (u) { return API.panggil('profil.fotoSimpan', { gambar: u }).then(function () { S.me.adaFoto = true; App.simpanBoot(); setFoto(u); toast('Foto tersimpan.', 'sukses'); }); }); }); };
  $('#hapus-foto', el).onclick = function () { aksi(this, function () { return API.panggil('profil.fotoSimpan', { hapus: true }).then(function () { S.me.adaFoto = false; App.simpanBoot(); setFoto(''); }); }); };
  $('#f-p', el).onsubmit = function (e) { e.preventDefault(); var d = Object.fromEntries(new FormData(e.target)); aksi(e.submitter, function () { return API.panggil('profil.simpan', d).then(function (m) { S.me = m; App.simpanBoot(); App.gambarAvatar(); toast('Profil tersimpan.', 'sukses'); }); }); };
  var panelKunci = $('#kunci', el);
  var kunci = function (r) {
    S.jatah = r.jatah;
    panelKunci.innerHTML = '<div class="kotak">Sisa jatah AI hari ini (kunci bersama): <strong>' + r.jatah.sisa + ' / ' + r.jatah.batas + '</strong>. Kunci pribadi tidak mengurangi jatah.</div>' +
      [['gemini', 'Kunci API Gemini', 'https://aistudio.google.com/apikey'], ['groq', 'Kunci API Groq', 'https://console.groq.com/keys'], ['mistral', 'Kunci API Mistral', 'https://console.mistral.ai/api-keys']].map(function (p) {
        var tersimpan = r.kunci[p[0]];
        return '<div class="medan"><label>' + p[1] + ' · <a href="' + p[2] + '" target="_blank" rel="noopener">dapatkan kunci</a></label><div class="baris"><input type="password" autocomplete="off" data-k="' + p[0] + '" style="flex:1" placeholder="' + esc(tersimpan || 'Belum diisi') + '"><button class="tombol mini utama" data-s="' + p[0] + '">Simpan</button>' +
          '<button type="button" class="tombol mini" data-u="' + p[0] + '" data-tersimpan="' + (tersimpan ? 'ya' : 'tidak') + '" aria-label="Uji koneksi ' + p[1] + '">Uji Koneksi</button>' +
          (tersimpan ? '<button class="tombol mini bahaya" data-h="' + p[0] + '">Hapus</button>' : '') + '</div><div class="kecil redup" role="status" data-hasil-uji="' + p[0] + '"></div></div>';
      }).join('') + '<p class="kecil redup">Login Google tidak membawa kuota Gemini Anda ke aplikasi. Penyedia AI, terutama paket gratis, dapat memakai data kiriman sesuai kebijakannya.</p>';
  };
  panelKunci.onclick = function (e) {
    var uji = e.target.closest('[data-u]');
    if (uji && !uji.disabled) {
      var penyedia = uji.dataset.u, hasil = $('[data-hasil-uji="' + penyedia + '"]', panelKunci);
      if (uji.dataset.tersimpan !== 'ya') { hasil.textContent = 'Belum ada kunci tersimpan. Tempel kunci API, lalu tekan Simpan sebelum menguji.'; return; }
      if ($('[data-k="' + penyedia + '"]', panelKunci).value.trim()) { hasil.textContent = 'Simpan perubahan kunci sebelum menguji.'; return; }
      var tombol = $$('button', uji.closest('.medan'));
      tombol.forEach(function (b) { b.disabled = true; });
      hasil.textContent = 'Sedang menguji koneksi…';
      return API.panggil('profil.kunciUji', { penyedia: penyedia }).then(function (r) {
        hasil.textContent = 'Terhubung: ' + r.model + ' (' + r.ms + ' ms).';
      }).catch(function (err) {
        hasil.textContent = err.message || 'Uji koneksi gagal.';
      }).finally(function () { tombol.forEach(function (b) { b.disabled = false; }); });
    }
    var b = e.target.closest('[data-s],[data-h]'); if (!b) return; var p = b.dataset.s || b.dataset.h, v = b.dataset.s ? $('[data-k="' + p + '"]', el).value : '';
    if (b.dataset.s && !v) return toast('Tempel kuncinya dulu.');
    aksi(b, function () { return API.panggil('profil.kunci', { penyedia: p, kunci: v }).then(function (r) { kunci(r); toast(v ? 'Kunci tersimpan.' : 'Kunci dihapus.', 'sukses'); }); });
  };
  API.panggil('profil.kunci', {}).then(kunci).catch(function (e) { toast(e.message, 'error'); });
  if (window.AiAkun) AiAkun.pasang($('#akun-or', el), { api: function (a, d) { return API.mentah(a, d); }, toast: toast });
} };

/* ---------- Kritik & Saran ---------- */
function daftarKritik(r) {
  return r.length ? r.map(function (x) { return '<div class="kartu"><div class="baris"><span class="badge biru">' + esc(x.jenis) + '</span><span class="badge ' + (x.status === 'Selesai' ? 'sukses' : x.status === 'Baru' ? '' : 'awas') + '">' + esc(x.status) + '</span><span class="kecil redup">' + esc(x.menu) + ' · ' + waktu(x.dibuat) + (x.nilai ? ' · nilai ' + esc(x.nilai) + '/5' : '') + '</span></div><p style="white-space:pre-wrap;margin-top:8px">' + esc(x.pesan) + '</p>' + (x.balasan ? '<div class="kotak" style="margin-top:8px"><strong>Balasan Admin:</strong> ' + esc(x.balasan) + '</div>' : '') + '</div>'; }).join('') : '<div class="kosong">Belum ada kiriman.</div>';
}
H.kritik = { render: function (el, menuAwal) {
  el.innerHTML = kepala('Kritik &amp; Saran', 'Bantu pengembangan aplikasi selanjutnya.') + (Demo ? '<div class="kotak awas">Masukan ini benar-benar dikirim ke Admin sebagai Pengunjung Demo. Jangan sertakan data pribadi atau rahasia. Riwayat di layar hanya tersedia selama sesi Demo dan balasan Admin tidak ditampilkan di sini.</div>' : '') + '<div class="kartu"><form id="f-k"><div class="grid2"><div class="medan"><label>Jenis</label><select name="jenis">' + opsi(['Saran fitur', 'Kritik', 'Laporan masalah']) + '</select></div><div class="medan"><label>Menu terkait</label><select name="menu">' + opsi(App.menu().map(function (m) { return m[1]; }).concat(['Lainnya'])) + '</select></div></div>' +
    '<div class="medan"><label for="pesan-kritik">Pesan</label><small id="petunjuk-kritik">Apa yang membantu? Bagian mana yang masih membingungkan? Anda boleh menjawab salah satunya. Jangan sertakan data pribadi siswa atau kunci API.</small><textarea id="pesan-kritik" name="pesan" aria-describedby="petunjuk-kritik" maxlength="2000" required></textarea></div><div class="medan"><label>Penilaian (opsional)</label><select name="nilai"><option value=""></option>' + opsi(['1', '2', '3', '4', '5']) + '</select></div><div class="baris kanan"><button class="tombol utama">Kirim</button></div></form></div><div id="riwayat"><p class="redup">Memuat…</p></div>';
  if (menuAwal === 'Lainnya') $('[name="menu"]', el).value = menuAwal;
  var g = function (r) { if (el.isConnected) $('#riwayat', el).innerHTML = daftarKritik(r); };
  API.panggil('kritik.saya').then(g).catch(function (e) { toast(e.message, 'error'); });
  $('#f-k', el).onsubmit = function (e) { e.preventDefault(); var f = e.target, d = Object.fromEntries(new FormData(f)), catatDemo = Demo ? DEMO.pencatatKritik() : null; aksi(e.submitter, function () { return API.panggil(catatDemo ? 'publik.kritikDemo' : 'kritik.kirim', d).then(function (r) { var riwayat = catatDemo ? catatDemo(d) : r; f.reset(); if (el.isConnected) g(riwayat); toast('Terima kasih, masukan terkirim ke Admin.', 'sukses'); }); }); };
} };
