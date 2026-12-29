/* Menu Admin. Server menolak semua aksi ini untuk peran selain Admin. */
'use strict';
H.admin = { render: function (el, tab) {
  var T = [['pengguna', 'Pengguna'], ['kode', 'Kode Akses'], ['atur', 'Jatah & Fonnte'], ['ai', 'Penyedia AI'], ['instruksi', 'Instruksi AI'], ['kritik', 'Kritik & Saran'], ['log', 'Log']];
  if (!T.some(function (t) { return t[0] === tab; })) tab = 'pengguna';
  el.innerHTML = kepala('Admin', 'Kelola pengguna, akses, dan konfigurasi.', '<button class="tombol" type="button" id="adm-segarkan">Segarkan Data</button>') +
    '<div class="tab">' + T.map(function (t) { return '<a class="' + (t[0] === tab ? 'aktif' : '') + '" href="#/admin/' + t[0] + '">' + t[1] + '</a>'; }).join('') + '</div>' +
    '<div id="adm-status" role="status" class="kecil redup"></div><div id="adm"></div>';
  var panel = $('#adm', el), tombol = $('#adm-segarkan', el), status = $('#adm-status', el), adaEdit = false;
  panel.addEventListener('input', function () { adaEdit = true; });
  var muat = function (manual) {
    var baru = document.createElement('div');
    tombol.disabled = true;
    panel.inert = true;
    status.textContent = manual ? 'Menyegarkan data tab ini…' : 'Memuat data…';
    return Promise.resolve().then(function () { return Adm[tab](baru); }).then(function () {
      panel.replaceChildren(baru);
      adaEdit = false;
      status.textContent = manual ? 'Data tab ini sudah disegarkan.' : '';
    }).catch(function (e) {
      status.textContent = 'Data belum berhasil dimuat. Silakan coba lagi.';
      if (el.isConnected) gagal(e);
    }).finally(function () {
      panel.inert = false;
      tombol.disabled = false;
    });
  };
  tombol.onclick = function () {
    if (tombol.disabled) return;
    if (!adaEdit) return muat(true);
    tombol.disabled = true;
    return tanya('Menyegarkan tab akan mereset isian yang belum disimpan. Lanjutkan?', 'Segarkan Data').then(function (ya) {
      if (ya) return muat(true);
      tombol.disabled = false;
    });
  };
  return muat(false);
} };
function tabel(judul, baris) {
  var wadah = document.createElement('template');
  wadah.innerHTML = '<div class="bungkus-tabel"><table class="tabel kartu-hp"><thead><tr>' + judul.map(function (j) { return '<th scope="col">' + esc(j) + '</th>'; }).join('') + '</tr></thead><tbody>' + (baris || '<tr><td colspan="' + judul.length + '">Belum ada data.</td></tr>') + '</tbody></table></div>';
  wadah.content.querySelectorAll('tbody tr').forEach(function (barisTabel) {
    Array.prototype.forEach.call(barisTabel.children, function (sel, indeks) {
      if (sel.colSpan === 1 && judul[indeks]) sel.dataset.label = judul[indeks];
    });
  });
  return wadah.innerHTML;
}
function gagal(e) { toast(e.message, 'error'); }
var Adm = {
  pengguna: function (el) {
    var muat = function () {
      return API.panggil('admin.pengguna').then(function (r) {
        el.innerHTML = tabel(['Nama', 'Email', 'Peran', 'Status', 'Akses s.d.', 'Dokumen', 'AI hari ini', 'Aksi'], r.map(function (u) {
          var masa = u.peran === 'Admin' ? 'Selalu' : u.ujiCobaBerakhir && !u.berakhir ? 'Uji coba: ' + tgl(u.ujiCobaBerakhir) : tgl(u.berakhir);
          return '<tr><td><button class="tombol mini" data-foto="' + (u.adaFoto ? esc(u.id) : '') + '">' + esc(inisial(u.nama)) + '</button> ' + esc(u.nama) + '</td><td>' + esc(u.email) + '</td><td><span class="badge ' + (u.peran === 'Admin' ? 'biru' : '') + '">' + esc(u.peran) + '</span></td><td><span class="badge ' + (u.status === 'Aktif' ? 'sukses' : 'bahaya') + '">' + esc(u.status) + '</span></td><td>' + masa + '</td><td>' + u.dokumen + '</td><td>' + u.aiHariIni + '</td><td><div class="baris">' +
            (u.id === S.me.id ? '' : '<button class="tombol mini" data-id="' + esc(u.id) + '" data-status="' + (u.status === 'Aktif' ? 'Nonaktif' : 'Aktif') + '">' + (u.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button><button class="tombol mini" data-id="' + esc(u.id) + '" data-peran="' + (u.peran === 'Admin' ? 'Guru' : 'Admin') + '">Jadikan ' + (u.peran === 'Admin' ? 'Guru' : 'Admin') + '</button>') + '</div></td></tr>';
        }).join(''));
      });
    };
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.foto) return aksi(b, function () { return API.panggil('profil.foto', { id: b.dataset.foto }).then(function (f) { modal('<img alt="Foto" src="' + esc(f) + '" style="width:100%"><div class="baris kanan"><button class="tombol" data-tutup>Tutup</button></div>'); }); });
      if (!b.dataset.id) return;
      tanya(b.textContent + ' pengguna ini?', 'Ya').then(function (ya) { if (ya) aksi(b, function () { return API.panggil('admin.penggunaUbah', { id: b.dataset.id, status: b.dataset.status, peran: b.dataset.peran }).then(muat); }); });
    };
    return muat();
  },
  kode: function (el) {
    el.innerHTML = '<div class="kartu"><h2>Permintaan &amp; Kode Akses</h2>' +
      '<p class="redup">Permintaan baru tampil paling atas. Pilih masa dan kanal, lalu klik Buat Kode. Masa akses dihitung sejak guru mengaktifkan kode.</p><div id="kd"><p class="redup">Memuat…</p></div></div>' +
      '<details class="kartu"><summary>Buat Kode Manual</summary><form id="f-kd"><div class="grid2"><div class="medan"><label>Masa berlaku</label><input name="durasi" type="number" min="1" max="60" value="6" required></div><div class="medan"><label>Satuan</label><select name="satuan"><option value="bulan">Bulan</option><option value="tahun">Tahun</option></select></div>' +
      '<div class="medan"><label>Nama guru</label><input name="nama" required></div><div class="medan"><label>Nomor WA</label><input name="wa" inputmode="tel"></div><div class="medan"><label>Email</label><input name="email" type="email"></div></div><div class="baris kanan"><button class="tombol utama">Buat Kode</button></div></form></details>';
    var muat = function () {
      return API.panggil('admin.kode').then(function (r) {
        $('#kd', el).innerHTML = tabel(['Penerima', 'Masa', 'Dipakai', 'Berakhir', 'Status', 'Kirim', 'Aksi'], r.map(function (k) {
          var habisDekat = k.status === 'Aktif' && new Date(k.berakhir) - Date.now() < 30 * 864e5;
          var tunggu = k.permintaan && k.status === 'Menunggu', siap = k.permintaan && k.status === 'Belum dipakai';
          var kontak = esc(k.email || k.wa) + (k.permintaan && k.wa ? '<br>WA: ' + esc(k.wa) : '') + (k.permintaan ? '<br>Diminta ' + tgl(k.dibuat) : '');
          var masa = tunggu ? '<div class="baris"><input name="durasi" type="number" aria-label="Lama akses" min="1" max="60" value="6" required style="width:5em"><select name="satuan" aria-label="Satuan masa akses" style="width:auto"><option value="bulan">Bulan</option><option value="tahun">Tahun</option></select></div>' : (k.durasi ? esc(k.durasi) + ' ' + esc(k.satuan) : '-');
          var kanal = k.wa && !/Email|Gagal \(WA\)/.test(k.statusKirim) ? 'WA' : 'Email';
          var statusKirim = k.statusKirim === 'WA' ? 'Diterima Fonnte' : k.statusKirim === 'Email' ? 'Terkirim via Email' : k.statusKirim;
          var kirim = (tunggu || siap ? '<select name="kanal" aria-label="Kanal pengiriman" style="width:auto">' +
            (k.wa ? '<option value="WA"' + (kanal === 'WA' ? ' selected' : '') + '>WA (Fonnte)</option>' : '') + '<option value="Email"' + (kanal === 'Email' ? ' selected' : '') + '>Email</option></select>' : '') +
            (statusKirim ? '<div class="kecil redup">' + esc(statusKirim) + '</div>' : tunggu || siap ? '' : '-');
          var id = esc(k.id);
          return '<tr><td>' + esc(k.nama) + '<div class="kecil redup">' + kontak + '</div></td><td>' + masa + '</td><td>' + esc(k.dipakai || '-') + '</td><td>' + tgl(k.berakhir) + (habisDekat ? ' <span class="badge awas">segera habis</span>' : '') + '</td><td><span class="badge ' + (k.status === 'Aktif' ? 'sukses' : k.status === 'Dicabut' ? 'bahaya' : tunggu ? 'awas' : '') + '">' + esc(k.status) + '</span></td><td>' + kirim + '</td><td><div class="baris">' +
            (tunggu ? '<button class="tombol utama mini" data-id="' + id + '" data-a="siapkan">Buat Kode</button>' : '') +
            (siap ? '<button class="tombol utama mini" data-id="' + id + '" data-a="kirim">' + (/^(WA|Email)$/.test(k.statusKirim) ? 'Kirim Ulang' : 'Kirim Kode') + '</button>' : '') +
            (k.status === 'Dicabut' ? '' : (tunggu ? '' : '<button class="tombol mini" data-id="' + id + '" data-a="perpanjang">Perpanjang</button>') + '<button class="tombol mini bahaya" data-id="' + id + '" data-a="' + (tunggu ? 'batalkan">Batalkan' : 'cabut">Cabut') + '</button>') + '</div></td></tr>';
        }).join(''));
      });
    };
    $('#kd', el).onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return; var id = b.dataset.id;
      if (b.dataset.a === 'siapkan') {
        var baris = b.closest('tr'), durasi = $('[name="durasi"]', baris), satuan = $('[name="satuan"]', baris).value;
        durasi.max = satuan === 'tahun' ? 10 : 60;
        if (!durasi.reportValidity()) return;
        return aksi(b, function () {
          return API.panggil('admin.kodeSiapkan', { id: id, durasi: durasi.value, satuan: satuan, kanal: $('[name="kanal"]', baris).value }).then(function () {
            toast('Kode siap dikirim.', 'sukses'); return muat();
          });
        });
      }
      if (b.dataset.a === 'kirim') {
        var d = { id: id, kanal: $('[name="kanal"]', b.closest('tr')).value };
        return aksi(b, function () { return d.kanal === 'WA' ? kirimKodeFonnte(d.id, muat) : bukaEmailKode(d.id, muat); });
      }
      if (b.dataset.a === 'cabut' || b.dataset.a === 'batalkan') {
        var batal = b.dataset.a === 'batalkan';
        return tanya(batal ? 'Batalkan permintaan kode ini?' : 'Cabut kode ini? Akses guru yang memakainya berhenti.', batal ? 'Batalkan Permintaan' : 'Cabut').then(function (ya) {
          if (ya) return aksi(b, function () { return API.panggil('admin.kodeUbah', { id: id, aksi: b.dataset.a }).then(muat); });
        });
      }
      var m = modal('<h2>Perpanjang</h2><form id="f-pj"><div class="grid2"><input name="durasi" type="number" min="1" max="60" value="6"><select name="satuan"><option value="bulan">Bulan</option><option value="tahun">Tahun</option></select></div><div class="baris kanan" style="margin-top:12px"><button type="button" class="tombol" data-tutup>Batal</button><button class="tombol utama">Perpanjang</button></div></form>');
      $('#f-pj', m.el).onsubmit = function (ev) { ev.preventDefault(); var d = Object.fromEntries(new FormData(ev.target)); d.id = id; d.aksi = 'perpanjang'; aksi(ev.submitter, function () { return API.panggil('admin.kodeUbah', d).then(function () { m.tutup(); toast('Diperpanjang.', 'sukses'); return muat(); }); }); };
    };
    $('#f-kd', el).onsubmit = function (e) {
      e.preventDefault(); var f = e.target, d = Object.fromEntries(new FormData(f));
      aksi(e.submitter, function () { return API.panggil('admin.kodeBuat', d).then(function (k) { f.reset(); hasilKode(k, muat); return muat(); }); });
    };
    return muat();
  },
  atur: function (el) {
    return API.panggil('admin.atur').then(function (a) {
      el.innerHTML = '<div class="kartu"><form id="f-a"><div class="grid2"><div class="medan"><label>Jatah AI bersama per guru per hari</label><input name="jatah" type="number" min="0" value="' + esc(a.jatah) + '"></div><div class="medan"><label>Batas total pesan Chat WA per hari</label><input name="batasWa" type="number" min="0" value="' + esc(a.batasWa) + '"></div>' +
        '<div class="medan"><label>Nomor WA Admin</label><input name="waAdmin" value="' + esc(a.waAdmin) + '" placeholder="08xxxxxxxxxx"></div><div class="medan"><label>Alamat aplikasi (dicantumkan di pesan kode)</label><input name="appUrl" value="' + esc(a.appUrl) + '" placeholder="https://…"></div></div>' +
        '<div class="medan"><label>Token Fonnte</label><input name="fonnte" type="password" autocomplete="off" placeholder="' + esc(a.fonnte || 'Belum diisi') + '"></div><div class="baris kanan"><button class="tombol utama">Simpan</button></div></form></div>';
      $('#f-a', el).onsubmit = function (e) { e.preventDefault(); var d = Object.fromEntries(new FormData(e.target)); aksi(e.submitter, function () { return API.panggil('admin.aturSimpan', d).then(function () { toast('Pengaturan disimpan.', 'sukses'); return Adm.atur(el); }); }); };
    });
  },
  ai: function (el) {
    var w = document.createElement('div'); el.appendChild(w);
    return AiSetup.pasang(w, { api: function (a, d) { return API.mentah(a, d); }, toast: toast }).siap.then(function (r) {
      if (!r.success) throw new Error(r.message || 'Daftar penyedia AI gagal dimuat.');
    });
  },
  instruksi: function (el) {
    var NAMA = { penyusun: 'Penyusun RPP', halus: 'Haluskan Bahasa', sinta: 'Artikel SINTA', audit: 'Audit dan pemeriksaan' }, f = 'penyusun', semua = [];
    var gambar = function (r) {
      semua = r; var v = r.filter(function (x) { return x.fungsi === f; }).sort(function (a, b) { return b.versi - a.versi; }), akt = v.filter(function (x) { return x.aktif; })[0] || v[0];
      el.innerHTML = '<div class="kartu"><div class="medan"><label>Fungsi</label><select id="fn">' + Object.keys(NAMA).map(function (k) { return '<option value="' + k + '"' + (k === f ? ' selected' : '') + '>' + NAMA[k] + '</option>'; }).join('') + '</select></div>' +
        '<div class="medan"><label>Isi instruksi</label><textarea id="isi-ins" style="min-height:260px">' + esc(akt ? akt.isi : '') + '</textarea></div><div class="medan"><label>Contoh masukan untuk uji</label><textarea id="contoh"></textarea></div>' +
        '<div class="baris kanan"><button class="tombol" id="b-uji">Uji</button><button class="tombol utama" id="b-simpan">Simpan versi baru</button></div><div id="uji-hasil" style="white-space:pre-wrap"></div></div>' +
        v.map(function (x) { return '<div class="temuan baris antara"><span>Versi ' + esc(x.versi) + ' · ' + waktu(x.waktu) + (x.aktif ? ' <span class="badge sukses">aktif</span>' : '') + '</span>' + (x.aktif ? '' : '<button class="tombol mini" data-p="' + esc(x.id) + '">Pulihkan</button>') + '</div>'; }).join('');
      $('#fn', el).onchange = function () { f = this.value; gambar(semua); };
      $('#b-simpan', el).onclick = function () { var t = $('#isi-ins', el).value; aksi(this, function () { return API.panggil('admin.instruksiSimpan', { fungsi: f, isi: t }).then(function (r) { gambar(r); toast('Versi baru disimpan.', 'sukses'); }); }); };
      $('#b-uji', el).onclick = function () { var d = { isi: $('#isi-ins', el).value, contoh: $('#contoh', el).value }; aksi(this, function () { return API.panggil('admin.instruksiUji', d).then(function (t) { $('#uji-hasil', el).textContent = t; }); }); };
      $$('[data-p]', el).forEach(function (b) { b.onclick = function () { aksi(b, function () { return API.panggil('admin.instruksiPulihkan', { id: b.dataset.p }).then(gambar); }); }; });
    };
    return API.panggil('admin.instruksi').then(gambar);
  },
  kritik: function (el) {
    var STATUS = ['Baru', 'Dipertimbangkan', 'Dikerjakan', 'Selesai', 'Tidak dilanjutkan'], semua = [];
    el.innerHTML = '<div class="kartu"><div class="grid2"><select id="fj"><option value="">Semua jenis</option>' + opsi(['Saran fitur', 'Kritik', 'Laporan masalah']) + '</select><select id="fs"><option value="">Semua status</option>' + opsi(STATUS) + '</select></div><div class="baris kanan" style="margin-top:8px"><button class="tombol mini" id="b-x">Unduh Excel (CSV)</button></div></div><div id="ks"></div>';
    var saring = function () { return semua.filter(function (x) { return (!$('#fj', el).value || x.jenis === $('#fj', el).value) && (!$('#fs', el).value || x.status === $('#fs', el).value); }); };
    var gambar = function () {
      $('#ks', el).innerHTML = saring().map(function (x) { return '<div class="kartu" data-id="' + esc(x.id) + '"><div class="baris"><strong>' + esc(x.nama) + '</strong><span class="badge biru">' + esc(x.jenis) + '</span><span class="kecil redup">' + esc(x.menu) + ' · ' + waktu(x.dibuat) + (x.nilai ? ' · ' + esc(x.nilai) + '/5' : '') + '</span></div><p style="white-space:pre-wrap;margin:8px 0">' + esc(x.pesan) + '</p><textarea placeholder="Balasan…">' + esc(x.balasan) + '</textarea><div class="baris kanan" style="margin-top:8px"><select style="width:auto">' + opsi(STATUS, x.status) + '</select><button class="tombol mini utama">Simpan</button></div></div>'; }).join('') || '<div class="kosong">Belum ada kiriman.</div>';
    };
    $('#fj', el).onchange = $('#fs', el).onchange = gambar;
    $('#ks', el).onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var k = b.closest('[data-id]'), d = { id: k.dataset.id, status: $('select', k).value, balasan: $('textarea', k).value };
      aksi(b, function () { return API.panggil('admin.kritikBalas', d).then(function () { semua.forEach(function (x) { if (x.id === d.id) { x.status = d.status; x.balasan = d.balasan; } }); toast('Tersimpan.', 'sukses'); }); });
    };
    $('#b-x', el).onclick = function () {
      var sel = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      var b = [['Tanggal', 'Nama', 'Jenis', 'Menu', 'Pesan', 'Nilai', 'Status', 'Balasan']].concat(saring().map(function (x) { return [tgl(x.dibuat), x.nama, x.jenis, x.menu, x.pesan, x.nilai, x.status, x.balasan]; }));
      unduhBlob(new Blob(['\ufeff' + b.map(function (r) { return r.map(sel).join(','); }).join('\r\n')], { type: 'text/csv' }), 'kritik_saran.csv');
    };
    return API.panggil('admin.kritik').then(function (r) { semua = r; gambar(); });
  },
  log: function (el) { return API.panggil('admin.log').then(function (r) { el.innerHTML = tabel(['Waktu', 'Email', 'Aksi', 'Objek', 'Hasil'], r.map(function (x) { return '<tr><td>' + waktu(x.waktu) + '</td><td>' + esc(x.email) + '</td><td>' + esc(x.aksi) + '</td><td>' + esc(x.objek) + '</td><td>' + esc(x.hasil) + '</td></tr>'; }).join('')); }); }
};
function kirimKodeFonnte(id, muat) {
  return API.panggil('admin.kodeFonnte', { id: id }).then(function () {
    toast('Pesan diterima Fonnte untuk dikirim lewat WhatsApp.', 'sukses');
    return muat();
  }, function (e) {
    if (e.code !== 'FONNTE_GAGAL') throw e;
    var m = modal('<h2>Pengiriman WhatsApp Belum Berhasil</h2><p>' + esc(e.message) + '</p>' +
      '<div class="baris kanan"><button class="tombol" data-tutup>Tutup</button><button class="tombol utama" id="kd-pakai-email">Pakai Email</button></div>');
    $('#kd-pakai-email', m.el).onclick = function () { return aksi(this, function () { return bukaEmailKode(id, muat, m.tutup); }); };
    return muat();
  });
}
function bukaEmailKode(id, muat, sebelumBuka) {
  var d = { id: id };
  return API.panggil('admin.kodePesan', d).then(function (r) {
    if (sebelumBuka) sebelumBuka();
    kirimKodePermintaan(d, r, muat);
  });
}
function kirimKodePermintaan(d, r, muat) {
  var emailTerkirim = false;
  var m = modal('<h2>Kirim Kode via Email</h2><p>Penerima: <strong>' + esc(r.kontak) + '</strong></p>' +
    '<p>Kode dikirim dari Gmail Admin. Status diperbarui setelah Gmail menerima pengiriman.</p>' +
    '<div class="baris kanan"><button class="tombol" data-tutup>Tutup</button><button class="tombol utama" id="kd-konfirmasi">Kirim via Gmail</button></div>');
  var konfirmasi = $('#kd-konfirmasi', m.el);
  konfirmasi.onclick = function () {
    return aksi(konfirmasi, function () {
      var kirim = emailTerkirim ? Promise.resolve() : Gmail.token().then(function (token) {
        return Gmail.kirim(token, r.kontak, 'Kode akses ' + CONFIG.NAMA, r.pesan);
      }).then(function () { emailTerkirim = true; konfirmasi.textContent = 'Catat Status Terkirim'; });
      return kirim.then(function () { return API.panggil('admin.kodeKonfirmasi', d); }).then(function () {
        m.tutup(); toast('Pengiriman tercatat.', 'sukses'); return muat();
      });
    });
  };
}
/* Kode hanya tampil sekali di layar ini */
function hasilKode(k, muat) {
  var terkirim = false;
  var m = modal('<h2>Kode Akses Dibuat (tampil sekali)</h2><div class="kode-besar">' + esc(k.kode) + '</div><div id="kd-info"></div><div class="baris"><button class="tombol utama" id="kd-wa"' + (k.wa ? '' : ' disabled') + '>Kirim WA (Fonnte)</button><button class="tombol aksen" id="kd-email"' + (k.email ? '' : ' disabled') + '>Kirim Email</button><button class="tombol" id="kd-salin">Salin Kode</button><button class="tombol" data-tutup>Close</button></div>', {
    kunci: true,
    sebelumTutup: function () {
      if (terkirim) return true;
      tanya('Kode belum dikirim atau disalin, dan tidak bisa dilihat lagi. Tetap tutup? (Anda perlu mencabutnya lalu membuat yang baru.)', 'Tetap tutup').then(function (ya) { if (ya) m.tutup(); });
      return false;
    }
  });
  var info = function (t, jenis) { $('#kd-info', m.el).innerHTML = '<div class="kotak ' + (jenis || '') + '">' + esc(t) + '</div>'; };
  $('#kd-wa', m.el).onclick = function () {
    aksi(this, function () { return API.panggil('admin.kodeWa', { id: k.id, kode: k.kode }).then(function () { terkirim = true; info('Terkirim lewat WhatsApp.'); muat(); }).catch(function (e) { info(e.message, 'bahaya'); muat(); }); });
  };
  $('#kd-email', m.el).onclick = function () {
    var b = this, izin = Gmail.token();
    aksi(b, function () {
      return izin.then(function (t) { return Gmail.kirim(t, k.email, 'Kode akses ' + CONFIG.NAMA, k.pesan); })
        .then(function () { terkirim = true; info('Terkirim dari Gmail Anda ke ' + k.email + '.'); return API.panggil('admin.kodeCatat', { id: k.id, berhasil: true }).then(muat); })
        .catch(function (e) { info(e.message, 'bahaya'); API.panggil('admin.kodeCatat', { id: k.id, berhasil: false }).catch(function () { }); });
    });
  };
  $('#kd-salin', m.el).onclick = function () { aksi(this, function () { return salin(k.kode).then(function () { terkirim = true; toast('Kode tersalin.', 'sukses'); }); }); };
}
