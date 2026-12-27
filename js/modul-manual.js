'use strict';
var ModulManual = (function () {
  var posisiDemo = {};
  function baca() {
    if (Demo) return posisiDemo;
    try { return JSON.parse(localStorage.getItem('rpp_posisi_modul_' + S.me.id)) || {}; } catch (e) { return {}; }
  }
  function catat(dok, bagian) {
    if (dok.status !== 'Draf' || !bagian) return;
    var data = { id: dok.id, bagian: bagian.id };
    if (Demo) posisiDemo = data;
    else try { localStorage.setItem('rpp_posisi_modul_' + S.me.id, JSON.stringify(data)); } catch (e) { }
  }
  function periksa(dok) {
    return dok.isi.reduce(function (hasil, bagian, indeks) {
      var teks = polos(bagian.konten).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
      var aturan = (dok.struktur || []).find(function (item) { return item.nama === bagian.bagian; });
      var masalah = !teks && (!aturan || aturan.wajib) ? 'Bagian wajib belum diisi.' :
        /\[[Pp]erlu dikonfirmasi[^\]]*\]|\[[A-Z0-9_/]{3,}\]/.test(teks) ? 'Masih ada penanda yang perlu dilengkapi.' : '';
      if (masalah) hasil.push({ indeks: indeks, id: bagian.id, bagian: bagian.bagian, pesan: masalah });
      return hasil;
    }, []);
  }
  function tampilan() {
    try { return localStorage.getItem('rpp_gaya_modul') === 'hangat' ? 'hangat' : 'fokus'; } catch (e) { return 'fokus'; }
  }
  function ubahTampilan(gaya) {
    try { localStorage.setItem('rpp_gaya_modul', gaya); } catch (e) { }
  }
  return { baca: baca, catat: catat, periksa: periksa, tampilan: tampilan, ubahTampilan: ubahTampilan, resetDemo: function () { posisiDemo = {}; } };
})();
