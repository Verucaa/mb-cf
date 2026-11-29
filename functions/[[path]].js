'use strict';
/* Cloudflare Pages Function — functions/[[path]].js
 * Situs MovieBox di Cloudflare. Satu file: client API (moviebox.js) +
 * server + template + aset semuanya di-inline, karena Worker tidak
 * punya filesystem (fs) dan tidak bisa memakai require.
 * Aset statis (assets/*) disajikan Pages dari public/; fungsi ini hanya
 * menangani rute dinamis (tapi juga punya fallback dari ASSETS di bawah).
 * Dibangun otomatis dari src/ oleh build-cloudflare.js — jangan edit
 * file ini langsung, edit src/ lalu jalankan ulang build-nya. */
const PREFIX = ''; /* Pages: situs di root '/' */
const TEMPLATE = "<!doctype html>\n<html lang=\"id\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n<meta name=\"theme-color\" content=\"#080808\">\n<title>{{TITLE}} — MOVIEBOX</title>\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n<link href=\"https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700;800&display=swap\" rel=\"stylesheet\">\n<link rel=\"stylesheet\" href=\"{{PREFIX}}/assets/style.css?v={{VERSION}}\">\n</head>\n<body data-prefix=\"{{PREFIX}}\">\n{{NAV}}\n<main class=\"{{MAIN_CLASS}}\">{{BODY}}</main>\n<footer class=\"foot\"><span class=\"logo-mark small\">M</span><span>MOVIEBOX</span><span class=\"foot-note\">Data publik h5-api.aoneroom.com · read-only · bukan situs resmi</span></footer>\n{{SEARCH}}\n<div class=\"modal\" id=\"modal\"><div class=\"modal-card\" id=\"modal-card\"></div></div>\n<script>window.__MB={prefix:{{PREFIX_JSON}},version:{{VERSION_JSON}}};</script>\n<script src=\"{{PREFIX}}/assets/app.js?v={{VERSION}}\" defer></script>\n</body>\n</html>\n";
const ASSETS = {
  'style.css': { type: 'text/css; charset=utf-8', body: ":root{--bg:#080808;--panel:#121212;--red:#e50914;--red2:#ff2b36;--text:#f5f5f7;--muted:#a3a3a3;--line:rgba(255,255,255,.12);--sans:'Inter',system-ui,sans-serif;--display:'Barlow Condensed','Arial Narrow',sans-serif}\n*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--text);font-family:var(--sans);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;overflow-x:hidden}a{color:inherit;text-decoration:none}button{font-family:inherit}img{display:block;max-width:100%}\n::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:#333;border-radius:8px}::-webkit-scrollbar-track{background:#0c0c0c}\n.nav{position:fixed;inset:0 0 auto;z-index:80;background:linear-gradient(to bottom,rgba(0,0,0,.85),rgba(0,0,0,.25) 70%,transparent);transition:background .35s,box-shadow .35s}.nav.solid{background:rgba(8,8,8,.96);box-shadow:0 8px 30px rgba(0,0,0,.5)}.nav-inner{max-width:1600px;margin:auto;padding:18px clamp(18px,4vw,60px);display:flex;align-items:center;gap:36px}\n.logo{display:flex;align-items:center;gap:10px;flex:none}.logo-mark{display:grid;place-items:center;width:30px;height:30px;background:var(--red);color:#fff;font-family:var(--display);font-weight:800;font-size:19px;line-height:1;transform:skew(-7deg);box-shadow:0 0 18px rgba(229,9,20,.35)}.logo-mark.small{width:20px;height:20px;font-size:13px}.logo-text{font-family:var(--display);font-weight:800;font-size:22px;letter-spacing:.06em}.logo-text span{color:var(--red)}\n.nav-links{display:flex;gap:24px;font-size:13px;font-weight:500}.nav-links a{color:#d2d2d2;transition:color .2s;white-space:nowrap}.nav-links a:hover,.nav-links a.active{color:#fff}.nav-actions{display:flex;align-items:center;gap:16px;margin-left:auto}.icon-btn{display:grid;place-items:center;width:34px;height:34px;border:0;background:transparent;color:#fff;cursor:pointer;border-radius:50%;transition:background .2s}.icon-btn:hover{background:rgba(255,255,255,.12)}.icon-btn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.avatar{width:30px;height:30px;border-radius:5px;background:linear-gradient(135deg,#7f1d1d,#e50914);display:grid;place-items:center;font-family:var(--display);font-weight:800;font-size:16px}.menu-btn{display:none}\n.drawer{position:fixed;z-index:90;inset:0 0 0 auto;width:min(340px,85vw);background:#0b0b0b;padding:70px 28px;display:flex;flex-direction:column;gap:8px;transform:translateX(105%);transition:transform .35s cubic-bezier(.2,.8,.2,1);box-shadow:-20px 0 60px rgba(0,0,0,.7)}.drawer.open{transform:none}.drawer a{padding:14px 4px;border-bottom:1px solid var(--line);font-size:16px}.drawer-close{position:absolute;top:20px;right:22px;background:none;border:0;color:#fff;font-size:20px;cursor:pointer}\n.search-overlay{position:fixed;z-index:95;inset:0;background:rgba(8,8,8,.98);opacity:0;pointer-events:none;transition:opacity .25s}.search-overlay.open{opacity:1;pointer-events:auto}.search-top{max-width:900px;margin:0 auto;padding:40px 24px 20px;display:flex;gap:18px;align-items:center}.back{background:none;border:0;color:#fff;font-size:26px;cursor:pointer}.search-field{flex:1;display:flex;align-items:center;gap:12px;border-bottom:2px solid #444;padding:10px 0}.search-field svg{width:24px;height:24px;fill:none;stroke:var(--red);stroke-width:2}.search-field input{flex:1;background:none;border:0;outline:0;color:#fff;font-size:clamp(20px,4vw,34px);font-family:var(--display)}.search-body{max-width:900px;margin:20px auto;padding:0 24px;max-height:70vh;overflow:auto}.search-hint{color:var(--muted)}.search-item{display:flex;align-items:center;gap:16px;padding:12px 0;border-bottom:1px solid var(--line);cursor:pointer}.search-item:hover{background:rgba(255,255,255,.04)}.search-item img{width:46px;height:68px;object-fit:cover;border-radius:3px;background:#222}.search-item .si-title{font-weight:600}.search-item .si-sub{color:var(--muted);font-size:12px}\nmain{min-height:70vh}.has-hero{padding-top:0}\n.hero{position:relative;height:min(86vh,860px);min-height:600px;overflow:hidden;background:#000}.slides,.hero-slide{position:absolute;inset:0}.hero-slide{opacity:0;visibility:hidden;transition:opacity .9s ease,visibility .9s}.hero-slide.active{opacity:1;visibility:visible}.hero-art{position:absolute;inset:0;background-size:cover;background-position:center 22%;transform:scale(1.05);animation:heroZoom 14s ease forwards}.hero-slide.active .hero-art{animation:heroZoom 14s ease forwards}@keyframes heroZoom{from{transform:scale(1.12)}to{transform:scale(1)}}.hero-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.55) 38%,rgba(0,0,0,.05) 75%),linear-gradient(0deg,#080808 0%,transparent 32%,rgba(0,0,0,.2) 100%)}.hero-fade{position:absolute;inset:auto 0 0;height:180px;background:linear-gradient(transparent,#080808);pointer-events:none}\n.hero-copy{position:absolute;left:clamp(18px,4vw,60px);bottom:clamp(70px,12vh,130px);max-width:min(620px,80vw);animation:copyIn .7s ease both}.hero-slide:not(.active) .hero-copy{animation:none}@keyframes copyIn{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}.hero-kicker{display:flex;align-items:center;gap:10px;font-size:11px;font-weight:700;letter-spacing:.28em;color:#f0b7ba;text-transform:uppercase}.redbar{width:26px;height:3px;background:var(--red);box-shadow:0 0 14px var(--red)}.hero h1,.detail-copy h1,.page-head h1{font-family:var(--display);font-weight:800;text-transform:uppercase;letter-spacing:.005em;line-height:.92;font-size:clamp(58px,9vw,124px);margin:16px 0 18px;text-shadow:0 6px 30px rgba(0,0,0,.6)}.hero-meta{display:flex;flex-wrap:wrap;gap:16px;align-items:center;color:#d6d6d6;font-size:13px;font-weight:500}.hero-meta .score{color:#46d369;font-weight:800}.hero-desc{color:#d0d0d0;font-size:15px;line-height:1.6;max-width:560px;margin:18px 0 26px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.hero-actions{display:flex;gap:12px;flex-wrap:wrap}.btn-primary{display:inline-flex;align-items:center;gap:10px;background:#fff;color:#000;border:0;padding:13px 26px;font-weight:800;font-size:14px;border-radius:4px;cursor:pointer;transition:.2s}.btn-primary:hover{background:var(--red);color:#fff;box-shadow:0 8px 30px rgba(229,9,20,.35)}.btn-ghost{display:inline-flex;align-items:center;gap:10px;background:rgba(109,109,110,.5);color:#fff;border:1px solid rgba(255,255,255,.25);padding:13px 22px;font-weight:700;font-size:14px;border-radius:4px;cursor:pointer;backdrop-filter:blur(6px);transition:.2s}.btn-ghost:hover{background:rgba(255,255,255,.18)}.btn-ghost.added{background:var(--red);border-color:var(--red)}\n.hero-dots{position:absolute;right:clamp(18px,4vw,60px);bottom:34%;display:flex;gap:8px;z-index:3}.dot{width:22px;height:4px;border:0;background:rgba(255,255,255,.4);cursor:pointer;padding:0;transition:.3s}.dot.active{background:var(--red);width:38px}\n.catalog{position:relative;z-index:2;margin-top:-70px;padding-bottom:80px}.genre-strip{display:flex;gap:10px;overflow-x:auto;padding:0 clamp(18px,4vw,60px) 28px;scrollbar-width:none}.genre-strip::-webkit-scrollbar{display:none}.genre-chip{flex:none;background:#1b1b1b;border:1px solid var(--line);color:#ddd;padding:9px 18px;border-radius:99px;font-size:12px;font-weight:600;cursor:pointer;transition:.2s;white-space:nowrap}.genre-chip:hover,.genre-chip.active{background:var(--red);border-color:var(--red);color:#fff}\n.row{margin:0 0 38px}.row-head{padding:0 clamp(18px,4vw,60px);display:flex;align-items:baseline;gap:14px;margin-bottom:12px}.row-head h2{font-size:18px;font-weight:800;margin:0}.row-head span{color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.14em}.row-track{position:relative;padding:0 clamp(18px,4vw,60px)}.track{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:6px 0 18px;scroll-behavior:smooth}.track::-webkit-scrollbar{display:none}.arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:5;width:42px;height:74px;border:0;background:rgba(8,8,8,.78);color:#fff;font-size:34px;cursor:pointer;opacity:0;transition:.2s}.row:hover .arrow{opacity:1}.arrow:hover{background:var(--red)}.arrow.left{left:0}.arrow.right{right:0}.empty-track{color:var(--muted);padding:26px 0}\n.card{flex:0 0 auto;width:clamp(140px,15vw,230px);scroll-snap-align:start;cursor:pointer;position:relative;border-radius:5px;overflow:hidden;background:#161616;transition:transform .28s ease,box-shadow .28s ease}.card:hover{transform:scale(1.07) translateY(-4px);box-shadow:0 14px 40px rgba(0,0,0,.75);z-index:4}.card-media{aspect-ratio:2/3;background:linear-gradient(110deg,#1a1a1a,#242424,#1a1a1a);background-size:200% 100%;animation:shimmer 1.4s infinite;position:relative}.card.loaded .card-media{animation:none;background:#161616}@keyframes shimmer{to{background-position:-200% 0}}.card-media img{width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s}.card.loaded .card-media img{opacity:1}.card-media .fallback{position:absolute;inset:0;display:grid;place-items:center;color:#555;font-family:var(--display);font-size:26px}.card-overlay{position:absolute;inset:auto 0 0;padding:12px;background:linear-gradient(transparent,rgba(0,0,0,.95));opacity:0;transform:translateY(8px);transition:.25s}.card:hover .card-overlay{opacity:1;transform:none}.card-title{font-weight:800;font-size:13px;line-height:1.2;margin:0 0 5px}.card-meta{color:#bbb;font-size:10px;display:flex;gap:8px;flex-wrap:wrap}.card-meta b{color:#46d369}.card-actions{display:flex;gap:7px;margin-bottom:9px}.mini{width:28px;height:28px;border-radius:50%;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.55);color:#fff;display:grid;place-items:center;cursor:pointer;font-size:12px;transition:.2s}.mini:hover{background:#fff;color:#000}.mini.added{background:var(--red);border-color:var(--red)}\n.skeleton-track{display:flex;gap:10px}.sk-card{flex:0 0 auto;width:clamp(140px,15vw,230px);aspect-ratio:2/3;background:linear-gradient(110deg,#151515,#252525,#151515);background-size:200% 100%;animation:shimmer 1.4s infinite;border-radius:5px}\n.modal{position:fixed;z-index:100;inset:0;background:rgba(0,0,0,.78);display:none;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(4px)}.modal.open{display:flex}.modal-card{width:min(620px,100%);background:#141414;border-radius:8px;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.8);animation:modalIn .25s ease}@keyframes modalIn{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}.modal-art{height:250px;background-size:cover;background-position:center;position:relative}.modal-art:after{content:'';position:absolute;inset:0;background:linear-gradient(transparent,#141414)}.modal-close{position:absolute;top:14px;right:14px;background:rgba(0,0,0,.6);border:0;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;z-index:2}.modal-info{padding:0 24px 24px;margin-top:-30px;position:relative}.modal-info h2{font-family:var(--display);font-weight:800;text-transform:uppercase;font-size:40px;margin:0 0 10px}.modal-actions{display:flex;gap:10px;margin:18px 0}.modal-desc{color:#ccc;font-size:13px}\n.detail-hero{position:relative;min-height:78vh;display:flex;align-items:flex-end;padding:0 clamp(18px,4vw,60px) 70px;background:#000}.detail-hero .detail-shade{position:absolute;inset:0;background-image:var(--bg);background-size:cover;background-position:center;opacity:.5}.detail-shade:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.9),rgba(0,0,0,.25)),linear-gradient(0deg,#080808,transparent 60%)}.detail-copy{position:relative;max-width:660px}.back-link{background:none;border:0;color:#ddd;cursor:pointer;font-size:13px;margin-bottom:24px;padding:0}.detail-copy h1{font-size:clamp(52px,8vw,100px)}\n.watch-block,.detail-eps,.servers{max-width:1400px;margin:0 auto;padding:30px clamp(18px,4vw,60px)}.player{position:relative;background:#000;border-radius:6px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.6)}.player video{width:100%;max-height:78vh;display:block}.play-overlay{position:absolute;inset:0;margin:auto;width:104px;height:104px;border-radius:50%;border:2px solid rgba(255,255,255,.8);background:rgba(0,0,0,.55);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;z-index:3}.play-overlay:hover{background:var(--red);border-color:var(--red)}.play-overlay span{font-size:26px}.play-overlay b{font-size:9px;letter-spacing:.16em}.player-foot{display:flex;justify-content:space-between;gap:12px;padding:12px 16px;background:#0e0e0e;color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.1em}.player-foot a{color:#fff}.empty{color:var(--muted)}\n.source-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.source-links a{border:1px solid var(--line);padding:8px 12px;border-radius:3px;font-size:11px;color:#bbb}.detail-eps h2,.servers h2{font-family:var(--display);font-size:30px;text-transform:uppercase;margin:0 0 20px}.ep-label{color:var(--muted);font-size:11px;letter-spacing:.18em;text-transform:uppercase;margin:18px 0 10px}.ep-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.ep{display:flex;justify-content:space-between;align-items:center;background:#171717;border:1px solid var(--line);padding:10px 12px;border-radius:4px;transition:.2s}.ep:hover{border-color:var(--red);background:#202020}.ep span{font-family:var(--display);font-size:20px}.ep b{color:var(--red)}\n.server-row{display:grid;grid-template-columns:70px 1fr 22px;gap:14px;align-items:center;padding:14px 4px;border-bottom:1px solid var(--line);font-size:11px}.server-row span{color:#46d369;font-weight:800}.server-row code{color:#aaa;word-break:break-all}.raw{margin-top:24px}.raw summary{cursor:pointer;color:#ccc}.raw pre{overflow:auto;max-height:340px;background:#0b0b0b;padding:16px;border:1px solid var(--line);font-size:11px}\n.page-head{padding:130px clamp(18px,4vw,60px) 36px;background:linear-gradient(#111,#080808)}.page-head h1{font-size:clamp(40px,6vw,80px)}.searchline{display:flex;gap:0;border-bottom:1px solid #444;max-width:560px}.searchline input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;padding:12px 0}.searchline button{background:none;border:0;color:var(--red);font-weight:800;cursor:pointer}\n.foot{display:flex;align-items:center;gap:14px;padding:34px clamp(18px,4vw,60px) 60px;color:#666;font-size:11px;border-top:1px solid var(--line)}.foot-note{margin-left:auto}\n@media(max-width:900px){.nav-links{display:none}.menu-btn{display:grid}.hero{height:78vh;min-height:520px}.hero h1{font-size:clamp(52px,13vw,90px)}.arrow{opacity:.9}.card{width:150px}.detail-copy h1{font-size:56px}}\n@media(max-width:560px){.nav-inner{padding:14px 16px}.logo-text{font-size:19px}.hero-copy{bottom:80px;max-width:90vw}.hero-dots{right:16px;bottom:24%}.hero-desc{font-size:13px;-webkit-line-clamp:2}.row-head,.row-track,.genre-strip{padding-left:16px;padding-right:16px}.card{width:132px}.btn-primary,.btn-ghost{padding:11px 18px;font-size:13px}.foot{flex-wrap:wrap}.foot-note{margin-left:0;width:100%}}\n.player-err{margin:0;padding:12px 16px;background:#2a0d0d;color:#ffb4b4;font-size:13px;line-height:1.5;border-top:1px solid #5a1a1a}\n.player-tools{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:10px 16px;background:#0e0e0e;border-top:1px solid var(--line);font-size:12px}\n.player-tools a{color:#fff;font-weight:700}\n.player-tools span{color:var(--muted)}\n" },
  'app.js': { type: 'application/javascript; charset=utf-8', body: "(function () {\n  'use strict';\n  var P = window.__MB.prefix, DATA = null;\n  try { DATA = JSON.parse(document.getElementById('catalog-data').textContent); } catch (e) {}\n  var $ = function (s, r) { return (r || document).querySelector(s); };\n  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };\n  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;' }[c]; }); };\n  var store = {\n    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } },\n    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }\n  };\n  var MY_KEY = 'mb_mylist', CONT_KEY = 'mb_continue';\n  var LIST = { get:function(){ return store.get(MY_KEY); }, set:function(v){ store.set(MY_KEY,v); } };\n  var CONT = { get:function(){ return store.get(CONT_KEY); }, set:function(v){ store.set(CONT_KEY,v); } };\n\n  /* NAV */\n  var nav = $('#nav');\n  function navScroll() { nav.classList.toggle('solid', window.scrollY > 60); }\n  window.addEventListener('scroll', navScroll, { passive:true }); navScroll();\n  var drawer = $('#drawer');\n  $('#menu-open').addEventListener('click', function () { drawer.classList.add('open'); });\n  $('#drawer-close').addEventListener('click', function () { drawer.classList.remove('open'); });\n  $$('#drawer a').forEach(function (a) { a.addEventListener('click', function () { drawer.classList.remove('open'); }); });\n\n  /* SEARCH */\n  var ov = $('#search-overlay'), input = $('#search-input'), body = $('#search-body'), timer;\n  $('#search-open').addEventListener('click', function () { ov.classList.add('open'); setTimeout(function () { input.focus(); }, 120); });\n  $('#search-close').addEventListener('click', function () { ov.classList.remove('open'); });\n  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { ov.classList.remove('open'); $('#modal').classList.remove('open'); drawer.classList.remove('open'); } });\n  input.addEventListener('input', function () {\n    clearTimeout(timer); var q = input.value.trim();\n    if (!q) { body.innerHTML = '<p class=\"search-hint\">Mulai ketik untuk mencari…</p>'; return; }\n    body.innerHTML = '<p class=\"search-hint\">Mencari…</p>';\n    timer = setTimeout(function () {\n      fetch(P + '/api/search?q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {\n        var items = (j.items || []).slice(0, 20);\n        body.innerHTML = items.length ? items.map(function (x, i) {\n          var poster = x.poster || (DATA && DATA.rows.reduce(function (a, r) { var f = r.items.find(function (y) { return y.id === x.id; }); return f && f.poster ? f.poster : a; }, '')) || P + '/assets/no-poster.svg';\n          return '<div class=\"search-item\" data-i=\"' + i + '\" data-path=\"' + esc(x.path) + '\" data-id=\"' + esc(x.id) + '\" data-backdrop=\"' + esc(x.backdrop || poster) + '\" data-rating=\"' + esc(x.rating || '') + '\" data-year=\"' + esc(x.year || '') + '\" data-genre=\"' + esc(x.genre || '') + '\"><img loading=\"lazy\" src=\"' + esc(poster) + '\" alt=\"\" onerror=\"this.onerror=null;this.src=\\'' + P + '/assets/no-poster.svg\\'\"><div><div class=\"si-title\">' + esc(x.word) + '</div><div class=\"si-sub\">' + esc(x.title || 'MovieBox') + '</div></div></div>';\n        }).join('') : '<p class=\"search-hint\">Tidak ada hasil.</p>';\n        $$('.search-item', body).forEach(function (el, i) { el.addEventListener('click', function () {\n          ov.classList.remove('open'); var it = items[i];\n          if (it && it.path) openDetail({ id:it.id, path:it.path, title:it.title||it.word, poster:it.poster, backdrop:it.backdrop, rating:it.rating, year:it.year, genre:it.genre });\n        }); });\n      }).catch(function () { body.innerHTML = '<p class=\"search-hint\">Gagal memuat.</p>'; });\n    }, 250);\n  });\n\n  /* HERO */\n  var slides = $$('.hero-slide'), dots = $$('.hero-dots .dot'), hi = 0, heroTimer;\n  function goSlide(i) {\n    if (!slides.length) return;\n    hi = (i + slides.length) % slides.length;\n    slides.forEach(function (s, n) { s.classList.toggle('active', n === hi); });\n    dots.forEach(function (d, n) { d.classList.toggle('active', n === hi); });\n  }\n  function startHero() { clearInterval(heroTimer); heroTimer = setInterval(function () { goSlide(hi + 1); }, 8000); }\n  dots.forEach(function (d) { d.addEventListener('click', function () { goSlide(+d.dataset.i); startHero(); }); });\n  var hero = $('#hero');\n  if (hero) { hero.addEventListener('mouseenter', function () { clearInterval(heroTimer); }); hero.addEventListener('mouseleave', startHero); hero.addEventListener('touchstart', function () { clearInterval(heroTimer); }, { passive:true }); startHero(); }\n\n  /* CARD / ROW RENDER */\n  function metaLine(x) { return '<span class=\"card-meta\"><b>★ ' + esc(x.rating || '—') + '</b><span>' + esc(String(x.year || '').slice(0,4)) + '</span><span>' + esc(String(x.genre || '').split(',').slice(0,2).join(' / ')) + '</span></span>'; }\n  function cardHTML(x) {\n    var inList = LIST.get().some(function (y) { return y.id === x.id; });\n    return '<article class=\"card\" data-id=\"' + esc(x.id) + '\" data-path=\"' + esc(x.path) + '\" data-title=\"' + esc(x.title) + '\" data-poster=\"' + esc(x.poster) + '\" data-backdrop=\"' + esc(x.backdrop) + '\" data-year=\"' + esc(x.year) + '\" data-rating=\"' + esc(x.rating) + '\" data-genre=\"' + esc(x.genre) + '\">'\n      + '<div class=\"card-media\"><img loading=\"lazy\" decoding=\"async\" src=\"' + esc(x.poster) + '\" alt=\"\" onerror=\"this.style.display=\\'none\\';this.parentNode.insertAdjacentHTML(\\'beforeend\\',\\'<span class=fallback>M</span>\\')\"></div>'\n      + '<div class=\"card-overlay\"><div class=\"card-actions\"><button class=\"mini play\" title=\"Putar\">▶</button><button class=\"mini list' + (inList ? ' added' : '') + '\" title=\"My List\">' + (inList ? '✓' : '＋') + '</button></div><h3 class=\"card-title\">' + esc(x.title) + '</h3>' + metaLine(x) + '</div></article>';\n  }\n  function bindCards(track) {\n    $$('.card', track).forEach(function (card) {\n      var img = $('img', card);\n      if (img) { if (img.complete) card.classList.add('loaded'); else { img.addEventListener('load', function () { card.classList.add('loaded'); }); img.addEventListener('error', function () { card.classList.add('loaded'); }); } }\n      card.addEventListener('click', function (e) {\n        if (e.target.closest('.mini.play')) { e.stopPropagation(); var x = getData(card); addContinue(x); location.href = P + '/play?id=' + encodeURIComponent(x.id) + '&se=1&ep=1&path=' + encodeURIComponent(x.path); return; }\n        if (e.target.closest('.mini.list')) { e.stopPropagation(); toggleList(getData(card), card); return; }\n        openDetail(getData(card));\n      });\n    });\n  }\n  function getData(card) { return { id:card.dataset.id, path:card.dataset.path, title:card.dataset.title, poster:card.dataset.poster, backdrop:card.dataset.backdrop, year:card.dataset.year, rating:card.dataset.rating, genre:card.dataset.genre }; }\n  function fillRow(section, items) {\n    var track = $('.row-track', section);\n    $('.skeleton-track', track) && $('.skeleton-track', track).remove();\n    $('.empty-track', track) && $('.empty-track', track).remove();\n    if (!items || !items.length) { track.insertAdjacentHTML('afterbegin', '<div class=\"empty-track\">Belum ada judul.</div>'); return; }\n    track.insertAdjacentHTML('afterbegin', '<div class=\"track\">' + items.map(cardHTML).join('') + '</div>');\n    var t = $('.track', track); bindCards(t);\n    $$('.arrow', track).forEach(function (b) { b.addEventListener('click', function () { t.scrollBy({ left: (+b.dataset.dir || 1) * t.clientWidth * 0.85, behavior:'smooth' }); }); });\n    var drag = false, sx = 0, sl = 0;\n    t.addEventListener('pointerdown', function (e) { drag = true; sx = e.clientX; sl = t.scrollLeft; });\n    window.addEventListener('pointerup', function () { drag = false; });\n    t.addEventListener('pointermove', function (e) { if (drag) t.scrollLeft = sl - (e.clientX - sx); });\n  }\n  function openDetail(x) {\n    var m = $('#modal'), c = $('#modal-card');\n    var inList = LIST.get().some(function (y) { return y.id === x.id; });\n    c.innerHTML = '<div class=\"modal-art\" style=\"background-image:url(\\'' + esc(x.backdrop || x.poster) + '\\')\"><button class=\"modal-close\">✕</button></div><div class=\"modal-info\"><h2>' + esc(x.title) + '</h2><div class=\"hero-meta\"><span class=\"score\">★ ' + esc(x.rating || '—') + '</span><span>' + esc(String(x.year||'').slice(0,4)) + '</span><span>' + esc(x.genre) + '</span></div><div class=\"modal-actions\"><a class=\"btn-primary\" href=\"' + P + '/detail?path=' + encodeURIComponent(x.path) + '\">▶ Detail & Nonton</a><button class=\"btn-ghost list' + (inList ? ' added' : '') + '\">' + (inList ? '✓ Di My List' : '＋ My List') + '</button></div><p class=\"modal-desc\">' + esc((x.description || '') + ' Tersedia dalam resolusi 360p/480p pada endpoint publik MovieBox.') + '</p></div>';\n    m.classList.add('open');\n    $('.modal-close', c).addEventListener('click', function () { m.classList.remove('open'); });\n    $('.btn-ghost.list', c).addEventListener('click', function () { toggleList(x, null); m.classList.remove('open'); });\n  }\n  mclick();\n  function mclick() { $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') this.classList.remove('open'); }); }\n  function toggleList(x, card) {\n    var l = LIST.get(), i = l.findIndex(function (y) { return y.id === x.id; });\n    if (i >= 0) l.splice(i, 1); else l.push(x);\n    LIST.set(l);\n    if (card) { var b = $('.mini.list', card); if (b) { b.textContent = i >= 0 ? '＋' : '✓'; b.classList.toggle('added', i < 0); } }\n    var mr = $('#row-mylist'); if (mr) fillRow(mr, l);\n  }\n  function addContinue(x) { var c = CONT.get().filter(function (y) { return y.id !== x.id; }); c.unshift(x); CONT.set(c.slice(0, 12)); var cr = $('#row-continue'); if (cr) fillRow(cr, c.slice(0, 12)); }\n\n  /* LAZY ROW RENDER */\n  var io = new IntersectionObserver(function (entries) {\n    entries.forEach(function (en) {\n      if (!en.isIntersecting) return;\n      var el = en.target, id = el.dataset.row;\n      if (el.dataset.done) return; el.dataset.done = '1';\n      if (id === 'mylist') fillRow(el, LIST.get());\n      else if (id === 'continue') fillRow(el, CONT.get());\n      else if (DATA) { var r = DATA.rows.find(function (x) { return x.id === id; }); fillRow(el, r ? r.items : []); }\n      io.unobserve(el);\n    });\n  }, { rootMargin:'400px 0px' });\n  $$('.row').forEach(function (r) { io.observe(r); });\n\n  /* GENRE */\n  $$('.genre-chip').forEach(function (b) { b.addEventListener('click', function () {\n    $$('.genre-chip').forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active');\n    var g = b.dataset.genre, target = $('#row-' + ({ 'sci-fi':'scifi' }[g] || g));\n    if (target) target.scrollIntoView({ behavior:'smooth', block:'start' });\n    else $('#row-popular').scrollIntoView({ behavior:'smooth', block:'start' });\n  }); });\n\n  /* PLAYER: tombol ▶ di tengah, status, dan pesan kalau video gagal dimuat.\n     Sebelumnya tombol ini tidak punya handler sama sekali: diklik tidak\n     terjadi apa-apa. CDN stream (hakunaymatata.com) menolak koneksi dari\n     IP datacenter/cloud (HTTP 426/428/429) — kalau koneksi penonton juga\n     ditolak, video tidak akan pernah mulai; pesan error + tautan \"Buka\n     video langsung\" memberi tahu itu, bukan diam saja. */\n  var pv = $('.player video');\n  if (pv) {\n    var pbox = pv.closest('.player'), ov = $('.play-overlay', pbox), perr = $('.player-err', pbox);\n    var showErr = function () {\n      if (!perr) return;\n      perr.hidden = false;\n      perr.textContent = 'Video tidak bisa dimuat dari server stream (CDN menolak koneksi ini). Coba: buka tautan \"Buka video langsung\" di bawah, ganti ke WiFi / data lain, atau coba lagi nanti.';\n    };\n    var hideErr = function () { if (perr) perr.hidden = true; };\n    if (ov) ov.addEventListener('click', function () {\n      if (pv.paused) {\n        pv.muted = false;\n        var pr = pv.play();\n        if (pr && pr.catch) pr.catch(function () { if (pv.error || pv.networkState === 3) showErr(); });\n      } else pv.pause();\n    });\n    pv.addEventListener('playing', function () { if (ov) ov.style.display = 'none'; hideErr(); });\n    pv.addEventListener('pause', function () { if (ov) ov.style.display = ''; });\n    pv.addEventListener('error', showErr);\n    pv.addEventListener('stalled', function () { if (pv.readyState === 0 && pv.networkState === 3) showErr(); });\n  }\n})();\n" },
  'no-poster.svg': { type: 'image/svg+xml', body: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 200 300\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#1b1b1b\"/><stop offset=\"1\" stop-color=\"#0b0b0b\"/></linearGradient></defs><rect width=\"200\" height=\"300\" fill=\"url(#g)\"/><path d=\"M58 205V95h16l26 70 26-70h16v110h-15v-76l-20 55h-14l-20-55v76z\" fill=\"#e50914\"/><text x=\"100\" y=\"255\" text-anchor=\"middle\" fill=\"#666\" font-family=\"Arial,sans-serif\" font-size=\"12\" letter-spacing=\"3\">MOVIEBOX</text></svg>\n" }
};
const M = (function () {
  'use strict';
  var BASE = 'https://themoviebox.xyz';
  var API = 'https://h5-api.aoneroom.com';
  var UA = 'Mozilla/5.0 (Linux; Android 14; arm64-v8a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
  var ENDPOINTS = [
    'GET /wefeed-h5api-bff/home?host=', 'GET /wefeed-h5api-bff/subject/trending',
    'GET /wefeed-h5api-bff/filter?channelId=', 'GET /wefeed-h5api-bff/country-code',
    'GET /wefeed-h5api-bff/feature/flags', 'GET /wefeed-h5api-bff/tab/get-bottom-tab-list',
    'GET /wefeed-h5api-bff/ranking-list/content?id=&page=&perPage=20',
    'GET /wefeed-h5api-bff/subject/detail-rec?subjectId=&page=&perPage=12',
    'GET /wefeed-h5api-bff/subject/everyone-search', 'GET /wefeed-h5api-bff/subject/trending?tabId=',
    'GET /wefeed-h5api-bff/platform/play-list?page=&perPage=&platform=',
    'GET /wefeed-h5api-bff/platform/play-list-month?page=&perPage=&platform=&month=',
    'GET /wefeed-h5api-bff/upcoming-subject-list?page=&perPage=',
    'GET /wefeed-h5api-bff/staff/subject-list?perPage=&page=&staffId=',
    'GET /wefeed-h5api-bff/staff/staff-related?staffId=',
    'GET /wefeed-h5api-bff/app/get-latest-app-pkgs?appName=fm',
    'GET /wefeed-h5api-bff/detail?detailPath=', 'GET /wefeed-h5api-bff/subject/play?subjectId=&se=&ep=&detailPath=&streamSignType=', 'GET /wefeed-h5api-bff/tab-operating?tabId=&host=',
    'POST /wefeed-h5api-bff/subject/search', 'POST /wefeed-h5api-bff/subject/search-suggest',
    'POST /wefeed-h5api-bff/subject/filter', 'POST /wefeed-h5api-bff/share',
    'POST /wefeed-h5api-bff/share-unlock', 'POST /wefeed-h5api-bff/qrcode-unlock'
  ];

  function qs(o) { var u = new URLSearchParams(); Object.keys(o || {}).forEach(function (k) { if (o[k] != null && o[k] !== '') u.append(k, String(o[k])); }); return u.toString(); }
  async function request(path, opts) {
    opts = opts || {};
    if (typeof window !== 'undefined') {
      var h = { 'User-Agent': UA, Referer: BASE + '/', Origin: BASE };
      if (opts.token) h['mb_token'] = opts.token;
      if (opts.body) h['Content-Type'] = 'application/json';
      var r = await fetch(API + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined });
      var t = await r.text(); if (!r.ok) throw new Error('HTTP ' + r.status + ': ' + t.slice(0, 160)); return JSON.parse(t);
    }
    /* Node: fetch bawaan (tanpa binary curl) supaya bisa jalan di
       serverless Vercel. Undici mengikuti redirect dan mengurai
       gzip/br otomatis, setara `curl -L --compressed`. */
    var h2 = { 'User-Agent': UA, Referer: BASE + '/', Origin: BASE, Accept: 'application/json' };
    if (opts.token) h2['mb_token'] = opts.token;
    if (opts.body) h2['Content-Type'] = 'application/json';
    var r2 = await fetch(API + path, { method: opts.method || 'GET', headers: h2, body: opts.body ? JSON.stringify(opts.body) : undefined, signal: AbortSignal.timeout(40000) });
    var raw = await r2.text(); if (!r2.ok) throw new Error('HTTP ' + r2.status + ': ' + raw.slice(0, 160));
    try { return JSON.parse(raw); } catch (e) { throw new Error('Bukan JSON: ' + raw.slice(0, 160)); }
  }
  function unwrap(j) { if (!j || j.code !== 0) { var e = new Error('API ' + ((j || {}).code) + ': ' + ((j || {}).reason || (j || {}).message || 'unknown')); e.payload = j; throw e; } return j.data; }
  async function get(path, opts) { return unwrap(await request(path, opts)); }
  function post(path, body, opts) { return get(path, Object.assign({}, opts || {}, { method: 'POST', body: body })); }

  function norm(x) {
    if (!x) return null;
    var s = x.subject || x;
    var cover = (s.cover && s.cover.url) || (x.image && x.image.url) || (s.image && s.image.url) || '';
    var trail = (s.trailer && s.trailer.videoAddress) || x.trailer || {};
    var backdrop = (s.stills && s.stills.url) || (s.trailer && s.trailer.cover && s.trailer.cover.url) || '';
    return {
      id: s.subjectId || x.id || x.subjectId || '',
      title: s.title || x.title || '',
      cover: cover, year: s.releaseDate || x.releaseDate || '',
      genre: s.genre || x.genre || '', duration: s.duration || x.duration || 0,
      type: s.subjectType || x.subjectType || 0,
      detailPath: s.detailPath || x.detailPath || '',
      hasResource: s.hasResource != null ? s.hasResource : x.hasResource,
      rating: s.imdbRatingValue || x.imdbRatingValue || '',
      country: s.countryName || x.countryName || '',
      backdrop: backdrop,
      trailer: (trail.videoAddress && trail.videoAddress.url) || trail.url || (typeof trail === 'string' ? trail : ''),
      raw: x
    };
  }
  function collect(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data.map(norm).filter(Boolean);
    if (data.subjectList) return collect(data.subjectList);
    if (data.items) return collect(data.items);
    if (Array.isArray(data.list)) return collect(data.list);
    if (data.subject) return [norm(data.subject)];
    var out = [];
    Object.values(data).forEach(function (v) { if (v && typeof v === 'object' && !Array.isArray(v)) out = out.concat(collect(v)); });
    return out.filter(Boolean).slice(0, 100);
  }

  function getHome(opts) { return get('/wefeed-h5api-bff/home?host=' + encodeURIComponent((opts || {}).host || 'themoviebox.xyz'), opts); }
  async function trending(opts) { return collect(await get('/wefeed-h5api-bff/subject/trending', opts)); }
  async function filter(channelId, opts) { return collect(await get('/wefeed-h5api-bff/filter?' + qs({ channelId: channelId || 2, page: (opts || {}).page || 1, perPage: (opts || {}).perPage || 36 }), opts)); }
  function countryCode(opts) { return get('/wefeed-h5api-bff/country-code', opts); }
  function appPkgs(opts) { return get('/wefeed-h5api-bff/app/get-latest-app-pkgs?appName=fm', opts); }
  async function ranking(id, opts) { return collect(await get('/wefeed-h5api-bff/ranking-list/content?' + qs({ id: id || '1', page: (opts || {}).page || 1, perPage: (opts || {}).perPage || 20 }), opts)); }
  function suggest(keyword, opts) { return post('/wefeed-h5api-bff/subject/search-suggest', { keyword: String(keyword || ''), perPage: (opts || {}).perPage || 10 }, opts); }
  function search(keyword, opts) {
    opts = opts || {};
    if (!opts.token && !(typeof process !== 'undefined' && process.env.MB_TOKEN)) return Promise.resolve({ code: 400, reason: 'PARAMS_ERROR', message: 'invalid token' });
    return post('/wefeed-h5api-bff/subject/search', { keyword: String(keyword || ''), page: opts.page || 1, perPage: opts.perPage || 10, subjectType: opts.subjectType || 1 }, opts);
  }
  function detail(detailPath, opts) { return get('/wefeed-h5api-bff/detail?' + qs({ detailPath: String(detailPath || ''), se: (opts || {}).se }), opts); }
  async function rec(subjectId, opts) { return collect(await get('/wefeed-h5api-bff/subject/detail-rec?' + qs({ subjectId: String(subjectId), page: (opts || {}).page || 1, perPage: (opts || {}).perPage || 12 }), opts)); }
  function detailByPath(detailPath, opts) { return get('/wefeed-h5api-bff/detail?' + qs({ detailPath: String(detailPath || ''), se: (opts || {}).se }), opts); }
  function seasons(detailPath, opts) { return detailByPath(detailPath, opts).then(function (d) { return ((d || {}).resource || {}).seasons || []; }); }
  function play(subjectId, se, ep, detailPath, opts) {
    opts = opts || {};
    return get('/wefeed-h5api-bff/subject/play?' + qs({
      subjectId: String(subjectId || ''), se: se == null ? 0 : se, ep: ep == null ? 1 : ep,
      detailPath: String(detailPath || ''), streamSignType: opts.streamSignType || 1
    }), opts);
  }
  async function guestToken() {
    if (typeof window !== 'undefined') { try { var m = document.cookie.match(/(?:^|;\s*)token=([^;]+)/); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
    var r = await fetch('https://mzfi.me/wefeed-h5api-bff/home?host=themoviebox.xyz', { headers: { Referer: 'https://mzfi.me/', 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    var cookies = (typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : []) || [];
    var tok = '';
    cookies.forEach(function (c) { var mm = c.match(/^token=([^;]+)/); if (mm && !tok) tok = mm[1]; });
    if (!tok) { var m2 = (r.headers.get('set-cookie') || '').match(/token=([^;\s]+)/); if (m2) tok = m2[1]; }
    await r.text().catch(function () {});
    return tok;
  }
  function hasPlayable(result) {
    var d = (result || {}).data || result || {};
    return ['streams', 'hls', 'dash'].some(function (k) {
      return Array.isArray(d[k]) && d[k].some(function (x) { return x && (typeof x === 'string' ? x : x.url); });
    });
  }
  async function playFull(subjectId, se, ep, detailPath, opts) {
    opts = opts || {};
    var base = opts.base || 'https://mzfi.me';
    var tok = opts.token || await guestToken();
    var ref = base + '/spa/videoPlayPage/movies/' + encodeURIComponent(String(detailPath||'')) + '?id=' + encodeURIComponent(String(subjectId||'')) + '&type=%2Fmovie%2Fdetail&detailSe=&detailEp=&lang=en';
    var h = { 'Referer':ref, 'Authorization':'Bearer '+tok, 'x-vip-restrict':'1', 'x-no-high-risk-restrict':'0', 'X-Client-Info':'{"timezone":"Asia/Kuala_Lumpur"}', 'X-Request-Lang':'en', 'X-Source':'', 'Accept':'application/json', 'sec-ch-ua-platform':'"Windows"', 'sec-ch-ua':'"Chromium";v="158", "Not.A/Brand";v="24", "Microsoft Edge";v="158"', 'sec-ch-ua-mobile':'?0', 'Sec-Fetch-Site':'same-origin', 'Sec-Fetch-Mode':'cors', 'Sec-Fetch-Dest':'empty' };
    async function once(s, e) {
      var q = new URLSearchParams({ subjectId:String(subjectId||''), se:String(s||0), ep:String(e||0), detailPath:String(detailPath||''), streamSignType:'1' });
      q.append('supportCodecs[h264]','1');
      var url = base + '/wefeed-h5api-bff/subject/play?' + q.toString();
      if (typeof window !== 'undefined') return fetch(url, { headers:h }).then(function(r){return r.json()});
      var hh = Object.assign({ 'User-Agent': UA }, h);
      var rr = await fetch(url, { headers: hh, signal: AbortSignal.timeout(40000) });
      var tt = await rr.text(); if (!rr.ok) throw new Error('HTTP ' + rr.status + ': ' + tt.slice(0, 160)); return JSON.parse(tt);
    }
    /* FIX 2026-11-29: film memakai ep=0 (bukan ep=1); lihat server.js.
       Coba (se,ep) yang diminta dulu, lalu (0,0), (se,0), (0,1). */
    se = Number(se) || 0; ep = Number(ep) || 0;
    var tries = [[se, ep]];
    if (se <= 1) tries.push([0, 0], [se, 0], [0, 1]);
    var seen = {}, queue = [];
    tries.forEach(function (t) { var k = t[0] + ':' + t[1]; if (!seen[k]) { seen[k] = 1; queue.push(t); } });
    var first = null;
    for (var i = 0; i < queue.length; i++) {
      var r = await once(queue[i][0], queue[i][1]);
      if (!first) first = r;
      if (hasPlayable(r)) return r;
    }
    return first;
  }
  function fullStreams(result) {
    var d = (result || {}).data || result || {};
    return (d.streams || []).filter(function (x) { return x.url && !x.vipLocked; }).map(function (x) { return { quality:x.resolutions || '', url:x.url, size:x.size || '', duration:x.duration || 0, format:x.format || '' }; });
  }
  function detailMedia(data) {
    var d = (data || {}).data || data || {};
    var sub = d.subject || {};
    var trail = (sub.trailer && sub.trailer.videoAddress) || (d.trailer && d.trailer.videoAddress) || {};
    var links = [];
    var posts = (((d.postList || {}).items) || []);
    posts.forEach(function (p) {
      var l = p.link || {};
      if (l.url) links.push({ title: p.title || '', url: l.url, media: p.mediaType || '' });
    });
    return {
      title: sub.title || '', poster: (sub.cover && sub.cover.url) || '',
      trailer: trail.url || '', links: links
    };
  }
  function streamServers(result) {
    var d = (result || {}).data || result || {};
    var out = [];
    ['streams', 'hls', 'dash'].forEach(function (k) {
      (d[k] || []).forEach(function (x) { out.push({ kind: k, url: (typeof x === 'string' ? x : (x.url || x.src || x.playUrl || '')), quality: x.quality || x.resolution || '', raw: x }); });
    });
    return out.filter(function (x) { return x.url; });
  }
  function everyone(opts) { return get('/wefeed-h5api-bff/subject/everyone-search', opts); }
  function platformPlay(platform, opts) { return get('/wefeed-h5api-bff/platform/play-list?' + qs({ page: (opts || {}).page || 1, perPage: (opts || {}).perPage || 20, platform: platform || 'netflix' }), opts); }

  var api = { BASE: BASE, API: API, ENDPOINTS: ENDPOINTS, request: request, norm: norm, collect: collect,
    getHome: getHome, trending: trending, filter: filter, countryCode: countryCode,
    appPkgs: appPkgs, ranking: ranking, suggest: suggest, search: search, detail: detail,
    rec: rec, everyone: everyone, platformPlay: platformPlay,
    detailByPath: detailByPath, seasons: seasons, play: play, fullStreams: fullStreams, guestToken: guestToken, playFull: playFull, streamServers: streamServers, detailMedia: detailMedia };

  return api;
})();
const CACHE = new Map(), V = '20261130h';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function wrap(key, fn, ttl) { const h = CACHE.get(key); if (h && Date.now() - h.t < (ttl || 120000)) return h.v; const v = fn(); CACHE.set(key, { t: Date.now(), v }); if (CACHE.size > 300) CACHE.clear(); return v; }
async function cached(key, fn, ttl) { const h = CACHE.get(key); if (h && Date.now() - h.t < (ttl || 600000)) return h.v; const v = await fn(); CACHE.set(key, { t: Date.now(), v }); return v; }
function safeSrc(u) { try { const x = new URL(String(u || '')); if (!/^https?:$/.test(x.protocol)) return ''; if (!/(^|\.)(aoneroom\.com|moviebox\.xyz|hakunaymatata\.com)$/.test(x.hostname)) return ''; return x.href; } catch (e) { return ''; } }
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
/* fetch JSON; fetch bawaan runtime otomatis mengikuti redirect dan
   mengurai gzip/br. */
async function fetchJSON(url, opts) {
  const r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(40000) }, opts || {}));
  const t = await r.text();
  if (!r.ok) throw new Error('HTTP ' + r.status + ': ' + t.slice(0, 160));
  return JSON.parse(t);
}
async function guestToken() {
  const key = 'mb_guest', h = CACHE.get(key);
  if (h && Date.now()-h.t < 3600000 && h.v) return h.v;
  let tok = '';
  try {
    const r = await fetch('https://mzfi.me/wefeed-h5api-bff/home?host=themoviebox.xyz', { headers: { Referer: 'https://mzfi.me/', 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    const cookies = (typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : []) || [];
    for (const c of cookies) { const m = c.match(/^token=([^;]+)/); if (m) { tok = m[1]; break; } }
    if (!tok) { const m = (r.headers.get('set-cookie') || '').match(/token=([^;\s]+)/); if (m) tok = m[1]; }
    await r.text().catch(() => {});
  } catch (e) {}
  CACHE.set(key,{t:Date.now(),v:tok}); return tok;
}
async function fetchPlay(id, se, ep, pp) {
  const tok = await guestToken();
  if (!tok) throw new Error('guest token tidak tersedia');
  const ref = 'https://mzfi.me/spa/videoPlayPage/movies/' + encodeURIComponent(String(pp||'')) + '?id=' + encodeURIComponent(String(id||'')) + '&type=%2Fmovie%2Fdetail&detailSe=&detailEp=&lang=en';
  const q = new URLSearchParams({ subjectId:String(id||''), se:String(se||0), ep:String(ep == null || ep === '' ? 1 : ep), detailPath:String(pp||''), streamSignType:'1' });
  q.append('supportCodecs[h264]','1');
  const headers = { 'Referer':ref, 'Authorization':'Bearer '+tok, 'x-vip-restrict':'1', 'x-no-high-risk-restrict':'0', 'X-Client-Info':'{"timezone":"Asia/Kuala_Lumpur"}', 'X-Request-Lang':'en', 'X-Source':'', 'Accept':'application/json', 'sec-ch-ua-platform':'"Windows"', 'sec-ch-ua':'"Chromium";v="158", "Not.A/Brand";v="24", "Microsoft Edge";v="158"', 'sec-ch-ua-mobile':'?0', 'Sec-Fetch-Site':'same-origin', 'Sec-Fetch-Mode':'cors', 'Sec-Fetch-Dest':'empty', 'User-Agent':UA };
  return fetchJSON('https://mzfi.me/wefeed-h5api-bff/subject/play?'+q.toString(), { headers });
}
function hasPlayable(r) {
  const d = (r && r.data) || {};
  return ['streams','hls','dash'].some(k => Array.isArray(d[k]) && d[k].some(x => x && (typeof x === 'string' ? x : x.url)));
}
async function playFull(id, se, ep, pp) {
  /* FIX 2026-11-29: film (movie) di API MovieBox memakai ep=0, bukan ep=1.
     Detail bilang seasons=[{se:0, maxEp:0}] — tapi semua link situs memakai
     ep=1, sehingga /subject/play balas streams:[] dan situs jatuh ke
     trailer (yang durasinya pas 300 detik = 5 menit). Karena itu coba
     dulu (se,ep) yang diminta, lalu (0,0), (se,0), (0,1) sampai ada
     stream yang bisa diputar. Fallback (0,0) hanya untuk se 0/1 supaya
     serial season 2+ tidak salah lompat ke episode 0. */
  se = Number(se) || 0; ep = Number(ep) || 0;
  const tries = [[se, ep]];
  if (se <= 1) tries.push([0, 0], [se, 0], [0, 1]);
  const seen = new Set(), queue = [];
  tries.forEach(([a, b]) => { const k = a + ':' + b; if (!seen.has(k)) { seen.add(k); queue.push([a, b]); } });
  let first = null;
  for (const [s, e] of queue) {
    let r;
    try { r = await fetchPlay(id, s, e, pp); } catch (err) { if (!first) throw err; continue; }
    if (!first) first = r;
    if (hasPlayable(r)) return r;
  }
  return first;
}
async function searchApi(q) {
  const tok = await guestToken();
  if (!tok || !q) return [];
  const key = 'search:'+q.toLowerCase();
  const h = CACHE.get(key); if (h && Date.now()-h.t < 300000) return h.v;
  try {
    const r = await fetchJSON('https://mzfi.me/wefeed-h5api-bff/subject/search', { method:'POST', headers:{ 'Referer':'https://mzfi.me/', 'Authorization':'Bearer '+tok, 'Content-Type':'application/json', 'x-vip-restrict':'1', 'x-request-lang':'en', 'X-Client-Info':'{"timezone":"Asia/Kuala_Lumpur"}', 'User-Agent':UA }, body: JSON.stringify({ keyword:String(q), page:1, perPage:24, subjectType:0 }) });
    const items = M.collect(r.data || {}).slice(0,24).map(x => ({ word:x.title, title:x.title, path:x.detailPath, id:x.id, poster:x.cover, backdrop:x.backdrop, rating:x.rating, year:x.year, genre:x.genre }));
    CACHE.set(key,{t:Date.now(),v:items}); return items;
  } catch (e) { return []; }
}
async function videoProxy(req, u) {
  let t; try { t = new URL(String(u.searchParams.get('src')||'')); } catch (e) { return send(400,'bad src','text/plain'); }
  if (!/^(bcdnxw|sbcdnw)\.hakunaymatata\.com$/.test(t.hostname)) return send(403,'host not allowed','text/plain');
  const headers = { 'Referer':'https://mzfi.me/', 'User-Agent': UA };
  const range = req.headers.get('range'); if (range) headers['Range'] = range;
  let up;
  try { up = await fetch(t.href, { headers, signal: AbortSignal.timeout(15000) }); }
  catch (e) { return send(502, String((e && e.message) || e), 'text/plain'); }
  const h = new Headers();
  h.set('Content-Type', up.headers.get('content-type') || 'video/mp4');
  h.set('Accept-Ranges','bytes'); h.set('Cache-Control','public,max-age=300'); h.set('X-Content-Type-Options','nosniff');
  const cl = up.headers.get('content-length'); if (cl) h.set('Content-Length', cl);
  const cr = up.headers.get('content-range'); if (cr) h.set('Content-Range', cr);
  return new Response(up.body, { status: up.status, headers: h });
}

function pageTemplate() { return TEMPLATE; }
function nav() {
  return `<header class="nav" id="nav"><div class="nav-inner"><a class="logo" href="${PREFIX}/"><span class="logo-mark">M</span><span class="logo-text">MOVIE<span>BOX</span></span></a>`
    + `<nav class="nav-links"><a href="${PREFIX}/" class="active">Home</a><a href="#row-popular">Movies</a><a href="#row-trending">TV Shows</a><a href="#genre-strip">Categories</a><a href="#row-mylist">My List</a></nav>`
    + `<div class="nav-actions"><button class="icon-btn" id="search-open" aria-label="Cari"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button><span class="avatar">M</span><button class="icon-btn menu-btn" id="menu-open" aria-label="Menu"><svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button></div></div></header>`
    + `<div class="drawer" id="drawer"><button class="drawer-close" id="drawer-close">✕</button><a href="${PREFIX}/">Home</a><a href="#row-popular">Movies</a><a href="#row-trending">TV Shows</a><a href="#genre-strip">Categories</a><a href="#row-mylist">My List</a><a href="${PREFIX}/api/trending">API</a></div>`;
}
function searchOverlay() {
  return `<div class="search-overlay" id="search-overlay"><div class="search-top"><button class="back" id="search-close">←</button><div class="search-field"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="search-input" placeholder="Judul, genre, atau orang" autocomplete="off"></div></div><div class="search-body" id="search-body"><p class="search-hint">Mulai ketik untuk mencari…</p></div></div>`;
}
function layout(title, body, hero) {
  const vars = {
    TITLE: esc(title), PREFIX: PREFIX, VERSION: V,
    PREFIX_JSON: JSON.stringify(PREFIX), VERSION_JSON: JSON.stringify(V),
    NAV: nav(), MAIN_CLASS: hero ? 'has-hero' : '', BODY: body, SEARCH: searchOverlay()
  };
  return pageTemplate().replace(/\{\{(\w+)\}\}/g, (m, k) => Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : m);
}
function playerMarkup(src, poster, footLeft, footRight, autoplay) {
  if (!src) return '<p class="empty">Tidak ada sumber video yang bisa diputar.</p>';
  /* FIX 2026-11-29: tombol ▶ dulu tidak punya handler sama sekali —
     diklik tidak terjadi apa-apa. Sekarang dihidupkan oleh app.js
     (putar/jeda + sembunyikan saat jalan + pesan error kalau video
     gagal dimuat). Tautan "Buka video langsung" di bawah player adalah
     jalan keluar kalau CDN stream menolak koneksi browser ini. */
  return `<div class="player"><video controls playsinline${autoplay ? ' autoplay muted' : ''} preload="metadata" referrerpolicy="no-referrer" poster="${esc(poster||'')}" src="${esc(src)}"></video>`
    + `<button class="play-overlay" type="button" aria-label="Putar video"><span>▶</span><b>${autoplay ? 'LANJUTKAN' : 'PUTAR'}</b></button>`
    + `<p class="player-err" hidden></p>`
    + `<div class="player-foot"><span>${esc(footLeft||'')}</span><span>${esc(footRight||'')}</span></div>`
    + `<div class="player-tools"><a href="${esc(src)}" target="_blank" rel="noopener">Buka video langsung ↗</a><span>Kalau video tidak jalan, coba tautan ini di browser / pemutar lain.</span></div></div>`;
}
function slideMarkup(s) {
  return `<div class="hero-slide${s.active ? ' active' : ''}" data-path="${esc(s.path)}" style="--img:url('${esc(s.backdrop)}')">`
    + `<div class="hero-art" style="background-image:url('${esc(s.backdrop)}')"></div><div class="hero-shade"></div>`
    + `<div class="hero-copy"><div class="hero-kicker"><span class="redbar"></span>MOVIEBOX ORIGINAL · FEATURED</div>`
    + `<h1>${esc(s.title)}</h1><div class="hero-meta"><span class="score">★ ${esc(s.rating||'8.0')}</span><span>${esc(s.year)}</span><span>${esc(s.genre||'')}</span><span>HD</span></div>`
    + `<p class="hero-desc">${esc(s.description||'')}</p><div class="hero-actions"><a class="btn-primary" href="${PREFIX}/play?id=${encodeURIComponent(s.id)}&se=${encodeURIComponent(s.se)}&ep=1&path=${encodeURIComponent(s.path)}">▶ Nonton Sekarang</a><button class="btn-ghost" data-list="${esc(s.id)}" data-title="${esc(s.title)}">＋ My List</button></div></div></div>`;
}
function rowMarkup(id, title, note) { return `<section class="row" id="row-${esc(id)}" data-row="${esc(id)}"><div class="row-head"><h2>${esc(title)}</h2><span>${esc(note||'')}</span></div><div class="row-track"><div class="skeleton-track">${Array.from({length:8},()=>'<div class="sk-card"></div>').join('')}</div><button class="arrow left" data-dir="-1" aria-label="Sebelumnya">‹</button><button class="arrow right" data-dir="1" aria-label="Berikutnya">›</button></div></section>`; }
function genreStrip() { const g=[['2026','2026 Releases'],['anime','Anime'],['newseries','New Series'],['action','Action'],['horror','Horror'],['romance','Romance'],['comedy','Comedy'],['sci-fi','Sci-Fi'],['drama','Drama'],['fantasy','Fantasy'],['animation','Animation']]; return `<div class="genre-strip" id="genre-strip">${g.map(([k,n])=>`<button class="genre-chip" data-genre="${k}">${n}</button>`).join('')}</div>`; }

async function catalog() {
  return cached('catalog', async () => {
    const [trend, filter, ch1, ch4, ch7] = await Promise.all([M.trending(), M.filter(2), M.filter(1), M.filter(4), M.filter(7)]);
    const seen = new Set(), all = [];
    trend.concat(filter, ch1, ch4, ch7).forEach(x => { if (x && x.id && !seen.has(x.id)) { seen.add(x.id); all.push(x); } });
    const simple = x => ({ id:x.id, title:x.title, poster:x.cover, backdrop:x.backdrop || x.cover, year:x.year, rating:x.rating, genre:x.genre, path:x.detailPath, country:x.country });
    const byRating = all.slice().filter(x => parseFloat(x.rating) > 0).sort((a,b) => parseFloat(b.rating)-parseFloat(a.rating));
    const byDate = all.slice().sort((a,b) => String(b.year).localeCompare(String(a.year)));
    const pickGenre = g => { const m = all.filter(x => new RegExp(g.replace('-',''),'i').test((x.genre||'').replace('-',''))); return m.length >= 6 ? m : all.slice(0,18); };
    const slides = [];
    for (const x of trend.slice(0,5)) {
      let desc = '', se = 0;
      try { const d = await M.detailByPath(x.detailPath); const sub = (d||{}).subject||{}; desc = sub.description || ''; const ss = ((d||{}).resource||{}).seasons||[]; se = ss.length ? ss[ss.length-1].se : 0; } catch (e) {}
      slides.push(Object.assign(simple(x), { description: desc || x.title + ' — tonton sekarang di MovieBox.', se, active: slides.length === 0 }));
    }
    const rows = [
      { id:'trending', title:'Trending Now', note:'Paling banyak ditonton', items:trend.map(simple) },
      { id:'popular', title:'Popular Movies', note:'Pilihan bulan ini', items:filter.map(simple) },
      { id:'toprated', title:'Top Rated', note:'Rating tertinggi', items:byRating.map(simple) },
      { id:'latest', title:'Latest Releases', note:'Rilis terbaru', items:byDate.map(simple) },
      { id:'recommended', title:'Recommended For You', note:'Berdasarkan katalog', items:all.slice().reverse().map(simple) },
      { id:'2026', title:'2026 Releases', note:'Rilis tahun ini', items:all.filter(x=>String(x.year||'').indexOf('2026')===0).map(simple) },
      { id:'anime', title:'Latest Anime', note:'Anime & serial Jepang', items:ch1.filter(x=>/animation|anime|japan/i.test((x.genre||'')+' '+(x.country||'')) || /naruto|dragon ball|one piece| Attack/i.test(x.title||'')).concat(ch1).slice(0,36).map(simple) },
      { id:'newseries', title:'New Series', note:'Serial terbaru', items:ch7.map(simple) },
      { id:'action', title:'Action Movies', note:'Genre', items:pickGenre('action').map(simple) },
      { id:'horror', title:'Horror Movies', note:'Genre', items:pickGenre('horror').map(simple) },
      { id:'romance', title:'Romance Movies', note:'Genre', items:pickGenre('romance').map(simple) },
      { id:'comedy', title:'Comedy Movies', note:'Genre', items:pickGenre('comedy').map(simple) },
      { id:'scifi', title:'Sci-Fi Movies', note:'Genre', items:pickGenre('sci').map(simple) },
      { id:'recent', title:'Recently Added', note:'Baru masuk', items:byDate.slice().reverse().map(simple) }
    ];
    return { hero:slides, rows, genres:['action','horror','romance','comedy','sci-fi','drama','fantasy','animation'] };
  }, 600000);
}

async function home() {
  const c = await catalog();
  const rows = c.rows.map(r => rowMarkup(r.id, r.title, r.note));
  const extra = `<section class="row" id="row-continue" data-row="continue"><div class="row-head"><h2>Continue Watching</h2><span>Dari perangkat ini</span></div><div class="row-track"><div class="empty-track">Belum ada yang ditonton.</div><button class="arrow left" data-dir="-1">‹</button><button class="arrow right" data-dir="1">›</button></div></section>`
    + `<section class="row" id="row-mylist" data-row="mylist"><div class="row-head"><h2>My List</h2><span>Tersimpan di perangkat ini</span></div><div class="row-track"><div class="empty-track">Belum ada judul disimpan.</div><button class="arrow left" data-dir="-1">‹</button><button class="arrow right" data-dir="1">›</button></div></section>`;
  const body = `<section class="hero" id="hero"><div class="slides">${c.hero.map(slideMarkup).join('')}</div><div class="hero-dots">${c.hero.map((s,i)=>`<button class="dot${i===0?' active':''}" data-i="${i}" aria-label="Slide ${i+1}"></button>`).join('')}</div><div class="hero-fade"></div></section>`
    + `<div class="catalog">${genreStrip()}${rows.slice(0,4).join('')}${extra.slice(0,0)}${rows.slice(4,8).join('')}${extra.slice(0,0)}${rows.slice(8).join('')}${extra}</div>`;
  return layout('Beranda', body, true).replace('<script>window.__MB=', `<script id="catalog-data" type="application/json">${JSON.stringify(c).replace(/</g,'\\u003c')}</script><script>window.__MB=`);
}

async function detailPage(pp) {
  let d = {}, media = { title:'', poster:'', backdrop:'', trailer:'', links:[] }, seasons = [];
  try { d = await wrap('detail:'+pp, () => M.detailByPath(pp), 600000); const sub=(d||{}).subject||{}; media = { title:sub.title||'', poster:(sub.cover&&sub.cover.url)||'', backdrop:(sub.stills&&sub.stills.url)||'', trailer:(sub.trailer&&sub.trailer.videoAddress&&sub.trailer.videoAddress.url)||'', links:[] }; const posts=((d||{}).postList||{}).items||[]; posts.forEach(p=>{if(p.link&&p.link.url)media.links.push({title:p.title||'',url:p.link.url})}); seasons = ((d||{}).resource||{}).seasons||[]; } catch (e) {}
  const sub = (d||{}).subject || {};
  const meta = [sub.releaseDate, sub.countryName, sub.genre, sub.imdbRatingValue ? '★ '+sub.imdbRatingValue : ''].filter(Boolean).join('  ·  ');
  const firstSe = seasons.length ? seasons[seasons.length-1].se : 0;
  let full = [];
  try { const fp = await playFull(sub.subjectId||'', firstSe, 1, pp); full = ((fp.data||{}).streams||[]).filter(x=>x.url&&!x.vipLocked); } catch (e) {}
  const fullUrl = full.length ? safeSrc(full[0].url) : '';
  /* FIX 2026-11-29: JANGAN lewat proxy /video untuk stream hakunaymatata.
     CDN-nya menolak (HTTP 426/428) semua request dari IP datacenter —
     terbukti dari VM ini DAN dari VPS produksi — jadi proxy justru
     menjamin video tidak bisa diputar. URL stream langsung diberikan
     ke <video> supaya diunduh dari IP penonton (rumahan), sama seperti
     web player resmi MovieBox. */
  const playerSrc = fullUrl || media.trailer;
  const player = playerMarkup(playerSrc, media.backdrop||media.poster, full.length ? `EPISODE · S${firstSe} E1 · ${full[0].resolutions}p` : 'TRAILER · fallback', full.length ? full.length+' server gratis' : 'stream tidak tersedia', true).replace('<div class="player-foot">', `<div class="player-foot"><a href="${PREFIX}/play?id=${encodeURIComponent(sub.subjectId||'')}&se=${encodeURIComponent(firstSe)}&ep=1&path=${encodeURIComponent(pp||'')}">Pilih kualitas ↗</a>`);
  const eps = seasons.length ? seasons.map(s => { const maxEp = Number(s.maxEp)||0; const items=[];
    if (maxEp === 0) {
      /* Film: tidak ada episode bernomor; satu tombol putar dengan ep=0. */
      items.push(`<a class="ep" href="${PREFIX}/play?id=${encodeURIComponent(sub.subjectId||'')}&se=${esc(s.se)}&ep=0&path=${encodeURIComponent(pp||'')}"><span>PUTAR FILM</span><b>▶</b></a>`);
    } else {
      for(let e=1;e<=Math.min(maxEp,40);e++) items.push(`<a class="ep" href="${PREFIX}/play?id=${encodeURIComponent(sub.subjectId||'')}&se=${esc(s.se)}&ep=${e}&path=${encodeURIComponent(pp||'')}"><span>E${String(e).padStart(2,'0')}</span><b>▶</b></a>`);
    }
    return `<div class="ep-group"><div class="ep-label">${maxEp===0 ? 'FILM' : `SEASON ${esc(s.se)} · ${esc(s.maxEp)} episode`}</div><div class="ep-grid">${items.join('')}</div></div>`; }).join('') : '<p class="empty">Data season belum tersedia.</p>';
  const links = media.links.length ? `<div class="source-links">${media.links.slice(0,12).map(l=>`<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title||'Sumber komunitas')} ↗</a>`).join('')}</div>` : '';
  return layout(media.title||'Detail', `<section class="detail-hero" style="--bg:url('${esc(media.backdrop||media.poster)}')"><div class="detail-shade"></div><div class="detail-copy"><button class="back-link" onclick="history.back()">← Kembali</button><div class="hero-kicker"><span class="redbar"></span>DETAIL</div><h1>${esc(media.title||'Detail')}</h1><p class="hero-meta">${esc(meta)}</p><p class="hero-desc">${esc(sub.description||'')}</p><a class="btn-primary" href="${PREFIX}/play?id=${encodeURIComponent(sub.subjectId||'')}&se=${encodeURIComponent(firstSe)}&ep=1&path=${encodeURIComponent(pp||'')}">▶ Nonton Sekarang</a></div></section><section class="watch-block">${player}${links}</section><section class="detail-eps"><h2>Episode</h2>${eps}</section>`);
}

async function playPage(id, se, ep, pp) {
  let d = {}, servers = [];
  try {
    d = await playFull(id, se, ep, pp); const data = d.data || {};
    servers = (data.streams||[]).filter(x=>x.url&&!x.vipLocked).map(x=>({kind:x.resolutions+'p',url:x.url,quality:x.resolutions,raw:x}));
    if (!servers.length) {
      /* Fallback ke API aoneroom langsung; film juga dicoba dengan ep=0. */
      for (const e of [ep, 0]) {
        try { d = await M.play(id,se,e,pp); servers = M.streamServers(d).filter(x=>x.url); if (servers.length) break; } catch (err) {}
      }
    }
  } catch (e) { d = { error:e.message }; }
  let det = { trailer:'', poster:'', backdrop:'', title:'', type:0 };
  try { const dd = (await M.detailByPath(pp)).subject||{}; det = { title:dd.title||'', poster:(dd.cover&&dd.cover.url)||'', backdrop:(dd.stills&&dd.stills.url)||'', trailer:(dd.trailer&&dd.trailer.videoAddress&&dd.trailer.videoAddress.url)||'', type:dd.subjectType||0 }; } catch (e) {}
  const isMovie = Number(det.type) === 1;
  const src = servers.length ? servers[0].url : det.trailer;
  let playSrc = safeSrc(src); /* stream langsung, tanpa proxy /video (lihat detailPage) */
  const player = playerMarkup(playSrc, det.backdrop||det.poster, servers.length ? (isMovie ? 'STREAM · FILM' : `STREAM · S${esc(se)} E${esc(ep)}`) : (isMovie ? 'TRAILER · FILM' : `TRAILER · S${esc(se)} E${esc(ep)}`), servers.length ? servers.length+' server' : 'Pratinjau — butuh sesi app', true);
  const rows = servers.map(x=>`<a class="server-row" href="${PREFIX}/watch?src=${encodeURIComponent(x.url)}&title=${encodeURIComponent(det.title||'')}&poster=${encodeURIComponent(det.backdrop||det.poster||'')}"><span>${esc(x.kind)}</span><code>${esc(x.url)}</code><b>▶</b></a>`).join('');
  return layout(det.title||'Nonton', `<section class="page-head"><button class="back-link" onclick="history.back()">← Kembali</button><div class="hero-kicker"><span class="redbar"></span>PLAYBACK</div><h1>${esc(det.title||'Nonton')}</h1><p class="hero-meta">${isMovie ? 'Film · Full Movie' : `Season ${esc(se)} · Episode ${esc(ep)}`}</p></section><section class="watch-block">${player}</section><section class="servers"><h2>Server tersedia</h2>${rows||'<p class="empty">API balas streams/hls/dash kosong.</p>'}<details class="raw"><summary>Lihat respons API mentah</summary><pre>${esc(JSON.stringify(d,null,2))}</pre></details></section>`);
}

async function watchPage(u) {
  let src = safeSrc(u.searchParams.get('src'));
  const title = u.searchParams.get('title') || 'Tonton';
  const poster = u.searchParams.get('poster') || '';
  /* stream langsung, tanpa proxy /video (lihat detailPage) */
  const player = src ? playerMarkup(src, poster, esc(title), 'MOVIEBOX PLAYER', true) : `<div class="player empty-player"><p>Masukkan tautan video dari API publik.</p><form class="searchline wide" method="get"><input name="src" placeholder="https://…"><button type="submit">PUTAR ▶</button></form></div>`;
  return layout('Tonton', `<section class="page-head"><button class="back-link" onclick="history.back()">← Kembali</button><div class="hero-kicker"><span class="redbar"></span>PLAYER</div><h1>${esc(title)}</h1></section><section class="watch-block">${player}</section>`);
}

function send(st, body, type) { return new Response(body, { status: st, headers: { 'Content-Type': type || 'text/html; charset=utf-8', 'Cache-Control': 'public,max-age=60', 'X-Content-Type-Options': 'nosniff' } }); }
export async function onRequest(context) {
  const req = context.request;
  try {
    const u = new URL(req.url,'http://x'); let p = u.pathname;
    if (p === PREFIX) p = PREFIX+'/';
    if (p.indexOf(PREFIX+'/') !== 0) { send(404,'Not found','text/plain'); return; }
    const sub = p.slice(PREFIX.length) || '/';
    if (sub === '/') return send(200,await home());
    if (sub === '/index.html') return new Response(null, { status: 302, headers: { Location: PREFIX+'/' } });
    if (sub === '/detail') return send(200,await detailPage((u.searchParams.get('path')||'').trim()));
    if (sub === '/play') return send(200,await playPage((u.searchParams.get('id')||'').trim(),u.searchParams.get('se')||0,u.searchParams.get('ep')||1,(u.searchParams.get('path')||'').trim()));
    if (sub === '/watch') return send(200,await watchPage(u));
    if (sub === '/api/catalog') return send(200,JSON.stringify(await catalog()),'application/json');
    if (sub === '/api/search') {
      const q=(u.searchParams.get('q')||'').trim();
      const items=[], seen=new Set();
      function push(x){ if(!x || !x.word && !x.title) return; const id=x.id||''; if(id && seen.has(id)) return; if(id) seen.add(id); items.push(Object.assign({},x,{poster:x.poster||PREFIX+'/assets/no-poster.svg',backdrop:x.backdrop||x.poster||PREFIX+'/assets/no-poster.svg'})); }
      (await searchApi(q)).forEach(push);
      const c=await catalog(), all=[];
      c.rows.forEach(r=>r.items.forEach(x=>{ if(!all.some(y=>y.id===x.id)) all.push(x); }));
      all.filter(x=>q && String(x.title||'').toLowerCase().includes(q.toLowerCase())).forEach(x=>push({word:x.title,title:x.title,path:x.path,id:x.id,poster:x.poster,backdrop:x.backdrop,rating:x.rating,year:x.year,genre:x.genre}));
      try { ((await M.suggest(q)).items||[]).forEach(x=>{ const sj=x.subject||{}; push({word:x.word,title:sj.title||'',path:sj.detailPath||'',id:sj.subjectId||'',poster:(sj.cover&&sj.cover.url)||'',backdrop:(sj.stills&&sj.stills.url)||''}); }); } catch(e){}
      return send(200,JSON.stringify({items:items.slice(0,40),q}),'application/json');
    }
    if (sub === '/api/trending') return send(200,JSON.stringify(await M.trending(),null,2),'application/json');
    if (sub === '/api/filter') return send(200,JSON.stringify(await M.filter(u.searchParams.get('channel')||2),null,2),'application/json');
    if (sub === '/api/suggest') return send(200,JSON.stringify(await M.suggest(u.searchParams.get('q')||''),null,2),'application/json');
    if (sub === '/api/detail') return send(200,JSON.stringify(await M.detailByPath(u.searchParams.get('path')||''),null,2),'application/json');
    if (sub === '/api/play') return send(200,JSON.stringify(await playFull(u.searchParams.get('id')||'',u.searchParams.get('se')||0,u.searchParams.get('ep')||1,u.searchParams.get('path')||''),null,2),'application/json');
    if (sub === '/video') return videoProxy(req,u);
    if (sub === '/moviebox.js') return send(404,'nf','text/plain');
    if (sub.indexOf('/assets/') === 0) { const n=sub.slice(8); if(!/^[A-Za-z0-9._-]+$/.test(n)||!ASSETS[n]) return send(404,'nf','text/plain'); return send(200,ASSETS[n].body,ASSETS[n].type); }
    return send(404,'Not found','text/plain');
  } catch (e) { return send(500,layout('Error',`<section class="page-head"><h1>Oops</h1><p>${esc(e.message)}</p></section>`)); }
}
