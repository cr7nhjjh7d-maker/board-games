
/* ===== 공통 마감 레이어 (2026-12-16): 테마 1탭 · 내 기록 배지 · 맨 위로 ===== */
(function () {
  'use strict';
  var D = document;
  if (!D || !D.documentElement) return;
  var root = D.documentElement;
  var KEY = 'px.theme';
  function safe(fn, d) { try { return fn(); } catch (e) { return d; } }

  /* 앱이 <html lang> 을 바꾸지 않고 자기 저장값으로만 언어를 기억하는 경우(보드게임 bg.lang)를 위해
     html lang 이 한국어일 때만 앱 저장값을 한 번 더 본다. */
  var LANG_KEY = 'bg.lang';
  function storeLang() {
    if (!LANG_KEY) return '';
    var v = safe(function () { return localStorage.getItem(LANG_KEY); }, null);
    if (v === null || v === undefined) return '';
    var t = String(v);
    try { var j = JSON.parse(t); if (typeof j === 'string') t = j; } catch (e) { }
    t = String(t).toLowerCase();
    return (t === 'en' || t === 'ja' || t === 'zh') ? t : '';
  }
  function lang() {
    var l = String(safe(function () { return root.getAttribute('lang') || ''; }, '') || '').toLowerCase();
    if (l.indexOf('zh') === 0) return 'zh';
    if (l.indexOf('ja') === 0) return 'ja';
    if (l.indexOf('en') === 0) return 'en';
    var s2 = storeLang();
    if (s2) return s2;
    return 'ko';
  }
  var TXT = {
    themeDark: { ko: '다크 모드로 전환', en: 'Switch to dark mode', ja: 'ダークモードに切り替え', zh: '切换到深色模式' },
    themeLight: { ko: '라이트 모드로 전환', en: 'Switch to light mode', ja: 'ライトモードに切り替え', zh: '切换到浅色模式' },
    top: { ko: '맨 위로', en: 'Back to top', ja: 'ページ上部へ', zh: '回到顶部' }
  };
  function T(k) { var o = TXT[k]; return o ? (o[lang()] || o.ko) : ''; }

  /* ---------------- 테마 ---------------- */
  function storedTheme() {
    var v = safe(function () { return localStorage.getItem(KEY); }, null);
    return (v === 'dark' || v === 'light') ? v : '';
  }
  function osTheme() {
    var dark = safe(function () { return window.matchMedia('(prefers-color-scheme: dark)').matches; }, false);
    return dark ? 'dark' : 'light';
  }
  function attrTheme() {
    var a = String(safe(function () { return root.getAttribute('data-theme'); }, '') || '');
    return (a === 'dark' || a === 'light') ? a : '';
  }
  function nowTheme() { return attrTheme() || storedTheme() || osTheme(); }

  var themeBtn = null;
  function syncThemeBtn() {
    if (!themeBtn) return;
    var dark = nowTheme() === 'dark';
    themeBtn.textContent = dark ? '☀️' : '🌙';
    var label = T(dark ? 'themeLight' : 'themeDark');
    themeBtn.setAttribute('aria-label', label);
    themeBtn.setAttribute('title', label);
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }
  function setTheme(t, save) {
    if (t !== 'dark' && t !== 'light') return;
    root.setAttribute('data-theme', t);
    safe(function () {
      var m = D.querySelector('meta[name="color-scheme"]');
      if (m) m.setAttribute('content', t === 'dark' ? 'dark light' : 'light dark');
    });
    if (save) safe(function () { localStorage.setItem(KEY, t); });
    syncThemeBtn();
    if (PM.hooks && typeof PM.hooks.onTheme === 'function') safe(function () { PM.hooks.onTheme(t); });
  }
  function toggleTheme() { setTheme(nowTheme() === 'dark' ? 'light' : 'dark', true); }

  function buildThemeBtn() {
    var mount = safe(function () { return D.querySelector('#pmThemeMount'); }, null);
    if (!mount || !mount.insertBefore) return;
    var b = D.createElement('button');
    b.setAttribute('type', 'button');
    b.setAttribute('id', 'pmTheme');
    b.setAttribute('class', 'pm-theme');
    b.addEventListener('click', function (e) { if (e && e.preventDefault) e.preventDefault(); toggleTheme(); });
    mount.appendChild(b);
    themeBtn = b;
    syncThemeBtn();
  }

  /* ---------------- 내 기록 배지 ---------------- */
  function renderBadge() {
    var box = safe(function () { return D.getElementById('pmBadge'); }, null);
    if (!box) return;
    var txt = '';
    try { txt = String(BADGE(lang()) || ''); } catch (e) { txt = ''; }
    if (box.textContent !== txt) box.textContent = txt;
    if (txt) box.removeAttribute('hidden'); else box.setAttribute('hidden', '');
  }

  /* ---------------- 맨 위로 ---------------- */
  var SCROLLED = 300, topBtn = null;
  function scroller() { return safe(function () { return D.querySelector('#screenHome'); }, null); }
  function scrollTop() {
    if ('#screenHome') {
      var el = scroller();
      if (el && el.scrollTo) { safe(function () { el.scrollTo({ top: 0, behavior: 'smooth' }); }); return; }
    }
    safe(function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
  function placeTop() {
    if (!topBtn) return;
    safe(function () {
      var vh = window.innerHeight || 844;
      var off = 14;
      var bars = '';
      if (bars) {
        var list = bars.split(',');
        for (var i = 0; i < list.length; i++) {
          var el = safe(function () { return D.querySelector(list[i]); }, null);
          if (!el) continue;
          var r = safe(function () { return el.getBoundingClientRect(); }, null);
          if (!r || !r.height) continue;
          if (r.top < vh && r.top > vh * 0.55) off = Math.max(off, Math.round(vh - r.top) + 10);
        }
      }
      if (topBtn.style) topBtn.style.bottom = 'calc(' + off + 'px + env(safe-area-inset-bottom))';
    });
  }
  /* 시트·모달이 열려 있으면 화면을 덮으므로 TOP 을 숨긴다(버튼을 가리지 않게) */
  var overlayShown = false;
  function refreshOverlay() {
    var els = safe(function () { return D.querySelectorAll('[class*="sheet"],[class*="modal"],[class*="Modal"],[class*="overlay"]'); }, null);
    overlayShown = false;
    if (!els || !els.length) return;
    var vw = safe(function () { return window.innerWidth || 390; }, 390);
    var vh = safe(function () { return window.innerHeight || 844; }, 844);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var r = safe(function () { return el.getBoundingClientRect(); }, null);
      if (!r || r.width < vw * 0.85 || r.height < vh * 0.5) continue;
      var cs = safe(function () { return getComputedStyle(el); }, null);
      if (!cs || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue;
      overlayShown = true;
      return;
    }
  }
  function syncTop() {
    if (!topBtn) return;
    var y = 0;
    if ('#screenHome') {
      var el = scroller();
      y = el ? (el.scrollTop || 0) : 0;
    } else {
      y = safe(function () { return window.pageYOffset || root.scrollTop || 0; }, 0);
    }
    var on = y > SCROLLED && !overlayShown;
    if (on) topBtn.classList.add('show'); else topBtn.classList.remove('show');
    if (on) placeTop();
  }
  function buildTopBtn() {
    safe(function () {
      var b = D.createElement('button');
      b.setAttribute('type', 'button');
      b.setAttribute('id', 'pmTop');
      b.setAttribute('class', 'pm-top');
      b.textContent = '⬆';
      b.setAttribute('aria-label', T('top'));
      b.setAttribute('title', T('top'));
      b.addEventListener('click', function (e) { if (e && e.preventDefault) e.preventDefault(); scrollTop(); });
      D.body.appendChild(b);
      topBtn = b;
      var target = null;
      if ('#screenHome') target = scroller();
      var host = target || window;
      if (host && host.addEventListener) host.addEventListener('scroll', syncTop, { passive: true });
      if (window.addEventListener) window.addEventListener('resize', function () { placeTop(); syncTop(); }, { passive: true });
      syncTop();
    });
  }

  var PM = {
    refresh: function () { safe(renderBadge); safe(placeTop); safe(syncTop); safe(syncThemeBtn); },
    setTheme: setTheme,
    toggle: toggleTheme,
    lang: lang,
    hooks: null
  };
  window.__PM = PM;

  function boot() {
    refreshOverlay();
    buildThemeBtn();
    buildTopBtn();
    renderBadge();
    /* 언어가 바뀌면(html lang) 버튼 이름·배지를 그 언어로 다시 쓴다 */
    if (typeof MutationObserver === 'function') {
      safe(function () {
        new MutationObserver(function () {
          renderBadge(); syncThemeBtn();
          if (topBtn) { topBtn.setAttribute('aria-label', T('top')); topBtn.setAttribute('title', T('top')); }
        }).observe(root, { attributes: true, attributeFilter: ['lang'] });
      });
    }
    safe(function () { D.addEventListener('visibilitychange', function () { if (!D.hidden) { refreshOverlay(); renderBadge(); syncTop(); } }); });
    /* 언어 버튼을 누르면 앱이 문서를 다시 그린다. 조금 뒤에 배지·버튼 이름을 그 언어로 다시 쓴다. */
    safe(function () {
      D.addEventListener('click', function () { setTimeout(function () { refreshOverlay(); syncTop(); }, 240); }, true);
    });
    safe(function () {
      D.addEventListener('click', function (e) {
        var el = e && e.target && e.target.closest ? e.target.closest('[data-lang]') : null;
        if (!el) return;
        setTimeout(function () { renderBadge(); syncThemeBtn(); if (topBtn) { topBtn.setAttribute('aria-label', T('top')); topBtn.setAttribute('title', T('top')); } }, 160);
      }, true);
    });
  }

  /* 배지 값: 앱마다 다른 실제 저장 기록 */
  function BADGE(L) {
            var GAMES = ['omok', 'chess', 'janggi', 'go', 'tetris'];
            var games = 0, wins = 0, streak = 0, i;
            function num2(v) { v = Number(v); return (isFinite(v) && v > 0 && v <= 100000) ? Math.floor(v) : 0; }
            for (i = 0; i < GAMES.length; i++) {
              var rec = null, st = null;
              try { rec = JSON.parse(localStorage.getItem('bg.rec.' + GAMES[i]) || 'null'); } catch (e) { rec = null; }
              if (rec && typeof rec === 'object') {
                var w = num2(rec.w), l = num2(rec.l), d = num2(rec.d);
                wins += w; games += w + l + d;
              }
              try { st = JSON.parse(localStorage.getItem('bg.streak.' + GAMES[i]) || 'null'); } catch (e) { st = null; }
              if (st && st.k === 'w') streak = Math.max(streak, num2(st.n));
            }
            if (!games) {
              if (L === 'en') return '🏆 Your records will show here after your first game';
              if (L === 'ja') return '🏆 初対局をするとここに記録がたまります';
              if (L === 'zh') return '🏆 下完第一局后，这里会显示记录';
              return '🏆 첫 대국을 두면 여기에 기록이 쌓여요';
            }
            if (L === 'en') return '🏆 ' + games + ' games · ' + wins + ' wins' + (streak ? ' · ' + streak + '-win streak' : '');
            if (L === 'ja') return '🏆 累計' + games + '局 · ' + wins + '勝' + (streak ? ' · 現在' + streak + '連勝' : '');
            if (L === 'zh') return '🏆 累计' + games + '局 · ' + wins + '胜' + (streak ? ' · 当前' + streak + '连胜' : '');
            return '🏆 누적 ' + games + '국 · ' + wins + '승' + (streak ? ' · 현재 ' + streak + '연승' : '');
  }

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot);
  else safe(boot);
})();
