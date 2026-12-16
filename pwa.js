/* 공개 웹 PWA 도우미 — 홈 화면 설치 칩 · iOS/인앱 브라우저 안내 · Service Worker 등록
   공개 웹(dist)에만 들어간다. 미니앱 버전에는 넣지 않는다.
   외부 요청 0 · 개인정보 0 · 동작 감지만 하고 아무것도 전송하지 않는다. */
(function () {
  'use strict';
  var CFG = {"id": "board-games", "theme": "#B45309", "chip": {"bg": "#2C221E", "fg": "#F7F2E8", "goBg": "#F59E0B", "goFg": "#2C221E"}, "chipMount": "#screenHome"};
  if (!CFG) return;
  var STR = {
    ko: { install: '📲 앱으로 설치', ios: '공유(□↑) → 홈 화면에 추가로 앱처럼 써요', inapp: '카톡 등 인앱 브라우저예요 · 사파리/크롬으로 열기: 우측 상단 ⋯ 메뉴', close: '닫기', copy: '링크 복사', copied: '복사됨', copyFail: '주소창의 링크를 복사해 사파리/크롬에 붙여넣어 주세요' },
    en: { install: '📲 Install app', ios: 'Share (□↑) → Add to Home Screen to use it like an app', inapp: 'In-app browser · Open in Safari/Chrome: top-right ⋯ menu', close: 'Close', copy: 'Copy link', copied: 'Copied', copyFail: 'Copy the address bar link and paste it in Safari/Chrome' },
    ja: { install: '📲 アプリとしてインストール', ios: '共有(□↑) → ホーム画面に追加でアプリのように使えます', inapp: 'アプリ内ブラウザです · Safari/Chromeで開く：右上の ⋯ メニュー', close: '閉じる', copy: 'リンクをコピー', copied: 'コピーしました', copyFail: 'アドレスバーのリンクをコピーしてSafari/Chromeに貼り付けてください' },
    zh: { install: '📲 安装为应用', ios: '分享(□↑) → 添加到主屏幕，像应用一样使用', inapp: '应用内浏览器 · 在 Safari/Chrome 中打开：右上角 ⋯ 菜单', close: '关闭', copy: '复制链接', copied: '已复制', copyFail: '请复制地址栏链接并粘贴到 Safari/Chrome' }
  };
  function normLang(l) {
    l = String(l || '').toLowerCase().replace(/^"|"$/g, '');
    if (l.indexOf('zh') === 0) return 'zh';
    if (l.indexOf('ja') === 0) return 'ja';
    if (l.indexOf('en') === 0) return 'en';
    return '';
  }
  function pickLang() {
    var l = '';
    try { l = String((document.documentElement && document.documentElement.getAttribute && document.documentElement.getAttribute('lang')) || '').toLowerCase(); } catch (e) {}
    var got = normLang(l);
    if (got) return got;
    /* 앱이 html lang 을 바꾸기 전(logical: 첫 로드)에는 저장된 언어 설정을 참고한다 */
    try {
      var keys = ['bg.lang', 'ybc.lang', 'tf27.lang', 'hp.lang', 'eq.lang'];
      for (var i = 0; i < keys.length; i++) {
        var v = window.localStorage.getItem(keys[i]);
        if (v && v !== 'ko' && v !== '"ko"') { var g2 = normLang(v); if (g2) return g2; }
      }
    } catch (e2) {}
    if (!l) { try { l = String(navigator.language || '').toLowerCase(); } catch (e3) {} }
    return normLang(l) || 'ko';
  }
  var LANG = pickLang();
  function S(k) { return (STR[LANG] && STR[LANG][k]) || STR.ko[k]; }
  function safe(fn) { try { fn(); } catch (e) {} }
  function store(key, val) { try { if (val === undefined) return window.localStorage.getItem(key); window.localStorage.setItem(key, val); } catch (e) {} return null; }

  function registerSW() {
    safe(function () {
      if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
      if (typeof location === 'undefined') return;
      if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  function isStandalone() {
    var r = false;
    safe(function () {
      if (window.navigator && window.navigator.standalone === true) r = true;
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) r = true;
      if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) r = true;
    });
    return r;
  }
  function ua() { try { return String(navigator.userAgent || ''); } catch (e) { return ''; } }

  var deferred = null;
  var chipEl = null;

  function dismissKey() { return 'pwa.chip.dismiss.' + ((CFG && CFG.id) || 'site'); }
  function closeChip() { safe(function () { store(dismissKey(), '1'); if (chipEl && chipEl.parentNode) chipEl.parentNode.removeChild(chipEl); chipEl = null; }); }

  function copyLink(btn) {
    var url = '';
    try { url = String(location.href); } catch (e) { return; }
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = url; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select(); try { ta.setSelectionRange(0, url.length); } catch (e2) {}
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e3) { ok = false; }
    try { btn.textContent = ok ? S('copied') : S('copyFail'); } catch (e4) {}
  }

  function mountChip(kind, onClick) {
    safe(function () {
      if (chipEl || !document.body) return;
      var st = document.getElementById('pwaChipStyle');
      if (!st) {
        st = document.createElement('style');
        st.setAttribute('id', 'pwaChipStyle');
        var cb = (CFG && CFG.chip) || {};
        st.textContent = '#pwaChip{position:relative;display:flex;align-items:center;gap:8px;width:calc(100% - 20px);max-width:520px;margin:8px auto 0;padding:6px 6px 6px 14px;border-radius:14px;background:' + (cb.bg || '#17191f') + ';color:' + (cb.fg || '#fff') + ';border:1px solid ' + (cb.bd || 'rgba(255,255,255,.16)') + ';box-shadow:0 4px 14px rgba(0,0,0,.14);font:600 13.5px/1.35 system-ui,-apple-system,sans-serif;box-sizing:border-box}' +
          '#pwaChip .pwa-tx{flex:1;min-width:0;word-break:keep-all}' +
          '#pwaChip button{min-height:44px;min-width:44px;padding:0 14px;border:0;border-radius:12px;font:700 14px/1.2 inherit;cursor:pointer}' +
          '#pwaChip .pwa-go{background:' + (cb.goBg || '#ffd54a') + ';color:' + (cb.goFg || '#17191f') + ';white-space:nowrap}' +
          '#pwaChip .pwa-x{background:transparent;color:' + (cb.fg || '#fff') + ';padding:0;font-size:18px}';
        (document.head || document.documentElement || document.body).appendChild(st);
      }
      chipEl = document.createElement('div');
      chipEl.setAttribute('id', 'pwaChip');
      chipEl.setAttribute('role', 'region');
      chipEl.setAttribute('aria-label', 'PWA');
      var tx = document.createElement('span');
      tx.setAttribute('class', 'pwa-tx');
      tx.textContent = kind === 'install' ? S('install') : kind === 'ios' ? S('ios') : S('inapp');
      chipEl.appendChild(tx);
      if (kind === 'install' && onClick) {
        var go = document.createElement('button');
        go.setAttribute('type', 'button'); go.setAttribute('class', 'pwa-go'); go.textContent = S('install');
        go.addEventListener('click', function () { onClick(); });
        chipEl.appendChild(go);
      }
      if (kind === 'inapp') {
        var cp = document.createElement('button');
        cp.setAttribute('type', 'button'); cp.setAttribute('class', 'pwa-go'); cp.textContent = S('copy');
        cp.addEventListener('click', function () { copyLink(cp); });
        chipEl.appendChild(cp);
      }
      var x = document.createElement('button');
      x.setAttribute('type', 'button'); x.setAttribute('class', 'pwa-x'); x.setAttribute('aria-label', S('close')); x.textContent = '✕';
      x.addEventListener('click', closeChip);
      chipEl.appendChild(x);
      /* 하단 고정 대신 본문 맨 위 인플로우 배너 — 어떤 하단 버튼·내비도 가리지 않는다.
         고정 레이아웃 사이트는 CFG.chipMount(예: #screenHome) 안에 넣어 흐름을 밀어낸다. */
      var host = document.body;
      if (CFG && CFG.chipMount) { try { var mh = document.querySelector(CFG.chipMount); if (mh) host = mh; } catch (eH) {} }
      if (host.firstChild) host.insertBefore(chipEl, host.firstChild); else host.appendChild(chipEl);
      chipKind = kind;
      refreshChipText();
    });
  }
  var chipKind = '';
  function refreshChipText() {
    safe(function () {
      if (!chipEl) return;
      var nl = pickLang();
      if (nl !== LANG) { LANG = nl; }
      var tx = chipEl.querySelector ? chipEl.querySelector('.pwa-tx') : null;
      if (tx) tx.textContent = chipKind === 'install' ? S('install') : chipKind === 'ios' ? S('ios') : S('inapp');
      var go = chipEl.querySelector ? chipEl.querySelector('.pwa-go') : null;
      if (go) go.textContent = chipKind === 'install' ? S('install') : S('copy');
      var x = chipEl.querySelector ? chipEl.querySelector('.pwa-x') : null;
      if (x) x.setAttribute('aria-label', S('close'));
    });
  }
  function watchLang() {
    safe(function () {
      if (typeof MutationObserver !== 'function' || !document.documentElement) return;
      var mo = new MutationObserver(function () { refreshChipText(); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    });
  }

  function init() {
    safe(registerSW);
    watchLang();
    if (!document || !document.body) return;
    if (isStandalone()) return;
    if (store(dismissKey()) === '1') return;
    var u = ua();
    var inapp = /KAKAOTALK|FBAN|FBAV|Instagram|Line\/|NAVER\(inapp|DaumApps|Snapchat|TikTok|MicroMessenger/i.test(u);
    if (inapp) { mountChip('inapp'); return; }
    var ios = /iPhone|iPad|iPod/i.test(u);
    if (ios) { mountChip('ios'); return; }
    /* Android·PC(크로미움): 설치 이벤트가 오면 설치 버튼 칩을 띄운다 */
    safe(function () {
      window.addEventListener('beforeinstallprompt', function (ev) {
        try { ev.preventDefault(); } catch (e) {}
        deferred = ev;
        if (store(dismissKey()) === '1' || isStandalone()) return;
        mountChip('install', function () {
          safe(function () {
            if (!deferred) return;
            deferred.prompt();
            var p = deferred.userChoice;
            deferred = null;
            if (chipEl && chipEl.parentNode) chipEl.parentNode.removeChild(chipEl);
            chipEl = null;
            if (p && p.then) p.then(function () {}, function () {});
          });
        });
      });
      window.addEventListener('appinstalled', function () { if (chipEl && chipEl.parentNode) chipEl.parentNode.removeChild(chipEl); chipEl = null; });
    });
  }

  if (typeof document !== 'undefined' && document && document.addEventListener) document.addEventListener('DOMContentLoaded', init);
  safe(function () { if (document && (document.readyState === 'interactive' || document.readyState === 'complete')) init(); });
})();
