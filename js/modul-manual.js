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
  function barisRingkas(html) {
    var wadah = document.createElement('div'); wadah.innerHTML = bersih(html);
    wadah.querySelectorAll('br,p,div,h3,h4,li,tr').forEach(function (blok) { blok.after('\n'); });
    return wadah.textContent.split(/\n/).map(function (teks) { return teks.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  }
  function adaTeks(teks) { return teks.replace(/\[[^\]]+\]/g, '').replace(/[\s:;.,–—-]/g, '') !== ''; }
  function potongRingkas(teks, batas) {
    if (teks.length <= batas) return teks;
    var awal = teks.slice(0, batas - 1), spasi = awal.lastIndexOf(' ');
    return (spasi > batas / 2 ? awal.slice(0, spasi) : awal) + '…';
  }
  function ringkasanMengajar(dok) {
    function dariBagian(pola, utamakan) {
      var indeks = utamakan ? dok.isi.findIndex(function (bagian) { return utamakan.test(bagian.bagian.trim()); }) : -1;
      if (indeks < 0) indeks = dok.isi.findIndex(function (bagian) { return pola.test(bagian.bagian); });
      return { indeks: indeks, baris: indeks < 0 ? [] : barisRingkas(dok.isi[indeks].konten) };
    }
    var tujuan = dariBagian(/\btujuan\b/i, /^tujuan(?: pembelajaran)?$/i);
    var alat = dariBagian(/\b(media|alat|sarana|prasarana|sumber belajar)\b/i);
    var kegiatan = dariBagian(/\b(kegiatan|langkah|alur)\b.*\b(belajar|pembelajaran|mengajar)\b|^kegiatan$/i);
    var labelTujuan = /^tujuan(?: pembelajaran)?\s*(?:[:–—-]\s*|$)/i;
    var awalTujuan = tujuan.baris.findIndex(function (teks) { return labelTujuan.test(teks); });
    var isiTujuan = [];
    if (awalTujuan >= 0) {
      isiTujuan.push(tujuan.baris[awalTujuan].replace(labelTujuan, ''));
      for (var indeks = awalTujuan + 1; indeks < tujuan.baris.length; indeks++) {
        if (/^(capaian|indikator|asesmen)\b/i.test(tujuan.baris[indeks])) break;
        isiTujuan.push(tujuan.baris[indeks]);
      }
    } else {
      isiTujuan = tujuan.baris.filter(function (teks) { return !/^(capaian(?: pembelajaran)?|cp|ki[-/]kd)\s*(?:[:–—-]|$)/i.test(teks); });
    }
    var alatIsi = alat.baris.filter(function (teks) { return !/^(media|alat|sarana|prasarana|sumber belajar)(?: dan (?:sumber belajar|bahan))?\s*:?$/i.test(teks); }).filter(adaTeks);
    var tahap = [], aktif = null, polaTahap = /^(?:(?:\d+|[a-c])[.)]\s+)?(?:(?:kegiatan|bagian)\s+)?(pendahuluan|pembuka(?:an)?|inti|penutup)\s*(?=[(:–—-]|\d{1,3}\s+menit\b|$)/i;
    kegiatan.baris.forEach(function (teks) {
      var temu = polaTahap.exec(teks);
      if (temu) {
        var kata = temu[1].toLowerCase(), nama = kata === 'inti' ? 'Inti' : kata === 'penutup' ? 'Penutup' : 'Pembuka';
        var sisa = teks.slice(temu[0].length).replace(/^[:–—-]\s*/, '');
        var durasi = /^\(?\s*(\d{1,3}\s+menit)\b\s*\)?/i.exec(sisa);
        sisa = (durasi ? sisa.slice(durasi[0].length) : sisa).replace(/^\s*[:–—-]\s*/, '').trim();
        aktif = { nama: nama, durasi: durasi ? durasi[1] : '', teks: adaTeks(sisa) ? potongRingkas(sisa, 110) : '' };
        tahap.push(aktif);
      } else if (aktif && !aktif.teks && adaTeks(teks)) aktif.teks = potongRingkas(teks, 110);
    });
    var data = dok.data || {};
    function dariFormulir(teks) { return typeof teks === 'string' && adaTeks(teks) ? teks.trim() : ''; }
    var tujuanDokumen = isiTujuan.filter(adaTeks).join(' '), tujuanFormulir = dariFormulir(data.tujuan);
    var tujuanGabungan = awalTujuan < 0 && tujuan.indeks >= 0 && /\bcapaian\b/i.test(dok.isi[tujuan.indeks].bagian);
    var teksTujuan = tujuanGabungan && tujuanFormulir ? tujuanFormulir : tujuanDokumen || tujuanFormulir;
    return {
      tujuan: { indeks: tujuan.indeks, gabungan: tujuanGabungan && !tujuanFormulir && !!tujuanDokumen, teks: potongRingkas(teksTujuan, 200) },
      alat: { indeks: alat.indeks, teks: potongRingkas(alatIsi.join(' · ') || dariFormulir(data.prasarana), 200), dariFormulir: !alatIsi.length && !!dariFormulir(data.prasarana) },
      kegiatan: { indeks: kegiatan.indeks, tahap: tahap, teks: potongRingkas(kegiatan.baris.filter(adaTeks).join(' '), 200) }
    };
  }
  return { baca: baca, catat: catat, periksa: periksa, ringkasanMengajar: ringkasanMengajar, resetDemo: function () { posisiDemo = {}; } };
})();
