/* Inti: API, sesi, lapisan (modal/toast), kerangka, login, router. */
'use strict';
var H = {};                       // halaman: H[nama] = { render(el, arg) }
var S = { me: null, jatah: null, dok: null, tpl: null, foto: '' };
var Demo = false;

function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function polos(h) { var d = document.createElement('div'); d.innerHTML = bersih(h); return d.textContent.replace(/\s+/g, ' ').trim(); }
/* Saring HTML di browser juga (server sudah menyaring) */
function bersih(html) {
  var izin = /^(P|BR|UL|OL|LI|STRONG|B|EM|I|U|H3|H4|TABLE|THEAD|TBODY|TR|TH|TD|DIV)$/;
  var doc = new DOMParser().parseFromString('<body>' + String(html || '') + '</body>', 'text/html');
  (function jalan(n) {
    Array.prototype.slice.call(n.childNodes).forEach(function (c) {
      if (c.nodeType === 3) return;
      if (c.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(c.tagName)) return n.removeChild(c);
      jalan(c);
      if (!izin.test(c.tagName)) { while (c.firstChild) n.insertBefore(c.firstChild, c); return n.removeChild(c); }
      while (c.attributes.length) c.removeAttribute(c.attributes[0].name);
    });
  })(doc.body);
  return doc.body.innerHTML;
}
var IKON = {
  panduan: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14',
  rumah: 'M3 11l9-7 9 7M5 10v10h14V10', chat: 'M4 5h16v11H9l-5 4z', dok: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7', jurnal: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  kotak: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM17 13v7M13.5 16.5h7', orang: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  perisai: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', saran: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.7 1 1.500 1 2.500h6c0-1 .2-1.800 1-2.500A6 6 0 0012 3z', tambah: 'M12 5v14M5 12h14', keluar: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9'
};
function ik(n) { return '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IKON[n] + '"/></svg>'; }
function logo(kelas) { return '<div class="logo ' + kelas + '" role="img" aria-label="Logo"><i class="kiri"></i><i class="kanan"></i><i class="kepala"></i><i class="topi"></i></div>'; }
function tgl(iso) { if (!iso) return '-'; return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); }
function waktu(iso) { return iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'; }
function toast(pesan, jenis) {
  if (!pesan) return; var d = document.createElement('div'); d.className = jenis === 'error' || jenis === 'bad' ? 'gagal' : (jenis || ''); d.textContent = pesan;
  $('#toast').appendChild(d); setTimeout(function () { d.remove(); }, 5000);
}
function modal(html, opsi) {
  opsi = opsi || {};
  var t = document.createElement('div'); t.className = 'tirai';
  t.innerHTML = '<div class="modal ' + (opsi.besar ? 'lebar-besar' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
  var tutup = function () { t.remove(); };
  t.addEventListener('click', function (e) {
    if (e.target.closest('[data-tutup]') || (e.target === t && !opsi.kunci)) { if (!opsi.sebelumTutup || opsi.sebelumTutup() !== false) tutup(); }
  });
  $('#modal-akar').appendChild(t);
  return { el: t.firstChild, tutup: tutup };
}
function tanya(pesan, tombol) {
  return new Promise(function (ok) {
    var m = modal('<p style="margin-bottom:16px">' + esc(pesan) + '</p><div class="baris kanan"><button class="tombol" id="t-tidak">Batal</button><button class="tombol utama" id="t-ya">' + esc(tombol || 'Ya') + '</button></div>', { kunci: true });
    $('#t-ya', m.el).onclick = function () { m.tutup(); ok(true); }; $('#t-tidak', m.el).onclick = function () { m.tutup(); ok(false); };
  });
}

/* ---------- API ---------- */
var API = {
  token: sessionStorage.getItem('rpp_token') || '',
  jalan: 0,
  mentah: function (aksi, data) {
    if (Demo) return Promise.resolve(DEMO.jalan(aksi, data || {}));
    if (!CONFIG.GAS_API_URL) return Promise.reject({ message: 'GAS_API_URL di js/config.js belum diisi.' });
    if (++API.jalan === 1) $('#bilah-muat').classList.add('jalan');
    return fetch(CONFIG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', body: JSON.stringify({ aksi: aksi, data: data || {}, token: API.token }) })
      .then(function (r) { return r.json(); })
      .catch(function () { throw { message: 'Tidak dapat terhubung ke server. Periksa koneksi.', code: 'JARINGAN' }; })
      .finally(function () { if (--API.jalan === 0) $('#bilah-muat').classList.remove('jalan'); });
  },
  panggil: function (aksi, data) {
    return API.mentah(aksi, data).then(function (r) {
      if (r.success) return r.data;
      if (r.code === 'SESI' || r.code === 'NONAKTIF') { App.keluar(r.message); }
      else if (r.code === 'KODE') { if (S.me) S.me.aktif = false; App.layarKode(); }
      throw { message: r.message, code: r.code };
    });
  }
};
/* Jalankan aksi dari tombol: nonaktifkan tombol, tampilkan galat */
function aksi(tombol, janji) {
  if (tombol) tombol.disabled = true;
  return janji().catch(function (e) { toast(e.message || 'Gagal.', 'error'); }).finally(function () { if (tombol) tombol.disabled = false; });
}

/* ---------- aplikasi ---------- */
var App = {
  clientId: '',
  mulai: function () {
    if (window.AiAkun) AiAkun.tangkap();
    window.addEventListener('hashchange', App.rute);
    var lama = null; try { lama = JSON.parse(sessionStorage.getItem('rpp_boot')); } catch (e) { }
    if (API.token && lama) {                              // muat ulang tanpa menunggu server
      App.terapkan(lama);
      API.panggil('auth.boot').then(App.terapkanDiam).catch(function (e) { toast(e.message, 'error'); });
      return;
    }
    if (API.token) API.panggil('auth.boot').then(App.terapkan).catch(function () { App.layarMasuk(); });
    else App.layarMasuk();
  },
  simpanBoot: function () { if (!Demo && S.me) sessionStorage.setItem('rpp_boot', JSON.stringify({ me: S.me, jatah: S.jatah, dokumen: S.dok })); },
  terapkanDiam: function (b) {
    var beda = JSON.stringify([b.me, b.dokumen]) !== JSON.stringify([S.me, S.dok]);
    S.me = b.me; S.jatah = b.jatah; S.dok = b.dokumen; App.simpanBoot();
    if (beda && /^#\/(beranda)?$/.test(location.hash || '#/')) App.rute();
    if (!b.me.aktif) App.layarKode();
  },
  terapkan: function (b) {
    S.me = b.me; S.jatah = b.jatah; S.dok = b.dokumen; App.simpanBoot();
    if (!S.me.aktif) return App.layarKode();
    App.kerangka(); App.rute();
    if (S.me.adaFoto && !Demo) API.panggil('profil.foto').then(function (f) { S.foto = f; App.gambarAvatar(); }).catch(function () { });
    if (window.AiAkun && !Demo) AiAkun.tangani({ api: function (a, d) { return API.mentah(a, d); }, toast: toast });
  },
  keluar: function (pesan) {
    API.token = ''; S.me = S.dok = S.tpl = null; S.foto = ''; Demo = false; H.asisten.sesi = null;
    sessionStorage.removeItem('rpp_token'); sessionStorage.removeItem('rpp_boot');
    Object.keys(localStorage).forEach(function (k) { if (k.indexOf('rpp_draf_') === 0) localStorage.removeItem(k); });
    location.hash = ''; App.layarMasuk(); toast(pesan);
  },
  layarMasuk: function () {
    $('#modal-akar').innerHTML = '';
    $('#app').innerHTML = '<div class="tengah"><div class="kartu kartu-masuk">' + logo('masuk') + '<h1 class="tulisan">MODUL AJAR<span>GURU</span></h1><p class="slogan">PANDUAN &amp; INSPIRASI MENGAJAR</p>' +
      '<p class="redup">Asisten penyusunan RPP dan Modul Ajar untuk guru</p><div id="tombol-google"><span class="redup kecil">Menyiapkan tombol Google…</span></div>' +
      '<div class="kotak kecil">Nama, email Gmail, dan profil mengajar Anda dipakai untuk menyusun dokumen. Isi dokumen tersimpan di Google Sheets milik pengelola aplikasi, dan bagian yang disusun AI dikirim ke penyedia AI. Jangan memasukkan data pribadi siswa. Kotak masuk email Anda tidak dibaca.</div>' +
      '<button class="tombol lebar" id="btn-wa">' + ik('chat') + ' Chat WA Admin</button><button class="tombol lebar" id="btn-demo">Coba Demo</button><button class="tombol lebar" id="btn-panduan">' + ik('panduan') + ' Panduan Masuk</button></div></div>';
    $('#btn-wa').onclick = App.chatWa;
    $('#btn-demo').onclick = App.mulaiDemo;
    $('#btn-panduan').onclick = H.panduan.bukaMasuk;
    API.panggil('publik.info').then(function (i) { App.clientId = i.clientId; App.tombolGoogle(); })
      .catch(function (e) { var t = $('#tombol-google'); if (t) t.innerHTML = '<span class="kotak bahaya kecil">' + esc(e.message) + '</span>'; });
  },
  muatGis: function () {
    if (window.google && google.accounts) return Promise.resolve();
    return App._gis || (App._gis = new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok;
      s.onerror = function () { App._gis = null; gagal({ message: 'Layanan login Google tidak dapat dimuat.' }); }; document.head.appendChild(s);
    }));
  },
  tombolGoogle: function () {
    App.muatGis().then(function () {
      var t = $('#tombol-google'); if (!t) return;
      if (!App.clientId) { t.innerHTML = '<span class="kotak awas kecil">GOOGLE_CLIENT_ID belum diisi di server.</span>'; return; }
      t.innerHTML = '';
      google.accounts.id.initialize({ client_id: App.clientId, callback: function (r) {
        API.panggil('auth.google', { idToken: r.credential }).then(function (h) {
          API.token = h.token; sessionStorage.setItem('rpp_token', h.token); App.terapkan(h.boot);
        }).catch(function (e) { toast(e.message, 'error'); });
      } });
      google.accounts.id.renderButton(t, { theme: 'filled_blue', size: 'large', text: 'signin_with', width: 320, locale: 'id' });
    }).catch(function (e) { toast(e.message, 'error'); });
  },
  chatWa: function () {
    var lama = Demo; Demo = false;
    var m = modal('<h2>Chat WA Admin</h2><form id="f-wa"><div class="medan"><label>Nama</label><input name="nama" required></div><div class="medan"><label>Email Gmail</label><input name="email" type="email" required></div>' +
      '<div class="medan"><label>Nomor WA</label><input name="wa" inputmode="tel" placeholder="08xxxxxxxxxx" required></div><div class="medan"><label>Pesan</label><textarea name="pesan" maxlength="600" required></textarea></div>' +
      '<div id="wa-hasil"></div><div class="baris kanan"><button type="button" class="tombol" data-tutup>Batal</button><button class="tombol utama">Kirim</button></div></form>');
    Demo = lama;
    $('#f-wa', m.el).onsubmit = function (e) {
      e.preventDefault(); var b = e.submitter, d = Object.fromEntries(new FormData(e.target));
      aksi(b, function () {
        var dm = Demo; Demo = false; var p = API.panggil('publik.chatWa', d); Demo = dm;
        return p.then(function (r) {
          if (r.terkirim) { m.tutup(); toast('Pesan terkirim. Admin akan membalas lewat WhatsApp.', 'sukses'); }
          else $('#wa-hasil', m.el).innerHTML = '<div class="kotak awas">Pesan otomatis gagal. <a href="' + esc(r.tautan) + '" target="_blank" rel="noopener">Buka WhatsApp</a></div>';
        });
      });
    };
  },
  layarKode: function () {
    $('#modal-akar').innerHTML = '';
    var habis = S.me && S.me.berakhir;
    $('#app').innerHTML = '<div class="tengah"><div class="kartu kartu-masuk"><h2>Masukkan Kode Akses</h2><p class="redup">' + esc(S.me.email) + '</p>' +
      '<div class="kotak ' + (habis ? 'awas' : '') + '">' + (habis ? 'Masa akses berakhir ' + tgl(S.me.berakhir) + '. Dokumen Anda tetap tersimpan.' : 'Akun baru memerlukan kode dari Admin.') + '</div>' +
      '<form id="f-kode"><input name="kode" placeholder="RPP-XXXX-XXXX" autocomplete="off" required style="text-align:center;text-transform:uppercase"><button class="tombol utama lebar">Aktifkan</button></form>' +
      '<button class="tombol lebar" id="btn-wa">Chat WA Admin</button><button class="tombol lebar" id="btn-panduan">' + ik('panduan') + ' Panduan Masuk</button><button class="tombol lebar" id="btn-keluar">Keluar</button></div></div>';
    $('#btn-wa').onclick = App.chatWa; $('#btn-keluar').onclick = function () { App.keluar(); };
    $('#btn-panduan').onclick = H.panduan.bukaMasuk;
    $('#f-kode').onsubmit = function (e) {
      e.preventDefault(); var k = e.target.kode.value;
      aksi(e.submitter, function () { return API.panggil('auth.aktivasi', { kode: k }).then(function (b) { toast('Akses aktif.', 'sukses'); location.hash = '#/beranda'; App.terapkan(b); }); });
    };
  },
  menu: function () {
    var m = [['beranda', 'Beranda', 'rumah'], ['asisten', 'Asisten RPP', 'chat'], ['sinta', 'Artikel SINTA', 'jurnal'], ['template', 'Template', 'kotak']];
    m.push(['panduan', 'Panduan', 'panduan']);
    if (!Demo) m.push(['kritik', 'Kritik & Saran', 'saran'], ['profil', 'Profil & AI Saya', 'orang']);
    if (!Demo && S.me.peran === 'Admin') m.push(['admin', 'Admin', 'perisai']);
    return m;
  },
  kerangka: function () {
    var tautan = function (kelas) { return App.menu().map(function (x) { return '<a class="' + kelas + '" data-nav="' + x[0] + '" href="#/' + x[0] + '">' + ik(x[2]) + '<span>' + (kelas ? x[1] : { asisten: 'Asisten', sinta: 'SINTA', kritik: 'Saran', profil: 'Profil' }[x[0]] || x[1]) + '</span></a>'; }).join(''); };
    $('#app').innerHTML = '<nav class="samping"><div class="merek"><img src="assets/logo.png" alt=""><div>' + esc(CONFIG.NAMA) + '<small>Panduan &amp; Inspirasi Mengajar</small></div></div>' +
      '<a class="tombol utama lebar" href="#/buat" style="margin-bottom:8px">' + ik('tambah') + ' Buat RPP Baru</a>' + tautan('nav') + '</nav>' +
      (Demo ? '<div class="pita">Mode Demo. Data contoh, tidak tersimpan.<button class="tombol mini utama" id="btn-minta">Minta Kode Akses</button><button class="tombol mini" id="btn-keluar-demo">Keluar Demo</button></div>' : '') +
      '<header class="atas"><div class="judul-app"><img src="assets/logo.png" alt="">' + esc(CONFIG.NAMA) + '</div><span class="redup surel">' + esc(S.me.email) + '</span><span class="badge biru">' + esc(S.me.peran) + '</span>' +
      '<button class="avatar" id="avatar" title="Profil"></button><button class="tombol mini" id="btn-logout" title="Keluar">' + ik('keluar') + '</button></header>' +
      '<main class="isi" id="isi"></main><nav class="bawah">' + tautan('') + '</nav>';
    App.gambarAvatar();
    $('#avatar').onclick = function () { if (!Demo) location.hash = '#/profil'; };
    $('#btn-logout').onclick = function () { App.keluar(); };
    if (Demo) { $('#btn-minta').onclick = App.chatWa; $('#btn-keluar-demo').onclick = function () { App.keluar(); }; }
  },
  gambarAvatar: function () {
    var a = $('#avatar'); if (!a) return;
    a.innerHTML = S.foto ? '<img alt="Foto profil" src="' + esc(S.foto) + '">' : esc(inisial(S.me.nama));
  },
  rute: function () {
    if (!S.me || !S.me.aktif || !$('#isi')) return;
    var b = (location.hash.slice(2) || 'beranda').split('/'), nama = b[0];
    if (!H[nama] || (nama === 'admin' && S.me.peran !== 'Admin') || (Demo && /^(profil|kritik|admin)$/.test(nama))) nama = 'beranda';
    if (H.editor.keluar) H.editor.keluar();
    $('#modal-akar').innerHTML = '';
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.nav === nama); });
    var el = document.createElement('div'); $('#isi').replaceChildren(el); window.scrollTo(0, 0);
    H[nama].render(el, b[1]);
  },
  mulaiDemo: function () { Demo = true; DEMO.reset(); location.hash = '#/beranda'; App.terapkan(DEMO.boot()); }
};
function inisial(n) { return String(n || '?').split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join(''); }
