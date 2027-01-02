'use strict';
var PetaCp = (function () {
  var BATAS_TP = 12;
  var contoh = { mapel: 'IPA', fase: 'D', elemen: 'Ekosistem (contoh)',
    cp: 'Murid menjelaskan hubungan antarmakhluk hidup dalam ekosistem. Murid menganalisis dampak perubahan lingkungan pada suatu rantai makanan.' };

  function simulasi(sumber) {
    if (Object.keys(contoh).some(function (nama) { return contoh[nama] !== sumber[nama]; })) {
      return { success: false, message: 'Simulasi AI hanya memakai contoh. Pilih Isi Contoh Latihan, atau tulis TP secara manual untuk CP Anda sendiri.' };
    }
    return { success: true, data: { usulan: [
      { tujuan: 'Murid menjelaskan dua hubungan antarmakhluk hidup dari satu ekosistem di sekitar sekolah.', kutipan: 'Murid menjelaskan hubungan antarmakhluk hidup dalam ekosistem.', kompetensi: 'Menjelaskan hubungan', lingkup: 'Interaksi dalam ekosistem' },
      { tujuan: 'Murid memprediksi dampak berkurangnya satu populasi terhadap organisme lain dalam sebuah rantai makanan.', kutipan: 'Murid menganalisis dampak perubahan lingkungan pada suatu rantai makanan.', kompetensi: 'Menganalisis dampak perubahan', lingkup: 'Rantai makanan dan perubahan lingkungan' }
    ] } };
  }

  function cocok(cp, kutipan) {
    var petikan = kutipan.trim().replace(/\s+/g, ' ');
    return petikan.length >= 12 && cp.replace(/\s+/g, ' ').includes(petikan);
  }

  function render(el) {
    var sesi = 'rpp_peta_cp_' + S.me.id;
    var sumber = { mapel: S.me.mapel || '', fase: S.me.fase || '', elemen: '', cp: '' }, daftar = [];
    var sibuk = false;
    try {
      var tersimpan = JSON.parse(sessionStorage.getItem(sesi));
      if (tersimpan && tersimpan.sumber && Array.isArray(tersimpan.daftar)) { sumber = tersimpan.sumber; daftar = tersimpan.daftar; }
    } catch (er) { }
    el.innerHTML = '<div class="kepala-hal"><div><a href="#/asisten">Kembali ke Asisten RPP</a><h1>Mulai dari CP</h1>' +
      '<p class="redup">Kurikulum Merdeka · Dari Capaian Pembelajaran ke Tujuan Pembelajaran</p></div><span class="badge biru">Prototipe</span></div>' +
      '<p class="kotak">Tinjau tujuan sebelum menyetujui. Draf tersimpan di tab ini, belum disimpan ke akun dan belum membuat ATP atau Modul Ajar.</p>' +
      '<div class="grid2 peta-cp"><section class="kartu" aria-labelledby="judul-cp"><h2 id="judul-cp">1. Sumber CP dan elemen</h2>' +
      '<p class="redup">Tempel teks CP apa adanya. Untuk sementara, kerjakan satu elemen dalam satu draf. Jangan masukkan data pribadi siswa.</p>' +
      '<form id="peta-sumber"><fieldset id="peta-input"><div class="grid2">' +
      '<div class="medan"><label for="peta-mapel">Mata pelajaran</label><input id="peta-mapel" name="mapel" maxlength="100" required></div>' +
      '<div class="medan"><label for="peta-fase">Fase</label><select id="peta-fase" name="fase" required><option value="">Pilih fase</option>' + opsi(['A', 'B', 'C', 'D', 'E', 'F']) + '</select></div></div>' +
      '<div class="medan"><label for="peta-elemen">Elemen CP</label><input id="peta-elemen" name="elemen" maxlength="160" required></div>' +
      '<div class="medan"><label for="peta-teks-cp">Teks CP asli</label><textarea id="peta-teks-cp" name="cp" rows="9" minlength="12" maxlength="12000" required></textarea></div>' +
      '<div class="baris"><button class="tombol" type="button" id="peta-contoh">Isi Contoh Latihan</button></div></fieldset></form>' +
      '<p class="kecil redup">Contoh latihan bukan CP resmi.' + (Demo ? ' Usulan AI di demo adalah simulasi dan tidak memakai token.' : '') + '</p></section>' +
      '<section class="kartu" aria-labelledby="judul-tp"><h2 id="judul-tp">2. Susun dan tinjau TP</h2>' +
      '<p class="redup">Tulis sendiri atau minta usulan. Cocokkan kutipan dengan sumber dan periksa apakah setiap tujuan sesuai sebelum menyetujui.</p>' +
      '<div class="baris"><button class="tombol utama" type="button" id="peta-ai">' + (Demo ? 'Coba Simulasi Usulan TP' : 'Usulkan TP dengan AI') + '</button>' +
      '<button class="tombol" type="button" id="peta-manual">Tambah TP Manual</button></div>' +
      '<p id="peta-pesan" role="status"></p><p class="kecil redup" id="peta-hitung" aria-live="polite"></p><div class="peta-daftar" id="peta-daftar"></div></section></div>';
    var form = $('#peta-sumber', el), daftarEl = $('#peta-daftar', el), pesan = $('#peta-pesan', el), hitung = $('#peta-hitung', el);
    var ai = $('#peta-ai', el), manual = $('#peta-manual', el), input = $('#peta-input', el);

    function status(teks, gagal) {
      pesan.textContent = teks;
      pesan.className = teks ? 'kotak' + (gagal ? ' awas' : '') : '';
    }
    function simpan() {
      try { sessionStorage.setItem(sesi, JSON.stringify({ sumber: sumber, daftar: daftar })); }
      catch (er) { status('Penyimpanan tab tidak tersedia. Draf ini bisa hilang jika Anda meninggalkan halaman.', true); }
    }
    function muatSumber() { Object.keys(sumber).forEach(function (nama) { form.elements[nama].value = sumber[nama]; }); }
    function sumberLengkap() {
      if (!form.reportValidity()) return false;
      if (sumber.mapel.trim() && sumber.elemen.trim() && sumber.cp.trim().length >= 12) return true;
      status('Isi mata pelajaran, elemen, dan sedikitnya 12 karakter teks CP.', true);
      return false;
    }
    function keadaan(kartu, tp) {
      var label = $('[data-status-tp]', kartu);
      label.textContent = tp.disetujui ? 'Disetujui' : 'Belum disetujui';
      label.className = 'badge' + (tp.disetujui ? ' sukses' : '');
      $('[data-tp-aksi="setujui"]', kartu).textContent = tp.disetujui ? 'Batalkan Persetujuan' : 'Setujui TP';
      $('[data-tp-kutipan]', kartu).textContent = !tp.kutipan.trim() ? 'Salin bagian CP yang mendasari TP ini.' :
        cocok(sumber.cp, tp.kutipan) ? 'Kutipan ditemukan di teks CP.' : 'Kutipan belum ditemukan di teks CP.';
    }
    function jumlah() {
      hitung.textContent = daftar.filter(function (tp) { return tp.disetujui; }).length + ' dari ' + daftar.length + ' TP disetujui' + (daftar.length >= BATAS_TP ? ' · Batas 12 TP per draf.' : '');
      ai.disabled = manual.disabled = sibuk || daftar.length >= BATAS_TP;
    }
    function gambar() {
      daftarEl.innerHTML = daftar.length ? daftar.map(function (tp, indeks) {
        return '<fieldset class="peta-tp" data-tp="' + indeks + '"' + (sibuk ? ' disabled' : '') + '><legend>TP ' + (indeks + 1) + '</legend>' +
          '<div class="baris"><span class="badge biru">' + esc(tp.asal) + '</span><span data-status-tp></span></div>' +
          '<div class="medan"><label for="peta-tujuan-' + indeks + '">Tujuan pembelajaran</label><textarea id="peta-tujuan-' + indeks + '" data-tp-isi="tujuan" rows="3" maxlength="600">' + esc(tp.tujuan) + '</textarea></div>' +
          (tp.kompetensi || tp.lingkup ? '<p class="kecil redup">Analisis usulan: ' + esc([tp.kompetensi, tp.lingkup].filter(Boolean).join(' · ')) + '</p>' : '') +
          '<div class="medan"><label for="peta-kutipan-' + indeks + '">Kutipan dari CP asli</label><textarea id="peta-kutipan-' + indeks + '" data-tp-isi="kutipan" rows="2" maxlength="800" aria-describedby="peta-kutipan-info-' + indeks + '">' + esc(tp.kutipan) + '</textarea>' +
          '<small class="redup" id="peta-kutipan-info-' + indeks + '" data-tp-kutipan></small></div>' +
          '<div class="baris"><button class="tombol" type="button" data-tp-aksi="setujui"></button><button class="tombol" type="button" data-tp-aksi="hapus">Hapus TP</button></div></fieldset>';
      }).join('') : '<p class="redup">Belum ada TP. Tambahkan secara manual atau coba usulan.</p>';
      $$('[data-tp]', daftarEl).forEach(function (kartu, indeks) { keadaan(kartu, daftar[indeks]); });
      jumlah();
    }
    function tinjauUlang() {
      var adaDisetujui = daftar.some(function (tp) { return tp.disetujui; });
      daftar.forEach(function (tp) { tp.disetujui = false; });
      $$('[data-tp]', daftarEl).forEach(function (kartu, indeks) { keadaan(kartu, daftar[indeks]); });
      jumlah();
      if (adaDisetujui) status('Sumber berubah. TP tetap ada, tetapi perlu ditinjau dan disetujui lagi.');
      simpan();
    }
    form.onsubmit = function (ev) { ev.preventDefault(); };
    form.oninput = function (ev) {
      var nama = ev.target.name;
      if (!Object.hasOwn(sumber, nama) || sumber[nama] === ev.target.value) return;
      sumber[nama] = ev.target.value;
      tinjauUlang();
    };
    $('#peta-contoh', el).onclick = function () {
      if ((sumber.cp.trim() || daftar.length) && !window.confirm('Ganti sumber dengan contoh latihan? TP yang ada tetap disimpan sebagai draf untuk ditinjau lagi.')) return;
      sumber = Object.assign({}, contoh); muatSumber(); status('Contoh latihan dimuat.'); tinjauUlang();
    };
    manual.onclick = function () {
      if (!sumberLengkap() || daftar.length >= BATAS_TP) return;
      daftar.push({ tujuan: '', kutipan: '', asal: 'Manual', disetujui: false });
      status('TP manual ditambahkan.'); simpan(); gambar(); $('#peta-tujuan-' + (daftar.length - 1), el).focus();
    };
    ai.onclick = function () {
      if (sibuk || !sumberLengkap() || daftar.length >= BATAS_TP) return;
      sibuk = input.disabled = true; gambar(); status(Demo ? 'Memuat contoh usulan…' : 'AI sedang menelaah CP…');
      API.panggil('cp.usulkan', Object.assign({}, sumber)).then(function (hasil) {
        if (!el.isConnected || sesi !== 'rpp_peta_cp_' + (S.me && S.me.id)) return;
        var ditambah = 0;
        if (hasil.jatah) S.jatah = hasil.jatah;
        hasil.usulan.forEach(function (tp) {
          if (daftar.length >= BATAS_TP || !cocok(sumber.cp, tp.kutipan) || daftar.some(function (lama) { return lama.tujuan.trim().toLowerCase() === tp.tujuan.trim().toLowerCase(); })) return;
          daftar.push(Object.assign({}, tp, { asal: Demo ? 'Contoh simulasi' : 'Usulan AI', disetujui: false })); ditambah++;
        });
        status(ditambah ? ditambah + ' usulan ditambahkan untuk ditinjau.' : 'Tidak ada usulan baru untuk ditambahkan.'); simpan();
      }).catch(function (er) {
        if (el.isConnected) status(er.message || 'Usulan belum dapat dimuat. Silakan coba lagi atau tambah TP manual.', true);
      }).finally(function () { sibuk = input.disabled = false; if (el.isConnected) gambar(); });
    };
    daftarEl.oninput = function (ev) {
      var nama = ev.target.dataset.tpIsi, kartu = ev.target.closest('[data-tp]');
      if (!kartu || (nama !== 'tujuan' && nama !== 'kutipan')) return;
      var tp = daftar[Number(kartu.dataset.tp)];
      tp[nama] = ev.target.value;
      tp.disetujui = false; keadaan(kartu, tp); jumlah(); simpan();
    };
    daftarEl.onclick = function (ev) {
      var tombol = ev.target.closest('[data-tp-aksi]');
      if (!tombol || sibuk) return;
      var kartu = tombol.closest('[data-tp]'), indeks = Number(kartu.dataset.tp), tp = daftar[indeks];
      if (tombol.dataset.tpAksi === 'hapus') {
        if (!window.confirm('Hapus TP ini?')) return;
        daftar.splice(indeks, 1); status('TP dihapus.'); simpan(); gambar(); manual.focus(); return;
      }
      if (!tp.disetujui && (!sumberLengkap() || !tp.tujuan.trim() || !cocok(sumber.cp, tp.kutipan))) {
        status('Lengkapi sumber dan tujuan, lalu tempel kutipan yang cocok dengan teks CP sebelum menyetujui.', true); return;
      }
      tp.disetujui = !tp.disetujui;
      status(tp.disetujui ? 'TP ' + (indeks + 1) + ' disetujui.' : 'Persetujuan TP dibatalkan.');
      keadaan(kartu, tp); jumlah(); simpan();
    };
    muatSumber(); gambar();
  }

  return { render: render, simulasi: simulasi };
})();
