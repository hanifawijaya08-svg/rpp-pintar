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
  menu: 'M4 6h16M4 12h16M4 18h16', salin: 'M8 8h11v12H8zM5 16H4V4h11v1', hapus: 'M4 7h16M10 4h4M6 7l1 13h10l1-13M10 10v7M14 10v7', buka: 'M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM12 10a2 2 0 100 4 2 2 0 000-4z',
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
    if (Demo && aksi !== 'publik.kritikDemo') return Promise.resolve(DEMO.jalan(aksi, data || {}));
    if (!CONFIG.GAS_API_URL) return Promise.reject({ message: 'GAS_API_URL di js/config.js belum diisi.' });
    if (++API.jalan === 1) $('#bilah-muat').classList.add('jalan');
    return fetch(CONFIG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', body: JSON.stringify({ aksi: aksi, data: data || {}, token: Demo ? '' : API.token }) })
      .then(function (r) { return r.json(); })
      .catch(function () { throw { message: 'Tidak dapat terhubung ke server. Periksa koneksi.', code: 'JARINGAN' }; })
      .finally(function () { if (--API.jalan === 0) $('#bilah-muat').classList.remove('jalan'); });
  },
  panggil: function (aksi, data) {
    return API.mentah(aksi, data).then(function (r) {
      if (r.success) return r.data;
      if (r.code === 'SESI' || r.code === 'NONAKTIF') { App.keluar(r.message); }
      else if (r.code === 'KODE' && S.me && S.me.aktif) {
        S.me = r.me && r.me.id === S.me.id ? r.me : Object.assign({}, S.me, { aktif: false });
        S.dok = null; App.simpanBoot(); App.layarKode(r.permintaanKode);
      }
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
    $('#chat-admin-melayang').onclick = App.chatWa;
    document.addEventListener('change', function (e) {
      if (e.target.matches('[data-pilih-gaya]')) {
        var gaya = e.target.value;
        if (['fokus', 'hangat'].indexOf(gaya) < 0) return;
        document.documentElement.dataset.gaya = gaya;
        $$('[data-pilih-gaya]').forEach(function (pilih) { pilih.value = gaya; });
        try { localStorage.setItem('rpp_gaya_modul', gaya); } catch (err) { }
        return;
      }
      if (!e.target.matches('[data-pilih-tema]')) return;
      var tema = e.target.value;
      if (['terang', 'gelap', 'senja'].indexOf(tema) < 0) return;
      document.documentElement.dataset.tema = tema;
      $$('[data-pilih-tema]').forEach(function (pilih) { pilih.value = tema; });
      try { localStorage.setItem('rpp_tema', tema); } catch (err) { }
    });
    window.addEventListener('hashchange', App.rute);
    var jedaUkuranGoogle;
    window.addEventListener('resize', function () {
      clearTimeout(jedaUkuranGoogle);
      jedaUkuranGoogle = setTimeout(App.ukuranTombolGoogle, 120);
    });
    var lama = null; try { lama = JSON.parse(sessionStorage.getItem('rpp_boot')); } catch (e) { }
    if (API.token && lama && lama.me && lama.me.aktif && (!lama.me.ujiCobaBerakhir || Date.parse(lama.me.ujiCobaBerakhir) > Date.now())) {   // muat ulang tanpa menunggu server
      App.terapkan(lama);
      API.panggil('auth.boot').then(App.terapkanDiam).catch(function (e) { toast(e.message, 'error'); });
      return;
    }
    if (API.token) API.panggil('auth.boot').then(App.terapkan).catch(function () { App.layarMasuk(); });
    else App.layarMasuk();
  },
  pilihanTema: function () {
    var tema = document.documentElement.dataset.tema || 'terang';
    return '<label class="pemilih-tema"><span>Tema</span><select data-pilih-tema aria-label="Pilih tema tampilan">' +
      [['terang', 'Terang'], ['gelap', 'Gelap'], ['senja', 'Senja']].map(function (item) { return '<option value="' + item[0] + '"' + (tema === item[0] ? ' selected' : '') + '>' + item[1] + '</option>'; }).join('') + '</select></label>';
  },
  pilihanTampilan: function () {
    var gaya = document.documentElement.dataset.gaya || 'fokus';
    return '<div class="pemilih-tampilan"><label class="pemilih-tema"><span>Gaya Tampilan</span><select data-pilih-gaya>' +
      [['fokus', 'Standar'], ['hangat', 'Klasik']].map(function (item) { return '<option value="' + item[0] + '"' + (gaya === item[0] ? ' selected' : '') + '>' + item[1] + '</option>'; }).join('') + '</select></label>' + App.pilihanTema() + '</div>';
  },
  simpanBoot: function () { if (!Demo && S.me) sessionStorage.setItem('rpp_boot', JSON.stringify({ me: S.me, jatah: S.jatah, dokumen: S.dok })); },
  terapkanDiam: function (b) {
    var beda = JSON.stringify([b.me, b.dokumen]) !== JSON.stringify([S.me, S.dok]);
    S.me = b.me; S.jatah = b.jatah; S.dok = b.dokumen; App.simpanBoot();
    if (!b.me.aktif) return App.layarKode(b.permintaanKode);
    App.tampilPitaUji();
    if (beda && /^#\/(beranda)?$/.test(location.hash || '#/')) App.rute();
  },
  terapkan: function (b) {
    S.me = b.me; S.jatah = b.jatah; S.dok = b.dokumen; App.simpanBoot();
    if (!S.me.aktif) return App.layarKode(b.permintaanKode);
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
    $('#chat-admin-melayang').hidden = true;
    $('#modal-akar').innerHTML = '';
    $('#app').innerHTML = '<main class="halaman-masuk">' +
      '<video class="video-masuk" id="video-masuk" muted loop playsinline preload="none" aria-hidden="true" poster="assets/latar-login.webp" src="assets/latar-login.mp4"></video>' +
      '<div class="susun-masuk"><section class="cerita-masuk" aria-labelledby="judul-masuk">' +
      '<div class="merek-masuk"><img src="assets/logo.png" alt=""><span>RPP Pintar</span></div>' +
      '<h1 id="judul-masuk">Siapkan RPP dan Modul Ajar sesuai kebutuhan kelas.</h1>' +
      '<p>Mulai dari template atau ceritakan kebutuhan kelas Anda ke Asisten RPP. RPP Pintar membantu menyiapkan draf yang bisa Anda sunting sebelum digunakan.</p>' +
      '<ul class="manfaat-masuk"><li>' + ik('kotak') + ' Pilih template sesuai kurikulum.</li><li>' + ik('chat') + ' Susun draf dari instruksi Anda.</li><li>' + ik('dok') + ' Tinjau, simpan, dan unduh dokumen.</li></ul>' +
      '</section><section class="panel-masuk" aria-labelledby="judul-panel-masuk">' +
      '<div class="baris antara"><span class="badge biru">AKUN GURU &amp; ADMIN</span>' + App.pilihanTampilan() + '</div><h2 id="judul-panel-masuk">Masuk ke RPP Pintar</h2><p class="redup" id="info-akses-masuk">Gunakan akun Google. Jika diminta, aktifkan akun dengan kode dari Admin.</p>' +
      '<div id="tombol-google"><span class="redup kecil">Menyiapkan tombol Google…</span></div>' +
      '<div class="opsi-masuk"><button class="tombol" id="btn-demo" type="button">Coba Demo</button><button class="tombol" id="btn-panduan" type="button">' + ik('panduan') + ' Panduan Masuk</button></div>' +
      '<details class="privasi-masuk"><summary>Bagaimana data saya digunakan?</summary><p>Nama, email Gmail, dan profil mengajar dipakai untuk menyusun dokumen. Isi dokumen tersimpan di Google Sheets milik pengelola, dan bagian yang disusun AI dikirim ke penyedia AI. Jangan masukkan data pribadi siswa. Kotak masuk email Anda tidak dibaca.</p></details>' +
      '</section><div class="kontrol-masuk"><button class="tombol" id="kontrol-video-masuk" type="button">Putar animasi latar</button></div></div></main>';
    $('#btn-demo').onclick = App.mulaiDemo;
    $('#btn-panduan').onclick = H.panduan.bukaMasuk;
    App.siapkanLatarMasuk();
    API.panggil('publik.info').then(function (i) {
      var teks = $('#info-akses-masuk');
      if (teks && i.ujiCobaHari) teks.textContent = 'Guru baru dapat mencoba gratis ' + i.ujiCobaHari + ' hari. Masuk dengan akun Google, tanpa kode akses.';
      App.clientId = i.clientId; App.tombolGoogle();
    })
      .catch(function (e) { var t = $('#tombol-google'); if (t) t.innerHTML = '<span class="kotak bahaya kecil">' + esc(e.message) + '</span>'; });
  },
  siapkanLatarMasuk: function () {
    var video = $('#video-masuk'), kontrol = $('#kontrol-video-masuk');
    var sinkron = function () { kontrol.textContent = video.paused ? 'Putar animasi latar' : 'Jeda animasi latar'; };
    var putar = function () { video.play().catch(sinkron); };
    video.addEventListener('play', sinkron);
    video.addEventListener('pause', sinkron);
    video.addEventListener('error', function () { kontrol.hidden = true; });
    kontrol.onclick = function () { if (video.paused) putar(); else video.pause(); };
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) putar();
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
      google.accounts.id.initialize({ client_id: App.clientId, callback: function (r) {
        API.panggil('auth.google', { idToken: r.credential }).then(function (h) {
          API.token = h.token; sessionStorage.setItem('rpp_token', h.token); App.terapkan(h.boot);
        }).catch(function (e) { toast(e.message, 'error'); });
      } });
      t.dataset.googleSiap = 'true';
      App.ukuranTombolGoogle();
    }).catch(function (e) { toast(e.message, 'error'); });
  },
  ukuranTombolGoogle: function () {
    var tempat = $('#tombol-google[data-google-siap]');
    if (!tempat) return;
    var lebar = Math.min(320, tempat.clientWidth);
    if (!lebar || tempat.dataset.googleLebar === String(lebar)) return;
    tempat.replaceChildren();
    google.accounts.id.renderButton(tempat, { theme: 'filled_blue', size: 'large', text: 'signin_with', width: lebar, locale: 'id' });
    tempat.dataset.googleLebar = String(lebar);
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
  mintaKode: function () {
    if (Demo) {
      tanya('Untuk mengajukan kode, keluar dari Demo dan masuk dengan akun Google. Lanjut ke halaman masuk?', 'Ke halaman masuk').then(function (ya) { if (ya) App.keluar(); });
      return;
    }
    var status = $('#status-minta-kode');
    var m = modal('<h2>Minta Kode Akses</h2><p>Permintaan akan masuk ke daftar Admin. Gunakan akun Google ini juga saat mengaktifkan kode.</p>' +
      '<p class="redup">Email cadangan: ' + esc(S.me.email) + '</p><form id="f-minta-kode"><div class="medan"><label for="minta-wa">Nomor WhatsApp (wajib)</label>' +
      '<input id="minta-wa" name="wa" type="tel" autocomplete="tel" required maxlength="25" aria-describedby="minta-wa-info" placeholder="08xxxxxxxxxx" value="' + esc(S.me.nomor_wa || '') + '"><small id="minta-wa-info">Kode dikirim lewat WhatsApp. Jika gagal, Admin bisa mengirimnya ke email Google Anda.</small></div>' +
      '<div class="baris kanan"><button type="button" class="tombol" data-tutup>Batal</button><button class="tombol utama">Ajukan Permintaan</button></div></form>');
    $('#f-minta-kode', m.el).onsubmit = function (e) {
      e.preventDefault();
      var d = Object.fromEntries(new FormData(e.target));
      aksi(e.submitter, function () {
        return API.panggil('auth.mintaKode', d).then(function (r) {
          m.tutup();
          if (status && status.isConnected) App.gambarStatusKode(r.permintaanKode || { status: 'menunggu' });
        });
      });
    };
  },
  gambarStatusKode: function (permintaan) {
    var pesan = {
      menunggu: ['Menunggu Admin', 'Permintaan sudah tercatat. Anda tidak perlu mengajukan lagi.'],
      siap: ['Kode Disiapkan', 'Admin sudah membuat kode. Tunggu pesan WhatsApp atau email, lalu masukkan kode di kolom aktivasi.'],
      whatsapp: ['Cek WhatsApp', 'Fonnte menerima pengiriman kode. Cek WhatsApp pada nomor yang Anda daftarkan.'],
      email: ['Cek Email', 'Kode sudah dikirim ke email Google Anda. Jika belum terlihat, periksa folder Spam.'],
      wa_belum_berhasil: ['Pengiriman WhatsApp Belum Berhasil', 'Admin dapat mengirim kode lewat email. Tidak perlu mengajukan ulang.'],
      dibatalkan: ['Permintaan Dibatalkan', 'Jika masih membutuhkan akses, Anda bisa mengajukan permintaan baru.']
    };
    var status = permintaan && permintaan.status;
    var info = Object.prototype.hasOwnProperty.call(pesan, status) ? pesan[status] : null;
    $('#status-minta-kode').innerHTML = info ? '<div class="kotak"><strong>' + info[0] + '</strong><div>' + info[1] + '</div></div>' : '';
    $('#btn-minta-kode').hidden = !!info && status !== 'dibatalkan';
  },
  layarKode: function (permintaan) {
    if (H.editor.keluar) H.editor.keluar();
    $('#chat-admin-melayang').hidden = true;
    $('#modal-akar').innerHTML = '';
    var habis = S.me.berakhir || S.me.ujiCobaBerakhir, ujiHabis = !S.me.berakhir && !!S.me.ujiCobaBerakhir;
    $('#app').innerHTML = '<div class="tengah"><div class="kartu kartu-masuk"><div class="baris kanan">' + App.pilihanTampilan() + '</div><h2>' + (ujiHabis ? 'Uji Coba Berakhir' : 'Masukkan Kode Akses') + '</h2><p class="redup">' + esc(S.me.email) + '</p>' +
      '<div class="kotak ' + (habis ? 'awas' : '') + '">' + (habis ? (ujiHabis ? 'Uji coba gratis berakhir ' : 'Masa akses berakhir ') + tgl(habis) + '. Dokumen yang sudah disimpan tetap ada. Minta kode akses untuk melanjutkan.' : 'Masukkan kode yang diberikan Admin untuk mengaktifkan akun Anda.') + '</div>' +
      '<button class="tombol utama lebar" id="btn-minta-kode">Minta Kode Akses</button><div class="kecil" id="status-minta-kode" role="status"></div>' +
      '<form id="f-kode"><input name="kode" aria-label="Kode akses" placeholder="Tempel kode dari Admin" autocomplete="off" required style="text-align:center;text-transform:uppercase"><button class="tombol lebar">Aktifkan</button></form>' +
      '<button class="tombol lebar" id="btn-status-kode">Segarkan Status</button>' +
      '<button class="tombol lebar" id="btn-kritik-kode" type="button">' + ik('saran') + ' Kritik &amp; Saran</button>' +
      '<button class="tombol lebar" id="btn-panduan">' + ik('panduan') + ' Panduan Masuk</button><button class="tombol lebar" id="btn-keluar">Keluar</button></div></div>';
    $('#btn-keluar').onclick = function () { App.keluar(); };
    $('#btn-minta-kode').onclick = App.mintaKode;
    $('#btn-kritik-kode').onclick = function () {
      var dialog = modal('<section></section><div class="baris kanan"><button class="tombol" type="button" data-tutup>Tutup</button></div>');
      H.kritik.render(dialog.el.firstElementChild, 'Lainnya');
    };
    var segarkan = $('#btn-status-kode');
    segarkan.onclick = function () {
      var tombolMinta = $('#btn-minta-kode');
      tombolMinta.disabled = true;
      return aksi(segarkan, function () {
        return API.panggil('auth.statusKode').then(function (r) {
          if (!segarkan.isConnected) return;
          App.gambarStatusKode(r);
          if (!r) $('#status-minta-kode').textContent = 'Belum ada permintaan kode akses.';
        });
      }).finally(function () { tombolMinta.disabled = false; });
    };
    App.gambarStatusKode(permintaan);
    $('#btn-panduan').onclick = H.panduan.bukaMasuk;
    $('#f-kode').onsubmit = function (e) {
      e.preventDefault(); var k = e.target.kode.value;
      aksi(e.submitter, function () { return API.panggil('auth.aktivasi', { kode: k }).then(function (b) { toast('Akses aktif.', 'sukses'); location.hash = '#/beranda'; App.terapkan(b); }); });
    };
  },
  menu: function () {
    var m = [['beranda', 'Beranda', 'rumah'], ['asisten', 'Asisten RPP', 'chat'], ['sinta', 'Artikel SINTA', 'jurnal'], ['template', 'Template', 'kotak']];
    m.push(['panduan', 'Panduan', 'panduan'], ['kritik', 'Kritik & Saran', 'saran']);
    if (!Demo) m.push(['profil', 'Profil & AI Saya', 'orang']);
    if (!Demo && S.me.peran === 'Admin') m.push(['admin', 'Admin', 'perisai']);
    return m;
  },
  tampilPitaUji: function () {
    var pita = $('#pita-uji-coba');
    if (!pita) return;
    var sisa = S.me.ujiCobaSisaHari;
    pita.hidden = Demo || !sisa;
    pita.classList.toggle('uji-coba-mendesak', sisa > 0 && sisa <= 3);
    pita.innerHTML = pita.hidden ? '' : '<span><strong>Uji coba gratis: ' + esc(sisa) + ' hari lagi.</strong> Akses hingga ' + tgl(S.me.ujiCobaBerakhir) + '.' +
      (sisa <= 3 ? ' Setelah uji coba berakhir, minta kode dari Admin untuk melanjutkan.' : '') + '</span>';
  },
  ajakMasukan: function () {
    var pita = $('#pita-masukan');
    if (!pita || Demo || !S.me.aktif || S.me.peran !== 'Guru' || !S.me.ujiCobaSisaHari) return;
    var kunci = 'rpp_ajak_masukan_' + S.me.id;
    if (App._ajakan === kunci) return;
    try { if (localStorage.getItem(kunci)) return; localStorage.setItem(kunci, '1'); } catch (e) { }
    App._ajakan = kunci;
    pita.hidden = false;
  },
  kerangka: function () {
    $('#chat-admin-melayang').hidden = Demo;
    var menu = App.menu(), buat = ['buat', 'Buat RPP Baru', 'tambah'];
    var singkat = { buat: 'Buat RPP', asisten: 'Asisten', sinta: 'SINTA', kritik: 'Saran', profil: 'Profil' };
    var tautan = function (item, kelas, ringkas) {
      return '<a class="' + kelas + '" data-nav="' + item[0] + '" href="#/' + item[0] + '" aria-label="' + esc(item[1]) + '" title="' + esc(item[1]) + '">' +
        ik(item[2]) + '<span>' + esc((ringkas && singkat[item[0]]) || item[1]) + '</span></a>';
    };
    $('#app').innerHTML = '<div class="kerangka-app"><button class="tutup-menu-latar" type="button" aria-label="Tutup menu" hidden></button><nav class="samping" id="menu-utama" aria-label="Menu utama"><div class="merek"><img src="assets/logo.png" alt=""><div>' + esc(CONFIG.NAMA) + '<small>Panduan &amp; Inspirasi Mengajar</small></div></div>' +
      tautan(buat, 'tombol utama lebar buat-baru') + menu.map(function (item) { return tautan(item, 'nav'); }).join('') + '</nav><div class="ruang-app">' +
      '<header class="atas"><button class="tombol tombol-menu" id="btn-menu" type="button" aria-label="Buka menu" aria-controls="menu-utama" aria-expanded="false">' + ik('menu') + '</button><a class="logo-header" href="#/beranda" aria-label="Beranda"><img src="assets/logo.png" alt=""></a><a href="#/beranda" class="judul-app"><span>' + esc(CONFIG.NAMA) + '</span></a><span class="redup surel">' + esc(S.me.email) + '</span><span class="badge biru peran-app">' + esc(S.me.peran) + '</span>' +
      (Demo ? '' : '<button class="avatar" id="avatar" type="button" aria-label="Buka profil" title="Profil"></button>') + '<button class="tombol tombol-keluar" id="btn-logout" type="button" aria-label="Keluar" title="Keluar">' + ik('keluar') + '</button>' + App.pilihanTampilan() + '</header>' +
      (Demo ? '<div class="pita"><span><strong>Mode Demo</strong> · Data contoh tidak tersimpan; Kritik &amp; Saran dikirim ke Admin.</span><div class="baris"><button class="tombol mini utama" id="btn-minta">Minta Kode Akses</button><button class="tombol mini" id="btn-keluar-demo">Keluar Demo</button></div></div>' : '') +
      '<div class="pita pita-uji-coba" id="pita-uji-coba" hidden></div><div class="pita pita-uji-coba" id="pita-masukan" hidden><span>Modul tersimpan. Bagaimana pengalaman Anda menggunakan RPP Pintar?</span><div class="baris"><a href="#/kritik" class="tombol mini" id="beri-masukan">Beri Masukan</a><button class="tombol mini" id="nanti-masukan" type="button">Nanti</button></div></div>' +
      '<main class="isi" id="isi"></main></div></div>';
    App.tampilPitaUji();
    $('#beri-masukan').onclick = $('#nanti-masukan').onclick = function () { $('#pita-masukan').hidden = true; };
    App.gambarAvatar();
    var kerangka = $('.kerangka-app'), tombolMenu = $('#btn-menu'), latar = $('.tutup-menu-latar');
    var aturMenu = function (buka) {
      kerangka.classList.toggle('menu-terbuka', buka);
      tombolMenu.setAttribute('aria-expanded', String(buka));
      tombolMenu.setAttribute('aria-label', buka ? 'Tutup menu' : 'Buka menu');
      latar.hidden = !buka;
    };
    tombolMenu.onclick = function () { aturMenu(!kerangka.classList.contains('menu-terbuka')); };
    latar.onclick = function () { aturMenu(false); tombolMenu.focus(); };
    $('#menu-utama').onclick = function (e) { if (e.target.closest('a') && window.matchMedia('(max-width: 1024px)').matches) aturMenu(false); };
    kerangka.onkeydown = function (e) { if (e.key === 'Escape' && kerangka.classList.contains('menu-terbuka')) { aturMenu(false); tombolMenu.focus(); } };
    if (!Demo) $('#avatar').onclick = function () { location.hash = '#/profil'; };
    $('#btn-logout').onclick = function () { App.keluar(); };
    if (Demo) { $('#btn-minta').onclick = App.mintaKode; $('#btn-keluar-demo').onclick = function () { App.keluar(); }; }
  },
  gambarAvatar: function () {
    var a = $('#avatar'); if (!a) return;
    a.innerHTML = S.foto ? '<img alt="Foto profil" src="' + esc(S.foto) + '">' : esc(inisial(S.me.nama));
  },
  rute: function () {
    if (!S.me || !S.me.aktif || !$('#isi')) return;
    var b = (location.hash.slice(2) || 'beranda').split('/'), nama = b[0];
    if (!H[nama] || (nama === 'admin' && S.me.peran !== 'Admin') || (Demo && /^(profil|admin)$/.test(nama))) nama = 'beranda';
    if (H.editor.keluar) H.editor.keluar();
    $('#modal-akar').innerHTML = '';
    $$('[data-nav]').forEach(function (a) {
      var aktif = a.dataset.nav === nama;
      a.classList.toggle('aktif', aktif);
      if (aktif) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var el = document.createElement('div'); el.className = 'konten-muncul'; $('#isi').replaceChildren(el); window.scrollTo(0, 0);
    H[nama].render(el, b[1]);
  },
  mulaiDemo: function () { Demo = true; DEMO.reset(); location.hash = '#/beranda'; App.terapkan(DEMO.boot()); }
};
function inisial(n) { return String(n || '?').split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join(''); }
