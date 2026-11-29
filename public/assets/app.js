(function () {
  'use strict';
  var P = window.__MB.prefix, DATA = null;
  try { DATA = JSON.parse(document.getElementById('catalog-data').textContent); } catch (e) {}
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var MY_KEY = 'mb_mylist', CONT_KEY = 'mb_continue';
  var LIST = { get:function(){ return store.get(MY_KEY); }, set:function(v){ store.set(MY_KEY,v); } };
  var CONT = { get:function(){ return store.get(CONT_KEY); }, set:function(v){ store.set(CONT_KEY,v); } };

  /* NAV */
  var nav = $('#nav');
  function navScroll() { nav.classList.toggle('solid', window.scrollY > 60); }
  window.addEventListener('scroll', navScroll, { passive:true }); navScroll();
  var drawer = $('#drawer');
  $('#menu-open').addEventListener('click', function () { drawer.classList.add('open'); });
  $('#drawer-close').addEventListener('click', function () { drawer.classList.remove('open'); });
  $$('#drawer a').forEach(function (a) { a.addEventListener('click', function () { drawer.classList.remove('open'); }); });

  /* SEARCH */
  var ov = $('#search-overlay'), input = $('#search-input'), body = $('#search-body'), timer;
  $('#search-open').addEventListener('click', function () { ov.classList.add('open'); setTimeout(function () { input.focus(); }, 120); });
  $('#search-close').addEventListener('click', function () { ov.classList.remove('open'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { ov.classList.remove('open'); $('#modal').classList.remove('open'); drawer.classList.remove('open'); } });
  input.addEventListener('input', function () {
    clearTimeout(timer); var q = input.value.trim();
    if (!q) { body.innerHTML = '<p class="search-hint">Mulai ketik untuk mencari…</p>'; return; }
    body.innerHTML = '<p class="search-hint">Mencari…</p>';
    timer = setTimeout(function () {
      fetch(P + '/api/search?q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {
        var items = (j.items || []).slice(0, 20);
        body.innerHTML = items.length ? items.map(function (x, i) {
          var poster = x.poster || (DATA && DATA.rows.reduce(function (a, r) { var f = r.items.find(function (y) { return y.id === x.id; }); return f && f.poster ? f.poster : a; }, '')) || P + '/assets/no-poster.svg';
          return '<div class="search-item" data-i="' + i + '" data-path="' + esc(x.path) + '" data-id="' + esc(x.id) + '" data-backdrop="' + esc(x.backdrop || poster) + '" data-rating="' + esc(x.rating || '') + '" data-year="' + esc(x.year || '') + '" data-genre="' + esc(x.genre || '') + '"><img loading="lazy" src="' + esc(poster) + '" alt="" onerror="this.onerror=null;this.src=\'' + P + '/assets/no-poster.svg\'"><div><div class="si-title">' + esc(x.word) + '</div><div class="si-sub">' + esc(x.title || 'MovieBox') + '</div></div></div>';
        }).join('') : '<p class="search-hint">Tidak ada hasil.</p>';
        $$('.search-item', body).forEach(function (el, i) { el.addEventListener('click', function () {
          ov.classList.remove('open'); var it = items[i];
          if (it && it.path) openDetail({ id:it.id, path:it.path, title:it.title||it.word, poster:it.poster, backdrop:it.backdrop, rating:it.rating, year:it.year, genre:it.genre });
        }); });
      }).catch(function () { body.innerHTML = '<p class="search-hint">Gagal memuat.</p>'; });
    }, 250);
  });

  /* HERO */
  var slides = $$('.hero-slide'), dots = $$('.hero-dots .dot'), hi = 0, heroTimer;
  function goSlide(i) {
    if (!slides.length) return;
    hi = (i + slides.length) % slides.length;
    slides.forEach(function (s, n) { s.classList.toggle('active', n === hi); });
    dots.forEach(function (d, n) { d.classList.toggle('active', n === hi); });
  }
  function startHero() { clearInterval(heroTimer); heroTimer = setInterval(function () { goSlide(hi + 1); }, 8000); }
  dots.forEach(function (d) { d.addEventListener('click', function () { goSlide(+d.dataset.i); startHero(); }); });
  var hero = $('#hero');
  if (hero) { hero.addEventListener('mouseenter', function () { clearInterval(heroTimer); }); hero.addEventListener('mouseleave', startHero); hero.addEventListener('touchstart', function () { clearInterval(heroTimer); }, { passive:true }); startHero(); }

  /* CARD / ROW RENDER */
  function metaLine(x) { return '<span class="card-meta"><b>★ ' + esc(x.rating || '—') + '</b><span>' + esc(String(x.year || '').slice(0,4)) + '</span><span>' + esc(String(x.genre || '').split(',').slice(0,2).join(' / ')) + '</span></span>'; }
  function cardHTML(x) {
    var inList = LIST.get().some(function (y) { return y.id === x.id; });
    return '<article class="card" data-id="' + esc(x.id) + '" data-path="' + esc(x.path) + '" data-title="' + esc(x.title) + '" data-poster="' + esc(x.poster) + '" data-backdrop="' + esc(x.backdrop) + '" data-year="' + esc(x.year) + '" data-rating="' + esc(x.rating) + '" data-genre="' + esc(x.genre) + '">'
      + '<div class="card-media"><img loading="lazy" decoding="async" src="' + esc(x.poster) + '" alt="" onerror="this.style.display=\'none\';this.parentNode.insertAdjacentHTML(\'beforeend\',\'<span class=fallback>M</span>\')"></div>'
      + '<div class="card-overlay"><div class="card-actions"><button class="mini play" title="Putar">▶</button><button class="mini list' + (inList ? ' added' : '') + '" title="My List">' + (inList ? '✓' : '＋') + '</button></div><h3 class="card-title">' + esc(x.title) + '</h3>' + metaLine(x) + '</div></article>';
  }
  function bindCards(track) {
    $$('.card', track).forEach(function (card) {
      var img = $('img', card);
      if (img) { if (img.complete) card.classList.add('loaded'); else { img.addEventListener('load', function () { card.classList.add('loaded'); }); img.addEventListener('error', function () { card.classList.add('loaded'); }); } }
      card.addEventListener('click', function (e) {
        if (e.target.closest('.mini.play')) { e.stopPropagation(); var x = getData(card); addContinue(x); location.href = P + '/play?id=' + encodeURIComponent(x.id) + '&se=1&ep=1&path=' + encodeURIComponent(x.path); return; }
        if (e.target.closest('.mini.list')) { e.stopPropagation(); toggleList(getData(card), card); return; }
        openDetail(getData(card));
      });
    });
  }
  function getData(card) { return { id:card.dataset.id, path:card.dataset.path, title:card.dataset.title, poster:card.dataset.poster, backdrop:card.dataset.backdrop, year:card.dataset.year, rating:card.dataset.rating, genre:card.dataset.genre }; }
  function fillRow(section, items) {
    var track = $('.row-track', section);
    $('.skeleton-track', track) && $('.skeleton-track', track).remove();
    $('.empty-track', track) && $('.empty-track', track).remove();
    if (!items || !items.length) { track.insertAdjacentHTML('afterbegin', '<div class="empty-track">Belum ada judul.</div>'); return; }
    track.insertAdjacentHTML('afterbegin', '<div class="track">' + items.map(cardHTML).join('') + '</div>');
    var t = $('.track', track); bindCards(t);
    $$('.arrow', track).forEach(function (b) { b.addEventListener('click', function () { t.scrollBy({ left: (+b.dataset.dir || 1) * t.clientWidth * 0.85, behavior:'smooth' }); }); });
    var drag = false, sx = 0, sl = 0;
    t.addEventListener('pointerdown', function (e) { drag = true; sx = e.clientX; sl = t.scrollLeft; });
    window.addEventListener('pointerup', function () { drag = false; });
    t.addEventListener('pointermove', function (e) { if (drag) t.scrollLeft = sl - (e.clientX - sx); });
  }
  function openDetail(x) {
    var m = $('#modal'), c = $('#modal-card');
    var inList = LIST.get().some(function (y) { return y.id === x.id; });
    c.innerHTML = '<div class="modal-art" style="background-image:url(\'' + esc(x.backdrop || x.poster) + '\')"><button class="modal-close">✕</button></div><div class="modal-info"><h2>' + esc(x.title) + '</h2><div class="hero-meta"><span class="score">★ ' + esc(x.rating || '—') + '</span><span>' + esc(String(x.year||'').slice(0,4)) + '</span><span>' + esc(x.genre) + '</span></div><div class="modal-actions"><a class="btn-primary" href="' + P + '/detail?path=' + encodeURIComponent(x.path) + '">▶ Detail & Nonton</a><button class="btn-ghost list' + (inList ? ' added' : '') + '">' + (inList ? '✓ Di My List' : '＋ My List') + '</button></div><p class="modal-desc">' + esc((x.description || '') + ' Tersedia dalam resolusi 360p/480p pada endpoint publik MovieBox.') + '</p></div>';
    m.classList.add('open');
    $('.modal-close', c).addEventListener('click', function () { m.classList.remove('open'); });
    $('.btn-ghost.list', c).addEventListener('click', function () { toggleList(x, null); m.classList.remove('open'); });
  }
  mclick();
  function mclick() { $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') this.classList.remove('open'); }); }
  function toggleList(x, card) {
    var l = LIST.get(), i = l.findIndex(function (y) { return y.id === x.id; });
    if (i >= 0) l.splice(i, 1); else l.push(x);
    LIST.set(l);
    if (card) { var b = $('.mini.list', card); if (b) { b.textContent = i >= 0 ? '＋' : '✓'; b.classList.toggle('added', i < 0); } }
    var mr = $('#row-mylist'); if (mr) fillRow(mr, l);
  }
  function addContinue(x) { var c = CONT.get().filter(function (y) { return y.id !== x.id; }); c.unshift(x); CONT.set(c.slice(0, 12)); var cr = $('#row-continue'); if (cr) fillRow(cr, c.slice(0, 12)); }

  /* LAZY ROW RENDER */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, id = el.dataset.row;
      if (el.dataset.done) return; el.dataset.done = '1';
      if (id === 'mylist') fillRow(el, LIST.get());
      else if (id === 'continue') fillRow(el, CONT.get());
      else if (DATA) { var r = DATA.rows.find(function (x) { return x.id === id; }); fillRow(el, r ? r.items : []); }
      io.unobserve(el);
    });
  }, { rootMargin:'400px 0px' });
  $$('.row').forEach(function (r) { io.observe(r); });

  /* GENRE */
  $$('.genre-chip').forEach(function (b) { b.addEventListener('click', function () {
    $$('.genre-chip').forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active');
    var g = b.dataset.genre, target = $('#row-' + ({ 'sci-fi':'scifi' }[g] || g));
    if (target) target.scrollIntoView({ behavior:'smooth', block:'start' });
    else $('#row-popular').scrollIntoView({ behavior:'smooth', block:'start' });
  }); });

  /* PLAYER: tombol ▶ di tengah, status, dan pesan kalau video gagal dimuat.
     Sebelumnya tombol ini tidak punya handler sama sekali: diklik tidak
     terjadi apa-apa. CDN stream (hakunaymatata.com) menolak koneksi dari
     IP datacenter/cloud (HTTP 426/428/429) — kalau koneksi penonton juga
     ditolak, video tidak akan pernah mulai; pesan error + tautan "Buka
     video langsung" memberi tahu itu, bukan diam saja. */
  var pv = $('.player video');
  if (pv) {
    var pbox = pv.closest('.player'), ov = $('.play-overlay', pbox), perr = $('.player-err', pbox);
    var showErr = function () {
      if (!perr) return;
      perr.hidden = false;
      perr.textContent = 'Video tidak bisa dimuat dari server stream (CDN menolak koneksi ini). Coba: buka tautan "Buka video langsung" di bawah, ganti ke WiFi / data lain, atau coba lagi nanti.';
    };
    var hideErr = function () { if (perr) perr.hidden = true; };
    if (ov) ov.addEventListener('click', function () {
      if (pv.paused) {
        pv.muted = false;
        var pr = pv.play();
        if (pr && pr.catch) pr.catch(function () { if (pv.error || pv.networkState === 3) showErr(); });
      } else pv.pause();
    });
    pv.addEventListener('playing', function () { if (ov) ov.style.display = 'none'; hideErr(); });
    pv.addEventListener('pause', function () { if (ov) ov.style.display = ''; });
    pv.addEventListener('error', showErr);
    pv.addEventListener('stalled', function () { if (pv.readyState === 0 && pv.networkState === 3) showErr(); });
  }
})();
