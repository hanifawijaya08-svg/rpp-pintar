/* =====================================================================
   ai-akun.js — Sambung akun OpenRouter per pengguna (OAuth PKCE). OPSIONAL. (skill: setup-ai-api)
   Butuh js/ai-setup.js (dimuat lebih dulu; memakai gaya & fungsi bantunya).
   Urutan pakai:
     AiAkun.tangkap();                                              // PALING AWAL saat app dimuat, sebelum router membaca URL
     await AiAkun.tangani({ api, toast, saatBerubah });             // setelah pengguna berhasil login
     AiAkun.pasang(elemen, { api, toast, konfirmasi, saatBerubah }); // di menu Akun/Profil (semua peran)
   Kunci API TIDAK pernah ada di browser: hanya code_verifier (sessionStorage) dan kode otorisasi sekali pakai.
   ===================================================================== */
(function (global) {
  'use strict';
  const SS = sessionStorage, K_VER = 'aiakun_verifier', K_KODE = 'aiakun_kode', K_HASH = 'aiakun_kembali';
  const b64url = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const acak = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
  const tantangan = async v => b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  const balik = () => location.origin + location.pathname;          // callback_url: tanpa query dan hash

  /** Mulai: buat verifier + challenge, lalu arahkan ke OpenRouter. */
  async function mulai() {
    if (!(global.crypto && crypto.subtle)) throw new Error('Peramban tidak mendukung penyambungan akun (perlu HTTPS dan peramban terbaru).');
    const v = acak(48), c = await tantangan(v);
    SS.setItem(K_VER, v); SS.setItem(K_HASH, location.hash || '');
    location.assign('https://openrouter.ai/auth?callback_url=' + encodeURIComponent(balik()) + '&code_challenge=' + encodeURIComponent(c) + '&code_challenge_method=S256');
  }
  /** Panggil paling awal: pindahkan ?code= ke sessionStorage dan bersihkan URL. Hanya bertindak bila kita yang memulai alurnya. */
  function tangkap() {
    const u = new URL(location.href), kode = u.searchParams.get('code');
    if (!kode || !SS.getItem(K_VER)) return false;                  // 'code' lain milik app → dibiarkan
    SS.setItem(K_KODE, kode);
    u.searchParams.delete('code');
    history.replaceState(null, '', u.pathname + u.search + (SS.getItem(K_HASH) || u.hash));
    return true;
  }
  /** Panggil setelah login: kirim kode + verifier ke server untuk ditukar menjadi kunci (di server). */
  async function tangani(o) {
    const kode = SS.getItem(K_KODE), v = SS.getItem(K_VER);
    if (!kode || !v) return null;
    SS.removeItem(K_KODE); SS.removeItem(K_VER); SS.removeItem(K_HASH);   // kode hanya berlaku sekali
    const toast = (o && o.toast) || AiSetup.toast;
    const r = await o.api('ai.akun.simpan', { code: kode, verifier: v });
    toast(r && r.success ? (r.message || 'Akun OpenRouter tersambung.') : ((r && r.message) || 'Gagal menyambungkan akun.'), r && r.success ? 'ok' : 'bad');
    if (r && r.success && o.saatBerubah) o.saatBerubah();
    return r;
  }

  function pasang(el, opsi) {
    if (!global.AiSetup || !AiSetup.pasangCss) throw new Error('AiAkun: muat js/ai-setup.js lebih dulu.');
    AiSetup.pasangCss();
    const esc = AiSetup.esc;
    const o = Object.assign({ toast: AiSetup.toast, konfirmasi: html => Promise.resolve(confirm(String(html).replace(/<[^>]+>/g, ''))), saatBerubah: () => { } }, opsi || {});
    if (!o.api) throw new Error('AiAkun: opsi.api wajib diisi.');
    el.classList.add('ais');
    const S = { st: null, md: null, cari: '', ket: null };
    const hasil = r => { o.toast(r && r.success ? (r.message || 'Tersimpan.') : ((r && r.message) || 'Gagal.'), r && r.success ? 'ok' : 'bad'); return !!(r && r.success); };
    const sibuk = async (btn, fn) => { const h = btn.innerHTML; btn.disabled = true; btn.innerHTML = '…'; try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = h; } };
    const tanda = x => (x.gambar === true ? ' · 📷' : x.gambar === false ? ' · teks saja' : '') + (x.gratis === true ? ' · gratis' : x.gratis === false ? ' · berbayar' : '');
    const label = x => x.id + (x.ket ? ' — ' + x.ket : x.nama ? ' — ' + x.nama : '') + tanda(x);
    const INFO = '<div class="ais-info"><span>ℹ</span><div><b>Akun AI pribadi (OpenRouter)</b><p>Pemakaian AI atas nama Anda dibayar dari <b>saldo kredit OpenRouter Anda sendiri</b>, bukan dari langganan Claude, ChatGPT, atau Gemini Pro. Model gratis (:free) memiliki batas harian. Data yang dikirim lewat akun ini mengikuti kebijakan OpenRouter dan penyedia modelnya.</p></div></div>';

    function opsiModel() {
      const m = S.md || {}, cur = S.st.model, rekm = m.rekomendasi || [], ids = new Set(rekm.map(x => x.id)), butuh = m.kebutuhan === 'gambar';
      const q = (S.cari || '').toLowerCase(), cocok = x => !q || (x.id + ' ' + (x.nama || '')).toLowerCase().indexOf(q) > -1 || x.id === cur;
      const opt = (x, mati) => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''} ${mati && x.id !== cur ? 'disabled' : ''}>${esc(label(x))}</option>`;
      const lain = (m.langsung || []).filter(x => !ids.has(x.id)).filter(cocok);
      let h = '';
      if (!rekm.concat(m.langsung || []).some(x => x.id === cur)) h += `<optgroup label="Dipakai sekarang"><option value="${esc(cur)}" selected>${esc(cur)}</option></optgroup>`;
      if (rekm.length) h += `<optgroup label="Rekomendasi">${rekm.map(x => opt(x, butuh && x.gambar === false)).join('')}</optgroup>`;
      if (butuh) {
        const g = lain.filter(x => x.gambar === true), t = lain.filter(x => x.gambar == null), n = lain.filter(x => x.gambar === false);
        if (g.length) h += `<optgroup label="Bisa membaca gambar · ${g.length} model">${g.map(x => opt(x)).join('')}</optgroup>`;
        if (t.length) h += `<optgroup label="Belum pasti bisa membaca gambar · ${t.length}">${t.map(x => opt(x)).join('')}</optgroup>`;
        if (n.length) h += `<optgroup label="Teks saja — tidak cocok untuk aplikasi ini · ${n.length}">${n.map(x => opt(x, true)).join('')}</optgroup>`;
      } else if (lain.length) h += `<optgroup label="Semua model OpenRouter · ${lain.length}">${lain.map(x => opt(x)).join('')}</optgroup>`;
      return h + '<optgroup label="Lainnya"><option value="__lain__">✎ Ketik ID model lain…</option></optgroup>';
    }
    function ketModel() {
      const m = S.md || {};
      if (S.ket) return `<span class="${S.ket.k}">${esc(S.ket.t)}</span>`;
      if (m.galat) return `<span class="bad">${esc(m.galat)}</span> · menampilkan rekomendasi.`;
      if (m.langsung) return `${m.langsung.length} model dari OpenRouter. Tekan ↻ untuk memuat ulang.`;
      return 'Memuat daftar model…';
    }
    function setKet(t, k) { S.ket = t ? { t, k: k || '' } : null; const e = el.querySelector('[data-ket]'); if (e) e.innerHTML = ketModel(); }

    function gambar() {
      const s = S.st;
      if (!s) { el.innerHTML = '<div class="ais-ket">Memuat akun AI…</div>'; return; }
      if (s.mode === 'nonaktif') { el.innerHTML = ''; return; }
      if (!s.terhubung) {
        el.innerHTML = INFO + `<div class="ais-card" style="grid-template-columns:minmax(0,1fr)">
          <div class="ais-baris"><span class="ais-nama">OpenRouter</span><span class="ais-chip bad">belum tersambung</span></div>
          <div class="ais-ket">Anda akan diarahkan ke openrouter.ai untuk masuk (mis. dengan Google), lalu menekan <b>Authorize</b>. Setelah itu Anda otomatis kembali ke aplikasi, tanpa menyalin kunci API.${s.mode === 'hanya-pribadi' ? ' <b>Fitur AI di aplikasi ini hanya berjalan setelah akun Anda tersambung.</b>' : ''}</div>
          <div class="ais-baris"><button class="ais-btn gelap" data-hubung>Hubungkan akun OpenRouter</button></div></div>`;
        return;
      }
      el.innerHTML = INFO + `<div class="ais-card" style="grid-template-columns:minmax(0,1fr)">
        <div class="ais-baris"><span class="ais-nama">OpenRouter</span><span class="ais-chip ok">tersambung</span><span class="ais-chip">${esc(s.samar)}</span>${s.dingin ? '<span class="ais-chip warn">jeda kuota</span>' : ''}</div>
        <div class="ais-model"><label class="ais-label" for="aisAkunModel">Model AI akun Anda</label>
          ${((S.md || {}).langsung || []).length > 25 ? `<input class="ais-input" data-cari placeholder="Cari model (mis. vision, free, claude)…" value="${esc(S.cari)}" style="height:36px">` : ''}
          <div class="ais-pilih"><select class="ais-select" id="aisAkunModel" data-model>${opsiModel()}</select><button class="ais-btn ikon" data-muat title="Muat ulang daftar model" aria-label="Muat ulang daftar model">↻</button></div>
          <div class="ais-baris" data-lain hidden><input class="ais-input mono ais-grow" placeholder="ID model persis, mis. openrouter/free" style="height:38px"><button class="ais-btn kecil gelap" data-pakai>Pakai</button></div>
          <div class="ais-ket" data-ket>${ketModel()}</div></div>
        <div class="ais-stat"><span>Hari ini: <b>${s.hariIni || 0}</b></span><span>Berhasil: ${s.berhasil || 0}</span><span>Gagal: ${s.gagal || 0}</span></div>
        ${s.errTerakhir ? `<div class="ais-err">${esc(s.errTerakhir)}</div>` : ''}
        <div class="ais-baris"><button class="ais-btn kecil" data-uji>⚡ Uji</button><button class="ais-btn kecil bahaya" data-putus>Putuskan akun</button><a class="ais-tautan" href="https://openrouter.ai/settings/keys" target="_blank" rel="noopener">Kelola kunci di OpenRouter ↗</a></div></div>`;
    }

    async function muat() {
      const r = await o.api('ai.akun.status', {}, { fresh: true });
      S.st = r && r.success ? r.data : { mode: 'nonaktif' }; gambar();
      if (S.st.terhubung) muatModel(false);
    }
    async function muatModel(segar) {
      const r = await o.api('ai.akun.model', { segar: !!segar });
      S.md = r && r.success ? r.data : { galat: (r && r.message) || 'Gagal memuat daftar model.' }; gambar();
      if (segar && r && r.success && !r.data.galat) o.toast((S.md.langsung || []).length + ' model dimuat dari OpenRouter.', 'ok');
    }
    async function gantiModel(model) {
      const lama = S.st.model; setKet('Menyimpan ' + model + '…');
      const r = await o.api('ai.akun.model', { pilih: model });
      if (!r || !r.success) { setKet(''); o.toast((r && r.message) || 'Gagal menyimpan model.', 'bad'); gambar(); return; }
      S.st.model = model; gambar(); o.saatBerubah(); setKet('Model disimpan. Menguji ' + model + '…');
      const u = await o.api('ai.akun.uji', {});
      setKet(u && u.success ? '✓ ' + u.message : '✗ ' + ((u && u.message) || 'Gagal.') + (lama !== model ? ' Model sebelumnya: ' + lama + '.' : ''), u && u.success ? 'ok' : 'bad');
    }

    el.onclick = async e => {
      if (e.target.closest('[data-hubung]')) { try { await mulai(); } catch (x) { o.toast(x.message, 'bad'); } return; }
      if (e.target.closest('[data-muat]')) { muatModel(true); return; }
      const pk = e.target.closest('[data-pakai]');
      if (pk) { const v = el.querySelector('[data-lain] input').value.trim(); if (v) gantiModel(v); return; }
      const u = e.target.closest('[data-uji]');
      if (u) { const r = await sibuk(u, () => o.api('ai.akun.uji', {})); setKet((r && r.success ? '✓ ' : '✗ ') + ((r && r.message) || ''), r && r.success ? 'ok' : 'bad'); hasil(r); return; }
      const pt = e.target.closest('[data-putus]');
      if (pt && await o.konfirmasi('Putuskan akun OpenRouter dari aplikasi ini? Kunci di server dihapus. Kunci di openrouter.ai <b>tetap aktif</b> sampai Anda mencabutnya di sana.', { bahaya: true, ok: 'Putuskan' })) {
        const r = await sibuk(pt, () => o.api('ai.akun.putus', {}));
        if (hasil(r)) { S.md = null; o.saatBerubah(); muat(); }
      }
    };
    el.onchange = e => {
      const s = e.target.closest('[data-model]'); if (!s) return;
      const v = s.value;
      if (v === '__lain__') { s.value = S.st.model; const row = el.querySelector('[data-lain]'); row.hidden = false; row.querySelector('input').focus(); return; }
      if (v !== S.st.model) gantiModel(v);
    };
    el.oninput = e => {
      const c = e.target.closest('[data-cari]'); if (!c) return;
      S.cari = c.value; clearTimeout(c._t);
      c._t = setTimeout(() => { const s = el.querySelector('[data-model]'); if (s) s.innerHTML = opsiModel(); }, 150);
    };
    muat();
    return { muatUlang: muat };
  }

  global.AiAkun = { tangkap, tangani, pasang, versi: '1.0.0' };
})(window);
