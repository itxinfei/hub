/*!
 * 心飞演示站 · 静态图形验证码（路径 B：纯前端 canvas 弱校验）
 * 适用：无后端的静态演示登录页。账号/密码预填，验证码必须访客手动输入。
 * 能力：4 位随机码（排除易混字符）、点击图片刷新、空值/错误拦截并换图清空、
 *       校验通过才放行表单原有 submit 逻辑（不阻止跳转）。
 * 说明：静态站无法真正防机器人，仅满足「必须手动输入、不可预填/跳过」的演示交互；
 *       连真实后端时应改走服务端 captcha 校验（路径 A）。
 * 接入（模式一 · submit，推荐）：登录页 <form id="login-form" data-demo-captcha> 内引入本脚本，
 *       组件会在密码字段后、提交按钮前自动插入验证码行，无需改原有提交 JS。
 * 接入（模式二 · click，适用于 Vue/原生 @click 按钮、无 form 的页面）：
 *       在登录容器上标记 <div data-demo-captcha-click data-demo-captcha-target=".btn-login">，
 *       组件在目标按钮前插入验证码行，并在 document 捕获阶段拦截该按钮 click；
 *       验证码通过后才放行原有 @click 处理器（不阻止跳转）。
 *       target 缺省取容器内第一个 button[type=button] / .btn-login / .login-btn。
 */
(function () {
  'use strict';

  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var CODE_LEN = 4;
  var currentCode = '';
  var mounted = false;

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function genCode() {
    var s = '';
    for (var i = 0; i < CODE_LEN; i++) {
      s += CODE_CHARS.charAt(randInt(0, CODE_CHARS.length - 1));
    }
    return s;
  }

  function draw(canvas, code) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    // 背景
    var bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#f1f5f9');
    bg.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // 干扰线
    for (var i = 0; i < 4; i++) {
      ctx.strokeStyle = 'rgba(100,116,139,' + (0.25 + Math.random() * 0.25) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(randInt(0, w), randInt(0, h));
      ctx.lineTo(randInt(0, w), randInt(0, h));
      ctx.stroke();
    }
    // 干扰点
    for (var j = 0; j < 26; j++) {
      ctx.fillStyle = 'rgba(71,85,105,' + (0.2 + Math.random() * 0.3) + ')';
      ctx.beginPath();
      ctx.arc(randInt(0, w), randInt(0, h), 1, 0, Math.PI * 2);
      ctx.fill();
    }
    // 字符
    var step = w / (CODE_LEN + 1);
    for (var k = 0; k < CODE_LEN; k++) {
      ctx.save();
      var x = step * (k + 1);
      var y = h / 2 + randInt(-3, 3);
      ctx.translate(x, y);
      ctx.rotate((randInt(-22, 22) * Math.PI) / 180);
      ctx.font = '700 ' + randInt(22, 26) + 'px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ['#1e3a8a', '#0f766e', '#9a3412', '#334155'][randInt(0, 3)];
      ctx.fillText(code.charAt(k), 0, 0);
      ctx.restore();
    }
  }

  function injectStyle() {
    if (document.getElementById('demo-captcha-style')) return;
    var style = document.createElement('style');
    style.id = 'demo-captcha-style';
    style.textContent = [
      '.dc-field{display:grid;gap:6px}',
      '.dc-field label{font-size:12.5px;font-weight:600;color:var(--ink-2,#475569)}',
      '.dc-row{display:flex;gap:10px;align-items:stretch}',
      '.dc-input{flex:1;min-width:0;height:44px;padding:0 13px;border:1px solid color-mix(in srgb,var(--ink,#0f172a) 14%,#fff);',
      '  border-radius:var(--radius-md,8px);background:color-mix(in srgb,var(--ink,#0f172a) 2%,#fff);font:inherit;font-size:14px;color:var(--ink,#0f172a);',
      '  box-shadow:0 1px 2px rgba(15,23,42,.04);transition:border-color .18s,box-shadow .18s}',
      '.dc-input:focus{outline:none;border-color:color-mix(in srgb,var(--brand,#27C475) 58%,#fff);',
      '  box-shadow:0 0 0 3px color-mix(in srgb,var(--brand,#27C475) 15%,transparent)}',
      '.dc-canvas{flex:none;width:118px;height:44px;border:1px solid color-mix(in srgb,var(--ink,#0f172a) 14%,#fff);',
      '  border-radius:var(--radius-md,8px);cursor:pointer;background:#f1f5f9;display:block}',
      '.dc-canvas:hover{border-color:color-mix(in srgb,var(--brand,#27C475) 55%,#fff)}',
      '.dc-msg{min-height:16px;font-size:12px;line-height:1.4;color:#dc2626;margin:0}',
      '.dc-msg.is-ok{color:#16a34a}',
      '.dc-refresh{font-size:12px;color:var(--brand-text,#15803d);cursor:pointer;background:none;border:0;padding:0;text-align:left}',
      '@media (max-width:480px){',
      '  .dc-row{flex-wrap:wrap}',
      '  .dc-input{flex:1 1 100%}',
      '  .dc-canvas{width:100%;height:46px}',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function mount(container, opts) {
    opts = opts || {};
    if (mounted || !container) return;
    mounted = true;
    injectStyle();

    // 找到触发按钮：submit 模式取 button[type=submit]；click 模式按 target 选择器/默认候选
    var triggerBtn = null;
    if (opts.click) {
      if (opts.target) triggerBtn = container.querySelector(opts.target);
      if (!triggerBtn) {
        triggerBtn = container.querySelector('button[type="button"], .btn-login, .login-btn, .rider-btn.primary, button');
      }
    } else {
      triggerBtn = container.querySelector('button[type="submit"]');
    }

    var field = document.createElement('div');
    field.className = 'dc-field';
    field.setAttribute('data-demo-captcha-field', '');
    field.innerHTML =
      '<label for="demo-captcha-input">图形验证码</label>' +
      '<div class="dc-row">' +
      '  <input id="demo-captcha-input" class="dc-input" name="demoCaptcha" type="text" inputmode="text" ' +
      '         autocomplete="off" maxlength="4" placeholder="输入右图字符" aria-label="图形验证码，需手动输入">' +
      '  <canvas class="dc-canvas" width="118" height="44" title="点击刷新验证码" aria-label="验证码图片，点击刷新"></canvas>' +
      '</div>' +
      '<p class="dc-msg" data-demo-captcha-msg role="alert"></p>' +
      '<button type="button" class="dc-refresh" data-demo-captcha-refresh>看不清？换一张</button>';

    if (triggerBtn && triggerBtn.parentNode) {
      triggerBtn.parentNode.insertBefore(field, triggerBtn);
    } else {
      container.appendChild(field);
    }

    var input = field.querySelector('.dc-input');
    var canvas = field.querySelector('.dc-canvas');
    var msg = field.querySelector('.dc-msg');
    var refreshBtn = field.querySelector('[data-demo-captcha-refresh]');

    function refresh(keepMsg) {
      currentCode = genCode();
      draw(canvas, currentCode);
      input.value = ''; // 换图必清空，杜绝拿旧值蒙对
      if (!keepMsg) {
        msg.textContent = '';
        msg.classList.remove('is-ok');
      }
    }

    canvas.addEventListener('click', function () { refresh(false); });
    refreshBtn.addEventListener('click', function () { refresh(false); });
    input.addEventListener('input', function () {
      input.value = input.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, CODE_LEN);
      if (msg.textContent) { msg.textContent = ''; }
    });

    // 暴露给本地自动化测试读取（仅 localhost / 127.0.0.1，线上不暴露）
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      window.__DEMO_CAPTCHA_CODE__ = function () { return currentCode; };
    }

    // 统一校验：返回 true 表示通过（放行原行为），false 表示拦截
    function check() {
      var val = (input.value || '').trim();
      if (!val) {
        msg.textContent = '请输入图形验证码（不区分大小写）';
        input.focus();
        return false;
      }
      if (val.toUpperCase() !== currentCode) {
        refresh(true); // 先换图清空，再保留错误提示（refresh 内部不再清 msg）
        msg.textContent = '验证码错误，已刷新，请重新输入';
        msg.classList.remove('is-ok');
        input.focus();
        return false;
      }
      msg.textContent = '验证码正确';
      msg.classList.add('is-ok');
      return true;
    }

    if (opts.click) {
      // click 模式：document 捕获阶段拦截目标按钮 click，早于 Vue @click 处理器
      document.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn || btn !== triggerBtn) return;
        if (!check()) {
          e.preventDefault();
          e.stopPropagation();
        }
        // 通过则不阻止，放行原有 @click（Vue 处理器在冒泡/目标阶段执行）
      }, true);
    } else {
      // submit 模式：document 捕获阶段拦截 submit，早于表单原有冒泡 handler
      document.addEventListener('submit', function (e) {
        var f = e.target;
        if (!f || f !== container) return;
        if (!check()) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }

    refresh();
  }

  function init() {
    // 模式二优先：显式 click 容器（Vue/原生 @click、无 form）
    var clickBox = document.querySelector('[data-demo-captcha-click]');
    if (clickBox) {
      mount(clickBox, { click: true, target: clickBox.getAttribute('data-demo-captcha-target') || '' });
      return;
    }
    // 模式一：form[data-demo-captcha] 或标准 #login-form
    var form = document.querySelector('form[data-demo-captcha]') || document.getElementById('login-form');
    if (form) { mount(form, { click: false }); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
