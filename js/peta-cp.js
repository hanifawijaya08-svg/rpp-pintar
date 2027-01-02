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

  function idBaru() {
    return 'CP-' + Array.from(crypto.getRandomValues(new Uint8Array(16)), function (byte) {
      return byte.toString(16).padStart(2, '0');
    }).join('');
  }

  function render(el) {
    var sesi = 'rpp_peta_cp_' + S.me.id;
    function sumberAwal() { return { mapel: S.me.mapel || '', fase: S.me.fase || '', elemen: '', cp: '' }; }
    var sumber = sumberAwal(), daftar = [], peta = [], id = '', versi = 0, kotor = false, konflik = false;
    var sibuk = false, memuat = false, petaDibuka = false;
    try {
      var tersimpan = JSON.parse(sessionStorage.getItem(sesi));
      if (tersimpan && tersimpan.sumber && Array.isArray(tersimpan.daftar)) {
        sumber = tersimpan.sumber; daftar = tersimpan.daftar;
        id = tersimpan.id || ''; versi = tersimpan.versi || 0; kotor = tersimpan.kotor !== false; konflik = tersimpan.konflik === true;
      }
    } catch (er) { }
    el.innerHTML = '<div class="kepala-hal"><div><a href="#/asisten">Kembali ke Asisten RPP</a><h1>Mulai dari CP</h1>' +
      '<p class="redup">Kurikulum Merdeka · Dari Capaian Pembelajaran ke Tujuan Pembelajaran</p></div></div>' +
      '<p class="kotak">Anda bisa menyimpan CP dan semua TP, termasuk yang belum disetujui. Menyimpan peta tidak membuat ATP atau Modul Ajar.' +
      (Demo ? ' Penyimpanan demo hanya simulasi di tab ini.' : '') + '</p>' +
      '<section class="kartu peta-pustaka" aria-labelledby="peta-judul-pustaka"><div class="baris antara"><h2 id="peta-judul-pustaka">Peta Pembelajaran Saya</h2>' +
      '<div class="baris"><button class="tombol" type="button" id="peta-muat-ulang">Segarkan Daftar</button><button class="tombol" type="button" id="peta-baru">Buat Peta Baru</button></div></div>' +
      '<p id="peta-info-pustaka" role="status"></p><p id="peta-pesan-buka" role="status"></p>' +
      '<div class="baris kotak peta-lanjut" id="peta-lanjut" hidden><p id="peta-ringkas-buka" role="status"></p>' +
      '<button class="tombol utama" type="button" id="peta-tinjau" aria-describedby="peta-ringkas-buka">Lanjutkan Tinjau TP</button></div>' +
      '<ul id="peta-pustaka"></ul></section>' +
      '<div class="grid2 peta-cp"><section class="kartu" aria-labelledby="judul-cp"><h2 id="judul-cp">1. Sumber CP dan elemen</h2>' +
      '<p class="redup">Tempel teks CP apa adanya. Untuk sementara, kerjakan satu elemen dalam satu draf. Jangan masukkan data pribadi siswa.</p>' +
      '<form id="peta-sumber"><fieldset id="peta-input"><div class="grid2">' +
      '<div class="medan"><label for="peta-mapel">Mata pelajaran</label><input id="peta-mapel" name="mapel" maxlength="100" required></div>' +
      '<div class="medan"><label for="peta-fase">Fase</label><select id="peta-fase" name="fase" required><option value="">Pilih fase</option>' + opsi(['A', 'B', 'C', 'D', 'E', 'F']) + '</select></div></div>' +
      '<div class="medan"><label for="peta-elemen">Elemen CP</label><input id="peta-elemen" name="elemen" maxlength="160" required></div>' +
      '<div class="medan"><label for="peta-teks-cp">Teks CP asli</label><textarea id="peta-teks-cp" name="cp" rows="9" minlength="12" maxlength="12000" required></textarea></div>' +
      '<div class="baris"><button class="tombol" type="button" id="peta-contoh">Isi Contoh Latihan</button></div></fieldset></form>' +
      '<p class="kecil redup">Contoh latihan bukan CP resmi.' + (Demo ? ' Usulan AI di demo adalah simulasi dan tidak memakai token.' : '') + '</p></section>' +
      '<section class="kartu" aria-labelledby="judul-tp"><h2 id="judul-tp" tabindex="-1">2. Susun dan tinjau TP</h2>' +
      '<p class="redup">Tulis sendiri atau minta usulan. Cocokkan kutipan dengan sumber dan periksa apakah setiap tujuan sesuai sebelum menyetujui.</p>' +
      '<div class="baris"><button class="tombol utama" type="button" id="peta-ai">' + (Demo ? 'Coba Simulasi Usulan TP' : 'Usulkan TP dengan AI') + '</button>' +
      '<button class="tombol" type="button" id="peta-manual">Tambah TP Manual</button></div>' +
      '<div class="baris peta-simpan"><button class="tombol utama" type="button" id="peta-simpan">' + (Demo ? 'Simpan Simulasi' : 'Simpan ke Akun') + '</button>' +
      '<button class="tombol" type="button" id="peta-salin" hidden>Simpan sebagai Salinan</button><span id="peta-status-simpan" class="kecil redup" aria-live="polite"></span></div>' +
      '<p id="peta-pesan" role="status"></p><p class="kecil redup" id="peta-hitung" aria-live="polite"></p><div class="peta-daftar" id="peta-daftar"></div></section></div>';
    var form = $('#peta-sumber', el), daftarEl = $('#peta-daftar', el), pesan = $('#peta-pesan', el), hitung = $('#peta-hitung', el);
    var ai = $('#peta-ai', el), manual = $('#peta-manual', el), input = $('#peta-input', el);
    var tombolSimpan = $('#peta-simpan', el), salin = $('#peta-salin', el), infoSimpan = $('#peta-status-simpan', el);
    var pustaka = $('#peta-pustaka', el), infoPustaka = $('#peta-info-pustaka', el), segarkan = $('#peta-muat-ulang', el), baru = $('#peta-baru', el);
    var lanjut = $('#peta-lanjut', el), tinjau = $('#peta-tinjau', el), ringkasBuka = $('#peta-ringkas-buka', el), pesanBuka = $('#peta-pesan-buka', el);

    function aktif() { return el.isConnected && sesi === 'rpp_peta_cp_' + (S.me && S.me.id); }
    function panggil(aksi, data) { return Promise.resolve().then(function () { return API.panggil(aksi, data); }); }

    function status(teks, gagal) {
      pesan.textContent = teks;
      pesan.className = teks ? 'kotak' + (gagal ? ' awas' : '') : '';
    }
    function simpanTab() {
      try { sessionStorage.setItem(sesi, JSON.stringify({ id: id, versi: versi, sumber: sumber, daftar: daftar, kotor: kotor, konflik: konflik })); }
      catch (er) { status('Penyimpanan tab tidak tersedia. Draf ini bisa hilang jika Anda meninggalkan halaman.', true); }
    }
    function simpan() { kotor = true; simpanTab(); kontrol(); }

    function fokusKe(target, posisi) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: posisi });
    }

    function tpBelumDisetujui() { return daftar.findIndex(function (tp) { return !tp.disetujui; }); }
    function hitungTp() { return daftar.filter(function (tp) { return tp.disetujui; }).length + ' dari ' + daftar.length + ' TP disetujui'; }

    function kontrol() {
      input.disabled = baru.disabled = sibuk;
      tombolSimpan.disabled = sibuk || konflik || (versi > 0 && !kotor);
      salin.hidden = !konflik; salin.disabled = sibuk;
      segarkan.disabled = memuat || sibuk;
      $$('[data-buka-peta]', pustaka).forEach(function (tombol) { tombol.disabled = sibuk; });
      infoSimpan.textContent = konflik ? 'Versi tersimpan sudah berubah.' : kotor || !versi ? 'Belum disimpan' : Demo ? 'Tersimpan di simulasi' : 'Tersimpan di akun';
      lanjut.hidden = !petaDibuka;
      tinjau.disabled = sibuk;
      if (petaDibuka) {
        var ringkasan = 'Peta dibuka: ' + sumber.mapel + ' · Fase ' + sumber.fase + ' · ' + sumber.elemen + '. ' +
          (daftar.length ? hitungTp() + '.' : 'Belum ada TP.');
        if (ringkasBuka.textContent !== ringkasan) ringkasBuka.textContent = ringkasan;
        var label = !daftar.length ? 'Mulai Susun TP' : tpBelumDisetujui() < 0 ? 'Lihat Semua TP' : 'Lanjutkan Tinjau TP';
        if (tinjau.textContent !== label) tinjau.textContent = label;
      }
    }

    function gambarPustaka() {
      pustaka.innerHTML = peta.map(function (item) {
        return '<li class="baris antara"><div><strong>' + esc(item.mapel) + ' · Fase ' + esc(item.fase) + '</strong><div>' + esc(item.elemen) +
          '</div><small class="redup">' + item.disetujui + ' dari ' + item.jumlahTp + ' TP disetujui · ' + esc(tgl(item.diubah)) + '</small></div>' +
          '<button class="tombol" type="button" data-buka-peta="' + esc(item.id) + '" aria-label="' + esc('Buka ' + item.mapel + ', ' + item.elemen) + '">Buka</button></li>';
      }).join('');
      kontrol();
    }

    function muatPustaka() {
      memuat = true; infoPustaka.textContent = 'Memuat daftar peta…'; kontrol();
      panggil('cp.daftar').then(function (daftarAkun) {
        if (!aktif()) return;
        var hasil = new Map(daftarAkun.map(function (item) { return [item.id, item]; }));
        peta.forEach(function (item) { if (!hasil.has(item.id) || hasil.get(item.id).versi < item.versi) hasil.set(item.id, item); });
        peta = Array.from(hasil.values()).sort(function (a, b) { return b.diubah.localeCompare(a.diubah); });
        infoPustaka.textContent = peta.length ? '' : 'Belum ada peta tersimpan.'; gambarPustaka();
      }).catch(function () {
        if (aktif()) infoPustaka.textContent = 'Daftar belum dapat dimuat. Pilih Segarkan Daftar untuk mencoba lagi.';
      }).finally(function () { memuat = false; if (aktif()) kontrol(); });
    }

    function gantiPeta() {
      return !kotor || window.confirm('Perubahan di peta saat ini belum disimpan. Lanjut tanpa menyimpan perubahan?');
    }

    function terapkanPeta(hasil, teks) {
      id = hasil.id; versi = hasil.versi; sumber = hasil.sumber; daftar = hasil.daftar;
      kotor = konflik = false; muatSumber(); simpanTab(); gambar(); status(teks);
    }

    function simpanAkun(sebagaiSalinan) {
      if (sibuk || (konflik && !sebagaiSalinan) || !sumberLengkap()) return;
      if (sebagaiSalinan || !id) { id = idBaru(); versi = 0; }
      if (sebagaiSalinan) konflik = false;
      simpanTab(); sibuk = true; gambar(); status('Menyimpan peta…');
      panggil('cp.simpan', { id: id, versi: versi, sumber: sumber, daftar: daftar }).then(function (hasil) {
        if (!aktif()) return;
        versi = hasil.versi; kotor = false;
        peta = [hasil].concat(peta.filter(function (item) { return item.id !== hasil.id; }));
        status(Demo ? 'Peta tersimpan di simulasi.' : 'Peta tersimpan di akun. Anda bisa membukanya dari Peta Pembelajaran Saya.');
        infoPustaka.textContent = ''; simpanTab(); gambarPustaka();
      }).catch(function (er) {
        if (!aktif()) return;
        konflik = er.code === 'PETA_KONFLIK' || er.code === 'PETA_HILANG'; simpanTab();
        status(er.message || 'Peta belum dapat disimpan. Silakan coba lagi.', true);
      }).finally(function () { sibuk = false; if (aktif()) gambar(); });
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
      hitung.textContent = hitungTp() + (daftar.length >= BATAS_TP ? ' · Batas 12 TP per draf.' : '');
      ai.disabled = manual.disabled = sibuk || daftar.length >= BATAS_TP;
      kontrol();
    }
    function gambar() {
      daftarEl.innerHTML = daftar.length ? daftar.map(function (tp, indeks) {
        return '<fieldset class="peta-tp" data-tp="' + indeks + '" tabindex="-1"' + (sibuk ? ' disabled' : '') + '><legend>TP ' + (indeks + 1) + '</legend>' +
          '<div class="baris"><span class="badge biru">' + esc(tp.asal) + '</span><span data-status-tp></span></div>' +
          '<div class="medan"><label for="peta-tujuan-' + indeks + '">Tujuan pembelajaran</label><textarea id="peta-tujuan-' + indeks + '" data-tp-isi="tujuan" rows="3" maxlength="600"></textarea></div>' +
          (tp.kompetensi || tp.lingkup ? '<p class="kecil redup">Analisis usulan: ' + esc([tp.kompetensi, tp.lingkup].filter(Boolean).join(' · ')) + '</p>' : '') +
          '<div class="medan"><label for="peta-kutipan-' + indeks + '">Kutipan dari CP asli</label><textarea id="peta-kutipan-' + indeks + '" data-tp-isi="kutipan" rows="2" maxlength="800" aria-describedby="peta-kutipan-info-' + indeks + '"></textarea>' +
          '<small class="redup" id="peta-kutipan-info-' + indeks + '" data-tp-kutipan></small></div>' +
          '<div class="baris"><button class="tombol" type="button" data-tp-aksi="setujui"></button><button class="tombol" type="button" data-tp-aksi="hapus">Hapus TP</button></div></fieldset>';
      }).join('') : '<p class="redup">Belum ada TP. Tambahkan secara manual atau coba usulan.</p>';
      $$('[data-tp]', daftarEl).forEach(function (kartu, indeks) {
        var tp = daftar[indeks];
        $('[data-tp-isi="tujuan"]', kartu).value = tp.tujuan;
        $('[data-tp-isi="kutipan"]', kartu).value = tp.kutipan;
        keadaan(kartu, tp);
      });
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
    segarkan.onclick = muatPustaka;
    tombolSimpan.onclick = function () { simpanAkun(false); };
    salin.onclick = function () { simpanAkun(true); };
    tinjau.onclick = function () {
      if (sibuk || !petaDibuka) return;
      var indeks = tpBelumDisetujui();
      fokusKe(indeks < 0 ? $('#judul-tp', el) : $('[data-tp="' + indeks + '"]', daftarEl), 'start');
    };
    baru.onclick = function () {
      if (!gantiPeta()) return;
      petaDibuka = false; pesanBuka.textContent = '';
      terapkanPeta({ id: '', versi: 0, sumber: sumberAwal(), daftar: [] }, 'Peta baru siap diisi.');
      form.elements.mapel.focus();
    };
    pustaka.onclick = function (ev) {
      var tombol = ev.target.closest('[data-buka-peta]');
      if (!tombol || sibuk || !gantiPeta()) return;
      var berhasil = false;
      sibuk = true; gambar(); pesanBuka.textContent = 'Membuka peta…';
      panggil('cp.ambil', { id: tombol.dataset.bukaPeta }).then(function (hasil) {
        if (!aktif()) return;
        terapkanPeta(hasil, ''); petaDibuka = berhasil = true; pesanBuka.textContent = '';
      }).catch(function (er) {
        if (aktif()) pesanBuka.textContent = er.message || 'Peta belum dapat dibuka. Silakan coba lagi.';
      }).finally(function () {
        sibuk = false;
        if (!aktif()) return;
        gambar();
        if (berhasil) {
          tinjau.focus({ preventScroll: true });
          lanjut.scrollIntoView({ block: 'nearest' });
        }
        else if (tombol.isConnected) tombol.focus();
      });
    };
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
    muatSumber(); gambar(); muatPustaka();
  }

  return { render: render, simulasi: simulasi };
})();
