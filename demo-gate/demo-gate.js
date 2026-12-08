/**
 * 作者：心飞为你飞
 * 主页：https://gitee.com/itxinfei
 * 仓库：https://gitee.com/itxinfei/hub.git
 * 描述：心飞系列演示站公众号口令门禁公共 SDK（自包含、原生 JS、无依赖）。
 *
 * 一期 · 本地固定码模式（零服务器，推荐 P0 灰度）：
 *   <script src="https://itxinfei-hub.pages.dev/demo-gate/demo-gate.js"
 *     data-demo-project="xfwl"
 *     data-demo-title="心飞物流 TMS"
 *     data-demo-code="itxinfei"
 *     data-demo-qrcode="./images/qrcode/mp-account-qrcode.jpg"
 *     data-demo-mp-name="心飞为你飞"></script>
 *   说明：data-demo-code 非空时走前端比对，无需 Worker；固定码 F12 可见，仅挡普通访客。
 *
 * 二期 · B1 服务端验码模式（CF Workers + KV，可限流/审计/吊销/轮换）：
 *   <script src=".../demo-gate.js"
 *     data-demo-api="https://<worker>.workers.dev"
 *     data-demo-project="xfwl"
 *     data-demo-qrcode="./images/qrcode/mp-account-qrcode.jpg"></script>
 *   可选 data-demo-check="1" 每次加载调 /check 强校验会话；data-demo-fail-open="0" 网络故障时不放行。
 *
 * 样式变量作用域在 .dg-mask 内，不污染宿主站点；本门禁仅挡普通访客，不是资源级鉴权，
 * 静态资源直链与强制关注需 CF Access / B2 配对码。
 *
 * 2026-12-08 新增 · 链接带码自动放行：演示链接可带 ?code=<访问码>（短写法 ?k=），
 *   例：https://itxinfei-xfwl.pages.dev/xfwl/demo/admin/?code=itxinfei
 *   访客点开即自动通过门禁、无需复制粘贴；命中后参数从地址栏抹掉并写 12h 会话。
 *   仅本地固定码模式生效，码不匹配按普通访问照常弹门禁；大小写不敏感。
 */
(function () {
  'use strict';

  var current = document.currentScript || document.querySelector('script[data-demo-project]');
  var ds = (current && current.dataset) || {};

  var API = String(ds.demoApi || '').replace(/\/+$/, '');
  var CODE = String(ds.demoCode || '').trim(); // 一期本地固定码（如 itxinfei）；非空时走前端比对
  var PROJECT = String(ds.demoProject || 'xfwl').toLowerCase();
  var TITLE = ds.demoTitle || '心飞系列演示';
  var MP_NAME = ds.demoMpName || '心飞为你飞';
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

  function removeMask() {
    root.classList.remove('dg-locked');
    var m = document.getElementById('dg-mask');
    if (m && m.parentNode) m.parentNode.removeChild(m);
  }

  function injectStyle() {
    var style = document.createElement('style');
    style.textContent = [
      '.dg-mask{--dg-primary:#1f4ed8;--dg-primary-dark:#1a42bd;--dg-danger:#d93026;--dg-text:#14181f;--dg-sub:#646d79;--dg-border:#e6e8eb;--dg-bg:#f4f6fb;',
      'position:fixed;inset:0;z-index:2147483647;overflow-y:auto;overflow-x:hidden;display:flex;justify-content:center;padding:24px 16px;background:rgba(15,23,42,.14);-webkit-backdrop-filter:blur(2px) saturate(104%);backdrop-filter:blur(2px) saturate(104%);box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;}',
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
      '.dg-login{position:fixed;inset:0;z-index:2147483646;display:flex;background:#eef2f8;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;}',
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
    var qrSrc = qrAbsolute();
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
    qrImg.addEventListener('error', function () {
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
