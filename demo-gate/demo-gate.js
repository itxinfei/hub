/**
 * 作者：心飞为你飞
 * 主页：https://gitee.com/itxinfei
 * 仓库：https://gitee.com/itxinfei/hub.git
 * 描述：心飞系列演示站公众号口令门禁公共 SDK（自包含、原生 JS、无依赖）。
 *
 * 一期 · 本地固定码模式（零服务器，推荐 P0 灰度）：
 *   <script src="https://itxinfei-hub.pages.dev/demo-gate/demo-gate.js"
 *     data-demo-project="itxinfei-logistics"
 *     data-demo-title="心飞物流 TMS"
 *     data-demo-code="itxinfei"
 *     data-demo-qrcode="./images/qrcode/mp-account-qrcode.jpg"
 *     data-demo-mp-name="心飞为你飞"></script>
 *   说明：data-demo-code 非空时走前端比对，无需 Worker；固定码 F12 可见，仅挡普通访客。
 *
 * 二期 · B1 服务端验码模式（CF Workers + KV，可限流/审计/吊销/轮换）：
 *   <script src=".../demo-gate.js"
 *     data-demo-api="https://<worker>.workers.dev"
 *     data-demo-project="itxinfei-logistics"
 *     data-demo-qrcode="./images/qrcode/mp-account-qrcode.jpg"></script>
 *   可选 data-demo-check="1" 每次加载调 /check 强校验会话；data-demo-fail-open="0" 网络故障时不放行。
 *
 * 样式变量作用域在 .dg-mask 内，不污染宿主站点；本门禁仅挡普通访客，不是资源级鉴权，
 * 静态资源直链与强制关注需 CF Access / B2 配对码。
 *
 * 2026-12-08 新增 · 链接带码自动放行：演示链接可带 ?code=<访问码>（短写法 ?k=），
 *   例：https://itxinfei-logistics.pages.dev/itxinfei-logistics/demo/admin/?code=itxinfei
 *   访客点开即自动通过门禁、无需复制粘贴；命中后参数从地址栏抹掉并写 12h 会话。
 *   仅本地固定码模式生效，码不匹配按普通访问照常弹门禁；大小写不敏感。
 */
(function () {
  'use strict';

  var current = document.currentScript || document.querySelector('script[data-demo-project]');
  var ds = (current && current.dataset) || {};

  var API = String(ds.demoApi || '').replace(/\/+$/, '');
  var CODE = String(ds.demoCode || '').trim(); // 一期本地固定码（如 itxinfei）；非空时走前端比对
  var PROJECT = String(ds.demoProject || 'itxinfei').toLowerCase();
  var TITLE = ds.demoTitle || '心飞系列演示';
  var MP_NAME = ds.demoMpName || '心飞为你飞';
  // 二维码内联（320×320 GIF，data URI）：门禁只依赖一个 SDK 请求，网络抖动也不会出现空白二维码
  var QR_DATA = 'data:image/gif;base64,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';
  var QR_SRC = ds.demoQrcode || './images/qrcode/mp-account-qrcode.jpg';
  var CHECK = ds.demoCheck === '1';                 // 可选：每次加载调 /check 服务端验会话（可吊销）
  var FAIL_OPEN = ds.demoFailOpen !== '0';          // 强校验时 Worker 网络故障是否放行，默认放行（演示可用性优先）
  // 2026-12-08 二次定版：打开演示站第一个画面必须是登录页，不是后台。
  //   data-demo-login="<登录页路径>" 有真实登录页的项目：非登录页未解锁时先跳登录页
  //   data-demo-standalone="1"        该页就是登录页本身，不跳转，只浮访问码弹窗
  //   data-demo-scaffold="1"          没有真实登录页：由 SDK 渲染演示登录页骨架，宿主内容隐藏
  var LOGIN_PATH = String(ds.demoLogin || '');
  var STANDALONE = ds.demoStandalone === '1';
  var SCAFFOLD = ds.demoScaffold === '1';
  // 2026-12-08 三次定版：三个开关都没写时，默认按 scaffold 处理——宁可多画一个演示登录页骨架，
  // 也不允许「后台先渲染再盖遮罩」；登录页/子页显式声明 standalone 或 login 时不受影响。
  if (!LOGIN_PATH && !STANDALONE) { SCAFFOLD = true; }
  var TTL_MS = Number(ds.demoTtl) || 4 * 60 * 60 * 1000; // B1 模式本地会话兜底有效期 4h（成功时以 Worker expiresAt 为准）
  var LOCAL_TTL_MS = 12 * 60 * 60 * 1000;           // 固定码模式本地会话有效期 12h
  var MODE = CODE ? 'local' : (API ? 'remote' : 'none');
  var STORAGE_KEY = 'xinfei:demo:gate:' + PROJECT;

  var root = document.documentElement;

  function readSession() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.token || !s.exp || s.exp <= Date.now()) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return s;
    } catch (e) {
      return null;
    }
  }

  function writeSession(s) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch (e) { /* 隐私模式等无法写存储时，本次会话仍放行 */ }
  }

  function clearSession() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  }

  // 二维码相对路径按「宿主页面」解析（SDK 跨子域托管在 hub，不能按 SDK 自身 src 解析）
  function qrAbsolute() {
    try {
      var base = document.baseURI || window.location.href;
      return new URL(QR_SRC, base).href;
    } catch (e) { /* 保留相对路径 */ }
    return QR_SRC;
  }

  // 优先用内联数据（零请求、不会因网络抖动空白）；没有内联数据时才用外链文件
  function qrPrimary() {
    return QR_DATA || qrAbsolute();
  }

  function removeMask() {
    root.classList.remove('dg-locked');
    var m = document.getElementById('dg-mask');
    if (m && m.parentNode) m.parentNode.removeChild(m);
  }

  function injectStyle() {
    var style = document.createElement('style');
    style.textContent = [
      '.dg-mask{--dg-primary:#1f4ed8;--dg-primary-dark:#1a42bd;--dg-danger:#d93026;--dg-text:#14181f;--dg-sub:#646d79;--dg-border:#e6e8eb;--dg-bg:#f4f6fb;',
      'position:fixed;inset:0;z-index:2147483647;overflow-y:auto;overflow-x:hidden;display:flex;justify-content:center;padding:24px 16px;background:rgba(15,23,42,.14);-webkit-backdrop-filter:blur(2px) saturate(104%);backdrop-filter:blur(2px) saturate(104%);box-sizing:border-box;font-family:"Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;}',
      '.dg-mask--boot{background:var(--dg-bg);-webkit-backdrop-filter:none;backdrop-filter:none;}',
      'html.dg-locked,html.dg-locked body{overflow:hidden;}',
      '.dg-card{width:100%;max-width:420px;min-width:0;flex:0 1 auto;margin:auto;background:#fff;border:1px solid rgba(255,255,255,.7);border-radius:14px;box-shadow:0 24px 60px rgba(8,14,24,.30),0 2px 6px rgba(8,14,24,.10);padding:28px 28px 24px;box-sizing:border-box;}',
      '.dg-brand{display:flex;align-items:center;gap:10px;margin-bottom:18px;}',
      '.dg-brand__logo{width:34px;height:34px;border-radius:8px;background:var(--dg-primary);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:17px;flex:0 0 auto;}',
      '.dg-brand__name{font-size:14px;font-weight:600;color:var(--dg-text);overflow-wrap:break-word;}',
      '.dg-title{margin:0 0 6px;font-size:20px;font-weight:700;color:var(--dg-text);text-align:center;overflow-wrap:break-word;}',
      '.dg-sub{margin:0 0 18px;font-size:13px;line-height:1.6;color:var(--dg-sub);text-align:center;overflow-wrap:break-word;}',
      '.dg-qr{display:flex;flex-direction:column;align-items:center;gap:8px;margin:0 0 18px;}',
      '.dg-qr__img{width:188px;max-width:100%;height:auto;object-fit:contain;border:1px solid var(--dg-border);border-radius:10px;padding:8px;background:#fff;box-sizing:border-box;}',
      '.dg-qr__name{font-size:13px;color:#3d4650;font-weight:600;}',
      '.dg-qr__fallback{display:none;font-size:12px;color:var(--dg-danger);}',
      '.dg-steps{margin:0 0 18px;padding:14px 16px;background:#f5f7fb;border-radius:10px;list-style:none;}',
      '.dg-steps li{font-size:13px;line-height:1.9;color:#3d4650;}',
      '.dg-steps b{color:var(--dg-primary);font-weight:600;}',
      '.dg-field{margin-bottom:12px;}',
      '.dg-input{width:100%;height:44px;box-sizing:border-box;padding:0 14px;font-size:15px;color:var(--dg-text);border:1px solid #cfd4db;border-radius:8px;outline:none;transition:border-color .15s,box-shadow .15s;}',
      '.dg-input:focus{border-color:var(--dg-primary);box-shadow:0 0 0 3px rgba(31,78,216,.12);}',
      '.dg-input.is-error{border-color:var(--dg-danger);box-shadow:0 0 0 3px rgba(217,48,38,.10);}',
      '.dg-error{display:none;margin:0 0 10px;font-size:12.5px;color:var(--dg-danger);}',
      '.dg-error.is-show{display:block;}',
      '.dg-btn{width:100%;height:46px;border:0;border-radius:8px;background:var(--dg-primary);color:#fff;font-size:15px;font-weight:600;cursor:pointer;transition:background .15s;}',
      '.dg-btn:hover{background:var(--dg-primary-dark);}',
      '.dg-btn:active{background:#173aa6;}',
      '.dg-btn:disabled{opacity:.6;cursor:not-allowed;}',
      '.dg-foot{margin:14px 0 0;font-size:12px;color:#9aa3af;text-align:center;line-height:1.6;}',
      '.dg-loading{padding:40px 0;text-align:center;color:var(--dg-sub);font-size:14px;}',
      '.dg-login{position:fixed;inset:0;z-index:2147483646;display:flex;background:#eef2f8;font-family:"Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;}',
      '.dg-login__brand{flex:0 0 44%;max-width:560px;padding:56px 48px;box-sizing:border-box;background:linear-gradient(150deg,#0f172a,#1e3a8a 62%,#1f4ed8);color:#fff;display:flex;flex-direction:column;justify-content:center;gap:16px;}',
      '.dg-login__logo{width:48px;height:48px;border-radius:12px;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;}',
      '.dg-login__name{margin:0;font-size:26px;font-weight:700;letter-spacing:-.01em;overflow-wrap:break-word;}',
      '.dg-login__desc{margin:0;font-size:14px;line-height:1.85;color:rgba(255,255,255,.74);}',
      '.dg-login__panel{flex:1;display:flex;align-items:center;justify-content:center;padding:40px 24px;}',
      '.dg-login__card{width:100%;max-width:380px;background:#fff;border-radius:14px;border:1px solid #e6e8eb;box-shadow:0 18px 40px rgba(8,14,24,.08);padding:32px 28px;box-sizing:border-box;}',
      '.dg-login__title{margin:0 0 6px;font-size:22px;font-weight:700;color:#14181f;}',
      '.dg-login__hint{margin:0 0 18px;font-size:13px;line-height:1.7;color:#646d79;}',
      '.dg-login__label{display:block;font-size:13px;color:#3d4650;margin:0 0 6px;}',
      '.dg-login__input{width:100%;height:42px;margin:0 0 14px;padding:0 12px;border:1px solid #dfe3e8;border-radius:8px;background:#f8fafc;color:#9aa3af;font-size:14px;box-sizing:border-box;}',
      '.dg-login__btn{width:100%;height:44px;border:0;border-radius:8px;background:#dbe3f7;color:#8c98ad;font-size:15px;font-weight:600;cursor:not-allowed;}',
      '.dg-login__tip{margin:14px 0 0;font-size:12px;line-height:1.75;color:#9aa3af;text-align:center;}',
      'html.dg-scaffolded body>*{visibility:hidden!important;}',
      '@media (max-width:900px){.dg-login__brand{display:none;}.dg-login__panel{padding:24px 16px;}}',
      '.dg-login__head{position:absolute;top:36px;left:40px;display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;color:#14181f;}',
      '.dg-login__head .dg-login__logo{width:32px;height:32px;border-radius:8px;background:#1f4ed8;color:#fff;font-size:16px;}',
      '@media (max-width:900px){.dg-login__head{top:18px;left:18px;}}',
      '.dg-shake{animation:dg-shake .3s ease;}',
      '@keyframes dg-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}',
      '@media (max-width:480px){.dg-mask{padding:12px 12px 0;align-items:flex-end;}.dg-card{margin:0;padding:20px 16px 16px;border-radius:14px;max-height:calc(100vh - 24px);overflow-y:auto;}.dg-brand{margin-bottom:12px;}.dg-title{font-size:18px;}.dg-sub{margin-bottom:12px;font-size:12.5px;}.dg-qr{gap:6px;margin-bottom:12px;}.dg-qr__img{width:140px;height:140px;padding:6px;}.dg-qr__name{font-size:12.5px;}.dg-steps{padding:10px 12px;margin-bottom:12px;}.dg-steps li{font-size:12.5px;line-height:1.75;}.dg-field{margin-bottom:10px;}.dg-input{height:42px;}.dg-btn{height:44px;}.dg-foot{font-size:11.5px;margin-top:10px;}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function buildMask(innerHtml, noBoot, extraClass) {
    root.classList.add('dg-locked');
    var mask = document.createElement('div');
    mask.className = 'dg-mask' + (noBoot ? '' : ' dg-mask--boot') + (extraClass ? ' ' + extraClass : '');
    mask.id = 'dg-mask';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-label', '演示访问验证');
    mask.innerHTML = '<div class="dg-card">' + innerHtml + '</div>';
    root.appendChild(mask);
    if (!noBoot) revealBackdrop(mask);
    trapFocus(mask);
    return mask;
  }

  // 没有真实登录页的项目：由门禁先渲染「演示登录页」骨架，
  // 宿主内容整块隐藏（html.dg-locked body>*），保证第一个画面是登录页而不是后台
  function renderScaffold() {
    if (document.getElementById('dg-login')) return;
    root.classList.add('dg-scaffolded');
    var layer = document.createElement('div');
    layer.className = 'dg-login';
    layer.id = 'dg-login';
    layer.innerHTML =
      '<div class="dg-login__brand">' +
        '<div class="dg-login__logo">心</div>' +
        '<h2 class="dg-login__name">' + TITLE + '</h2>' +
        '<p class="dg-login__desc">心飞系列产品在线演示<br/>演示数据全部为模拟数据，与真实经营无关</p>' +
      '</div>' +
      '<div class="dg-login__panel">' +
        '<div class="dg-login__head"><span class="dg-login__logo">心</span><span>' + TITLE + '</span></div>' +
        '<div class="dg-login__card">' +
          '<h1 class="dg-login__title">登录</h1>' +
          '<p class="dg-login__hint">演示环境需公众号访问码，请按右侧弹窗提示获取后进入。</p>' +
          '<label class="dg-login__label" for="dg-fake-account">账号</label>' +
          '<input class="dg-login__input" id="dg-fake-account" type="text" placeholder="演示账号" disabled />' +
          '<label class="dg-login__label" for="dg-fake-pwd">密码</label>' +
          '<input class="dg-login__input" id="dg-fake-pwd" type="password" placeholder="演示密码" disabled />' +
          '<button class="dg-login__btn" type="button" disabled>登 录</button>' +
          '<p class="dg-login__tip">关注公众号「' + MP_NAME + '」获取访问码<br/>账号密码仅作界面示意，不可用于登录</p>' +
        '</div>' +
      '</div>';
    root.appendChild(layer);
  }

  // 宿主 SPA 尚未挂载时先铺不透明底（避免白闪、避免透出浏览器默认底色），
  // 检测到宿主页面渲染后再切到「透明 + 轻微模糊」态，让访客看清这是哪个系统的登录页
  function revealBackdrop(mask) {
    var start = Date.now();
    var timer = setInterval(function () {
      var host = document.querySelector('.login-page, #app, #root, main');
      var ready = (host && host.childElementCount > 0) || document.body.childElementCount > 2 || (Date.now() - start > 1500);
      if (ready) {
        clearInterval(timer);
        mask.classList.remove('dg-mask--boot');
      }
    }, 60);
  }

  // Tab 焦点锁：门禁打开期间不把焦点丢到背后的宿主页面
  function trapFocus(mask) {
    mask.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var nodes = mask.querySelectorAll('input,button,a[href],[tabindex]:not([tabindex="-1"])');
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function renderConfigError() {
    injectStyle();
    buildMask(
      '<div class="dg-brand"><span class="dg-brand__logo">心</span><span class="dg-brand__name">' + TITLE + ' · 演示访问</span></div>' +
      '<h1 class="dg-title">门禁未正确配置</h1>' +
      '<p class="dg-sub">缺少 data-demo-api（门禁 Worker）或 data-demo-code（本地固定码），请联系管理员检查演示站引入的 demo-gate.js 配置。</p>'
    );
  }

  function renderChecking() {
    injectStyle();
    buildMask('<div class="dg-loading">正在校验访问状态…</div>');
  }

  function renderForm(noBoot) {
    injectStyle();
    var qrSrc = qrPrimary();
    var mask = buildMask(
      '<div class="dg-brand"><span class="dg-brand__logo">心</span><span class="dg-brand__name">' + TITLE + ' · 演示访问</span></div>' +
      '<h1 class="dg-title">演示环境访问验证</h1>' +
      '<p class="dg-sub">为防止演示地址被随意传播，请扫码关注公众号获取访问口令</p>' +
      '<div class="dg-qr">' +
        '<img class="dg-qr__img" src="' + qrSrc + '" alt="公众号「' + MP_NAME + '」二维码" />' +
        '<span class="dg-qr__name">微信扫码关注「' + MP_NAME + '」</span>' +
        '<span class="dg-qr__fallback">二维码加载失败，请联系管理员</span>' +
      '</div>' +
      '<ol class="dg-steps">' +
        '<li>1. 微信扫码关注公众号 <b>' + MP_NAME + '</b></li>' +
        '<li>2. 在公众号发送项目名 <b>' + PROJECT + '</b>（或对应中文项目名）</li>' +
        '<li>3. 复制公众号回复的口令，填入下方</li>' +
      '</ol>' +
      '<div class="dg-field"><input class="dg-input" id="dg-code" type="text" maxlength="40" autocomplete="off" placeholder="请输入演示口令" aria-label="演示口令" /></div>' +
      '<p class="dg-error" id="dg-error"></p>' +
      '<button class="dg-btn" id="dg-submit" type="button">进入演示</button>' +
      '<p class="dg-foot">口令由公众号自动回复，仅用于演示访问控制<br/>演示数据为模拟数据，请勿录入真实业务信息</p>'
    );

    var qrImg = mask.querySelector('.dg-qr__img');
    var qrFallback = mask.querySelector('.dg-qr__fallback');
    var qrRetried = false;
    qrImg.addEventListener('error', function () {
      // 第一次失败：内联数据不行就退回外链文件；再失败才提示
      if (!qrRetried && QR_SRC) {
        qrRetried = true;
        qrImg.src = qrAbsolute();
        return;
      }
      qrImg.style.display = 'none';
      qrFallback.style.display = 'block';
    });

    var input = mask.querySelector('#dg-code');
    var err = mask.querySelector('#dg-error');
    var btn = mask.querySelector('#dg-submit');
    var card = mask.querySelector('.dg-card');
    var countdownTimer = null;

    function showError(msg) {
      err.textContent = msg || '口令不正确，请确认公众号回复后重试';
      err.classList.add('is-show');
      input.classList.add('is-error');
      card.classList.remove('dg-shake');
      void card.offsetWidth;
      card.classList.add('dg-shake');
      input.focus();
      input.select();
    }

    function stopCountdown() {
      if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
      btn.disabled = false;
      btn.textContent = '进入演示';
    }

    function startCountdown(wait, msg) {
      showError(msg);
      btn.disabled = true;
      var n = Math.max(1, wait);
      btn.textContent = '请 ' + n + ' 秒后重试';
      countdownTimer = setInterval(function () {
        n -= 1;
        if (n <= 0) { stopCountdown(); }
        else { btn.textContent = '请 ' + n + ' 秒后重试'; }
      }, 1000);
    }

    // 一期固定码：本地比对，瞬时完成（码本身在前端，仅作演示门槛）
    function submitLocal(val) {
      btn.disabled = true;
      btn.textContent = '验证中…';
      setTimeout(function () {
        if (val.toLowerCase() === CODE.toLowerCase()) {
          var now = Date.now();
          writeSession({
            token: 'local-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 10),
            project: PROJECT,
            loginAt: now,
            exp: now + LOCAL_TTL_MS
          });
          root.classList.remove('dg-locked');
          location.reload();
        } else {
          btn.disabled = false;
          btn.textContent = '进入演示';
          showError('口令不正确，请确认公众号回复后重试');
        }
      }, 120);
    }

    // 二期 B1：POST /api/demo/verify，服务端校验并签发短期 token
    function submitRemote(val) {
      btn.disabled = true;
      btn.textContent = '验证中…';
      fetch(API + '/api/demo/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: PROJECT, code: val }),
        credentials: 'omit'
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.ok && data.token) {
            var now = Date.now();
            writeSession({
              token: data.token,
              project: PROJECT,
              loginAt: now,
              exp: data.expiresAt || (now + TTL_MS)
            });
            root.classList.remove('dg-locked');
            location.reload();
            return;
          }
          if (res.status === 429) {
            startCountdown(Number(data.retryAfter) || 60, data.message || '尝试过于频繁，请稍后再试');
            return;
          }
          btn.disabled = false;
          btn.textContent = '进入演示';
          showError(data.message || '口令不正确，请确认公众号回复后重试');
        });
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = '进入演示';
        showError('验证服务暂不可用，请稍后重试');
      });
    }

    function submit() {
      var val = input.value.trim();
      if (!val) { showError('请输入口令'); return; }
      if (countdownTimer) return;
      if (MODE === 'local') { submitLocal(val); return; }
      submitRemote(val);
    }

    btn.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
    input.addEventListener('input', function () {
      err.classList.remove('is-show');
      input.classList.remove('is-error');
    });

    setTimeout(function () { input.focus(); }, 60);
  }

  function checkSession(session) {
    if (!session || !session.token) return Promise.resolve(false);
    return fetch(API + '/api/demo/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: PROJECT, token: session.token }),
      credentials: 'omit'
    }).then(function (res) { return res.ok; })
      .catch(function () { return FAIL_OPEN; });
  }

  function logout() {
    var s = readSession();
    if (MODE === 'remote' && s && s.token) {
      try {
        fetch(API + '/api/demo/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ project: PROJECT, token: s.token }),
          credentials: 'omit'
        });
      } catch (e) { /* 忽略网络错误，本地仍清除 */ }
    }
    clearSession();
    location.reload();
  }

  // 调试/退出：控制台执行 DemoGate.logout() 可清除会话并刷新
  window.DemoGate = {
    project: PROJECT,
    mode: MODE,
    logout: logout,
    check: function () {
      if (MODE === 'local') return Promise.resolve(!!readSession());
      return checkSession(readSession());
    }
  };

  // ===== URL 带码自动放行（2026-12-08）=====
  // 公众号回复里的演示链接带 ?code=itxinfei（短写法 ?k=itxinfei），访客点开即自动通过门禁，
  // 不用再复制粘贴口令。命中后写 12h 会话、把参数从地址栏抹掉，然后直接放行（不 reload）：
  // 脚本本就在 <head> 同步执行，不注入遮罩宿主即照常渲染；隐私模式写不了 localStorage 时本次也能进。
  // 仅本地固定码模式（CODE 非空）支持；码不匹配按普通访问处理，照常弹门禁。
  function urlCode() {
    try {
      var q = new URLSearchParams(location.search);
      var v = q.get('code') || q.get('k') || '';
      if (!v && location.hash) {
        var i = location.hash.indexOf('?');
        if (i > -1) {
          var hq = new URLSearchParams(location.hash.slice(i + 1));
          v = hq.get('code') || hq.get('k') || '';
        }
      }
      return v;
    } catch (e) { return ''; }
  }

  function stripUrlCode() {
    try {
      if (!window.history || !history.replaceState) return;
      var u = new URL(location.href);
      u.searchParams.delete('code');
      u.searchParams.delete('k');
      var i = u.hash.indexOf('?');
      if (i > -1) {
        var hq = new URLSearchParams(u.hash.slice(i + 1));
        hq.delete('code');
        hq.delete('k');
        var rest = hq.toString();
        u.hash = u.hash.slice(0, i) + (rest ? '?' + rest : '');
      }
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (e) { /* 不支持时保留原地址，不影响放行 */ }
  }

  function unlockFromUrl() {
    var v = urlCode();
    if (!v) return false;
    stripUrlCode();
    if (!CODE || v.toLowerCase() !== CODE.toLowerCase()) return false;
    var now = Date.now();
    writeSession({
      token: 'url-' + now.toString(36) + '-' + Math.random().toString(36).slice(2, 10),
      project: PROJECT,
      loginAt: now,
      exp: now + LOCAL_TTL_MS
    });
    return true;
  }

  // ===== 启动判定 =====
  if (MODE === 'none') {
    renderConfigError();
    return;
  }

  // 链接自带正确访问码：自动通关，不注入任何 UI，宿主照常渲染（首屏仍是该系统的登录页）
  var fromUrl = unlockFromUrl();
  if (fromUrl) return;

  var session = readSession();
  var unlocked = !!(session && session.exp > Date.now());

  // S0：未通关时，有真实登录页的项目任何页面先回登录页（子页不能绕过）
  if (!unlocked && LOGIN_PATH && !STANDALONE) {
    try {
      var targetPath = new URL(LOGIN_PATH, location.href).pathname;
      if (targetPath !== location.pathname) { location.replace(LOGIN_PATH); return; }
    } catch (e) { /* 路径异常时不跳，退化为弹窗拦截 */ }
  }

  // S0：没有真实登录页的项目，先渲染演示登录页骨架，宿主内容整体隐藏
  if (!unlocked && SCAFFOLD) {
    renderScaffold();
  }

  if (unlocked) {
    if (MODE === 'local' || !CHECK) {
      // 固定码模式或弱形态：本地会话有效即放行（无网络往返、无闪烁）
      return;
    }
    // 强形态：先显示校验中，服务端确认会话有效后移除遮罩
    renderChecking();
    checkSession(session).then(function (ok) {
      if (ok) {
        removeMask();
      } else {
        clearSession();
        renderForm(SCAFFOLD);
      }
    });
    return;
  }

  renderForm(SCAFFOLD);
})();
