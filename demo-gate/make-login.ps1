<#
  make-login.ps1 —— 为「单文件 mock 演示端」生成项目自己的真实登录页，并把门禁改成 login 模式。

  背景：心飞系列演示站定版规则（见 rules/demo-gate.md §13.2）——
    打开演示站第一屏必须是登录页；访问码弹窗浮在登录页之上，背景轻模糊。
    真实产品构建（itxinfei-logistics / itxinfei-takeout / itxinfei-wms / itxinfei-housekeeping 等）用自己的登录路由；
    只有单文件 mock 演示（docs/demo/<端>/index.html 由 docs/assets/demo.js 渲染）没有登录页，
    由本脚本按该端 demo-data 的品牌色 / 名称生成 login.html，并把入口门禁从 scaffold 改成
    data-demo-login="login.html"。

  用法：
    pwsh make-login.ps1 -All                     # 扫描 D:\MyCode 下全部 docs/demo，缺登录页的补齐
    pwsh make-login.ps1 -Root D:\MyCode\xtt -All  # 只处理单个仓库
    pwsh make-login.ps1 -All -DryRun              # 只报告，不写文件
    单个端：pwsh make-login.ps1 -End 'D:\MyCode\itxinfei-news\docs\demo\admin'
#>
[CmdletBinding()]
param(
  [string]$Root = 'D:\MyCode',
  [string]$End = '',
  [string]$Name = '',
  [string]$Brand = '',
  [string]$Glyph = '',
  [string]$Project = '',
  [string]$Sub = '',
  [string]$Module = '',
  [switch]$All,
  [switch]$Force,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

function Get-Lum([string]$hex) {
  $h = $hex.TrimStart('#')
  if ($h.Length -eq 3) { $h = ($h.ToCharArray() | ForEach-Object { "$_$_" }) -join '' }
  $r = [Convert]::ToInt32($h.Substring(0, 2), 16) / 255
  $g = [Convert]::ToInt32($h.Substring(2, 2), 16) / 255
  $b = [Convert]::ToInt32($h.Substring(4, 2), 16) / 255
  $f = { param($c) if ($c -le 0.03928) { $c / 12.92 } else { [Math]::Pow((($c + 0.055) / 1.055), 2.4) } }
  return 0.2126 * (& $f $r) + 0.7152 * (& $f $g) + 0.0722 * (& $f $b)
}

$TPL = @'
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{TITLEHEAD}} · 登录</title>
<meta name="description" content="{{NAME}} 演示环境登录页。">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="{{BRAND}}">
<link rel="stylesheet" href="{{ASSETS}}demo.css">
<style>
:root{--brand:{{BRAND}};--brand-on:{{BRANDON}};--panel-ink:#fff}
html,body{height:100%}
body{background:var(--bg)}
.dlg{min-height:100vh;display:grid;grid-template-columns:minmax(340px,44%) 1fr}
.dlg__brand{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;gap:36px;
  padding:52px 48px;color:var(--panel-ink);
  background:{{PANELBG}}}
.dlg__brand::before,.dlg__brand::after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.13);pointer-events:none}
.dlg__brand::before{width:460px;height:460px;right:-150px;top:-160px}
.dlg__brand::after{width:300px;height:300px;right:-40px;bottom:-140px;background:rgba(255,255,255,.08)}
.dlg__mark{position:relative;display:flex;align-items:center;gap:12px;font-weight:700;font-size:18px;letter-spacing:.01em}
.dlg__glyph{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-size:12px;font-weight:700;letter-spacing:.08em;
  background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.32)}
.dlg__body{position:relative}
.dlg__title{font-size:31px;font-weight:700;line-height:1.26;letter-spacing:-.02em;margin:0}
.dlg__sub{margin:12px 0 0;font-size:14.5px;line-height:1.7;opacity:.86;max-width:24em}
.dlg__list{margin:26px 0 0;display:grid;gap:9px;font-size:13.5px;opacity:.92}
.dlg__list span{display:flex;align-items:center;gap:9px}
.dlg__list span::before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.8;flex:none}
.dlg__foot{position:relative;font-size:12.5px;opacity:.7;letter-spacing:.01em}
.dlg__door{display:flex;align-items:center;justify-content:center;padding:48px 40px;background:var(--surface)}
.dlg__card{width:100%;max-width:384px}
.dlg__card h1{margin:0;font-size:23px;font-weight:700;letter-spacing:-.015em}
.dlg__hint{margin:9px 0 0;font-size:13px;color:var(--ink-3);line-height:1.6}
form{margin-top:26px;display:grid;gap:15px}
.dlg__field{display:grid;gap:6px}
.dlg__field label{font-size:12.5px;font-weight:600;color:var(--ink-2)}
.dlg__field input{height:44px;padding:0 13px;border:1px solid color-mix(in srgb,var(--ink) 14%,#fff);border-radius:var(--radius-md);
  background:color-mix(in srgb,var(--ink) 2%,#fff);font:inherit;font-size:14px;color:var(--ink);
  box-shadow:0 1px 2px rgba(15,23,42,.04);transition:border-color .18s,box-shadow .18s,background .18s}
.dlg__field input:focus{outline:none;border-color:color-mix(in srgb,var(--brand) 58%,#fff);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--brand) 15%,transparent)}
.dlg__btn{height:46px;border:0;border-radius:var(--radius-md);background:var(--brand);color:var(--brand-on);
  font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:transform .16s var(--ease),filter .16s}
.dlg__btn:hover{filter:brightness(.94)}
.dlg__btn:active{transform:scale(.99)}
.dlg__tip{display:flex;gap:8px;padding:10px 12px;border-radius:var(--radius-sm);font-size:12.5px;line-height:1.6;
  color:var(--ink-2);background:var(--brand-tint);border:1px solid color-mix(in srgb,var(--brand) 13%,#fff)}
.dlg__meta{margin-top:18px;display:flex;justify-content:space-between;gap:10px;font-size:12px;color:var(--ink-3)}
.dlg__meta a{color:var(--brand-text);font-weight:600}
@media (max-width:880px){
  .dlg{grid-template-columns:1fr}
  .dlg__brand{padding:26px 22px 30px;gap:20px}
  .dlg__title{font-size:23px}
  .dlg__list{display:none}
  .dlg__sub{font-size:13px}
  .dlg__door{padding:26px 20px 44px}
  .dlg__foot{font-size:11.5px}
}
</style>
<script src="{{GATE}}" data-demo-project="{{PROJECT}}" data-demo-title="{{TITLEHEAD}}" data-demo-code="{{CODE}}" data-demo-qrcode="{{QR}}" data-demo-mp-name="{{MPNAME}}" data-demo-standalone="1"></script>
</head>
<body>
<main class="dlg">
  <section class="dlg__brand">
    <div class="dlg__mark"><span class="dlg__glyph">{{GLYPH}}</span><span>{{NAME}}</span></div>
    <div class="dlg__body">
      <h1 class="dlg__title">{{TITLEHEAD}}</h1>
      <p class="dlg__sub">{{SUB}}</p>
      <div class="dlg__list">{{BULLETS}}</div>
    </div>
    <div class="dlg__foot">心飞软件 · 演示环境 · 数据为模拟数据</div>
  </section>
  <section class="dlg__door">
    <div class="dlg__card">
      <h1>欢迎回来</h1>
      <p class="dlg__hint">登录后进入 {{TITLEHEAD}}。演示账号已预填，直接点击登录即可。</p>
      <form id="login-form" data-demo-captcha novalidate>
        <div class="dlg__field">
          <label for="account">账号</label>
          <input id="account" name="account" type="text" autocomplete="username" value="admin" placeholder="请输入账号">
        </div>
        <div class="dlg__field">
          <label for="password">密码</label>
          <input id="password" name="password" type="password" autocomplete="current-password" value="123456" placeholder="请输入密码">
        </div>
        <button class="dlg__btn" type="submit">登 录</button>
        <div class="dlg__tip"><span>演示环境：账号密码已预填，无需注册；所有数据为模拟数据，请勿录入真实业务信息。</span></div>
      </form>
      <div class="dlg__meta"><span>演示环境 · 心飞软件</span><a href="../">返回演示首页</a></div>
    </div>
  </section>
</main>
<script>
(function(){
  var f=document.getElementById('login-form');
  if(!f)return;
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var a=document.getElementById('account'),p=document.getElementById('password');
    if(!a.value.trim()||!p.value.trim()){(a.value.trim()?p:a).focus();return;}
    location.href='./index.html';
  });
})();
</script>
<script src="{{ASSETS}}demo-captcha.js" defer></script>
</body>
</html>
'@

function New-LoginPage([string]$endDir) {
  $idx = Join-Path $endDir 'index.html'
  if (-not (Test-Path $idx)) { return }
  $c = [IO.File]::ReadAllText($idx)
  $m = [regex]::Match($c, '<script id="demo-data" type="application/json">(.*?)</script>')
  $d = $null
  if ($m.Success) { try { $d = $m.Groups[1].Value | ConvertFrom-Json } catch { } }
  if (-not $d -and $Name) {
    $d = [pscustomobject]@{ name = $Name; glyph = $Glyph; brand = $Brand; subtitle = $Sub; module = $Module; project = $Project }
  }
  if (-not $d) { Write-Output "SKIP(无 demo-data) $endDir"; return }

  $tag = [regex]::Match($c, '<script[^>]*demo-gate[^>]*>').Value
  $already = ($tag -match 'data-demo-standalone' -or $tag -match 'data-demo-login')
  if ($already -and -not $Force) { Write-Output "SKIP(已是真实登录页模式) $endDir"; return }

  $name   = [string]$d.name
  $glyph  = [string]$d.glyph
  $brand  = [string]$d.brand
  $sub    = [string]$d.subtitle
  $module = [string]$d.module
  if (-not $brand) { $brand = '#CC0029' }
  if (-not $glyph) { $glyph = 'XF' }
  # module 若只是店铺/旗舰店名（如「华为官方旗舰店」），不是端类型，不拼进标题，避免「商家中心 · 华为官方旗舰店」
  $moduleIsShop = $module -match '(旗舰店|专卖店|专营店|门店|店铺|官方店)$'
  $titleModule = if ($moduleIsShop) { '' } else { $module }
  # 端名里已经带了端说明（如「心飞餐饮 · 收银台」）就不再重复追加，避免「收银台 · 收银台」
  $titleHead = if ($titleModule -and ($name -notlike "*$titleModule*")) { "$name · $titleModule" } else { $name }
  if (-not $sub) { $sub = if ($titleModule) { "$titleModule · 演示环境" } else { '心飞软件 · 演示环境' } }

  $bullets = @()
  if ($d.menu) { $bullets = @($d.menu | Select-Object -First 3) }
  if ($bullets.Count -eq 0 -and $d.views) { $bullets = @($d.views | ForEach-Object { $_.title } | Select-Object -First 3) }
  if ($bullets.Count -eq 0) { $bullets = @('演示数据 · 完整流程可点', '账号已预填，一键进入', '仅供功能体验，非真实业务') }
  $bulletHtml = ($bullets | ForEach-Object { "<span>$_</span>" }) -join ''

  # 相对路径：docs/demo/assets 是公共资源目录（demo.css / demo.js / gate/）
  $demoRoot = Split-Path $endDir -Parent                      # .../docs/demo/<端> → .../docs/demo
  $assetsDir = Join-Path $demoRoot 'assets'
  $rel = [IO.Path]::GetRelativePath($endDir, $assetsDir)       # ..\assets
  $assets = ($rel -replace '\\', '/').TrimEnd('/') + '/'
  $gate = $assets + 'gate/demo-gate.js'
  $qr = $assets + 'gate/qrcode.jpg'

  $lum = Get-Lum $brand
  $brandOn = if ($lum -gt 0.36) { '#1F2937' } else { '#FFFFFF' }
  # 亮色品牌（金 #FFC200、翠绿 #27C475）左侧面板整体压深，否则白/深字都压不住对比度
  $panelBg = if ($lum -gt 0.36) { 'linear-gradient(158deg,color-mix(in srgb,var(--brand) 38%,#000) 0%,color-mix(in srgb,var(--brand) 62%,#000) 58%,color-mix(in srgb,var(--brand) 84%,#000) 100%)' } else { 'linear-gradient(158deg,color-mix(in srgb,var(--brand) 82%,#000) 0%,var(--brand) 54%,color-mix(in srgb,var(--brand) 76%,#fff) 100%)' }

  $html = $TPL
  $map = @{
    '{{TITLEHEAD}}' = $titleHead
    '{{NAME}}' = $name
    '{{GLYPH}}' = $glyph
    '{{BRAND}}' = $brand
    '{{BRANDON}}' = $brandOn
    '{{PANELBG}}' = $panelBg
    '{{SUB}}' = $sub
    '{{BULLETS}}' = $bulletHtml
    '{{ASSETS}}' = $assets
    '{{GATE}}' = $gate
    '{{QR}}' = $qr
    '{{PROJECT}}' = [string]$d.project
    '{{CODE}}' = 'itxinfei'
    '{{MPNAME}}' = '心飞为你飞'
  }
  foreach ($k in $map.Keys) { $html = $html.Replace($k, $map[$k]) }

  # 入口页：scaffold → login
  $newC = $c
  if ($tag -match 'data-demo-login=') {
    $newC = $c
  } elseif ($tag -match 'data-demo-standalone="1"') {
    # 该端原本错标成「本身就是登录页」但没有登录页：改成先落 login.html，并摘掉 standalone
    $newC = $newC.Replace('data-demo-standalone="1"', 'data-demo-login="login.html"')
  } elseif ($tag -match 'data-demo-scaffold="1"') {
    $newC = $newC.Replace('data-demo-scaffold="1"', 'data-demo-login="login.html"')
  } elseif ($tag -match 'data-demo-scaffold') {
    $newC = $newC.Replace('data-demo-scaffold', 'data-demo-login="login.html" data-demo-x')
  } else {
    $newC = $newC.Replace('data-demo-code=', 'data-demo-login="login.html" data-demo-code=')
  }

  # 兜底：入口页完全没有 gate 标签（纯单文件 mock，如早期电商演示站），
  # 上面的 Replace 全部落空；在 </head> 前插入完整 gate 标签（login 模式）。
  if ($newC -notmatch 'data-demo-login=') {
    $injectTag = '<script src="' + $gate + '" data-demo-project="' + [string]$d.project + '" data-demo-title="' + $titleHead + '" data-demo-code="itxinfei" data-demo-qrcode="' + $qr + '" data-demo-mp-name="心飞为你飞" data-demo-login="login.html"></script>'
    if ($newC -match '</head>') {
      $newC = [regex]::Replace($newC, '</head>', ($injectTag + "`n</head>"), 1)
    } else {
      $newC = $injectTag + "`n" + $newC
    }
  }

  if ($DryRun) { Write-Output "DRY  $endDir  → login.html  [$titleHead / $brand]"; return }

  # 分发内层图形验证码组件到该端公共 assets（真源 hub/demo-gate/demo-captcha.js，与 demo-gate.js 同模式）
  $captchaSrc = Join-Path $PSScriptRoot 'demo-captcha.js'
  if (Test-Path -LiteralPath $captchaSrc) {
    if (-not (Test-Path -LiteralPath $assetsDir)) { New-Item -ItemType Directory -Path $assetsDir -Force | Out-Null }
    $captchaDst = Join-Path $assetsDir 'demo-captcha.js'
    if ($Force -or -not (Test-Path -LiteralPath $captchaDst)) {
      Copy-Item -LiteralPath $captchaSrc -Destination $captchaDst -Force
    }
  } else {
    Write-Output "WARN  未找到验证码真源 $captchaSrc，跳过组件分发"
  }

  # 分发外层门禁 SDK 与公众号二维码到该端公共 assets/gate（login.html 与入口 index.html 都引用）
  $gateDir = Join-Path $assetsDir 'gate'
  if (-not (Test-Path -LiteralPath $gateDir)) { New-Item -ItemType Directory -Path $gateDir -Force | Out-Null }
  $gateSrc = Join-Path $PSScriptRoot 'demo-gate.js'
  if (Test-Path -LiteralPath $gateSrc) {
    $gateDst = Join-Path $gateDir 'demo-gate.js'
    if ($Force -or -not (Test-Path -LiteralPath $gateDst)) { Copy-Item -LiteralPath $gateSrc -Destination $gateDst -Force }
  } else {
    Write-Output "WARN  未找到门禁 SDK 真源 $gateSrc，跳过 gate 分发"
  }
  # 二维码：优先 hub/demo-gate/qrcode.jpg；缺失时从任意已接入仓复制（仅兜底，门禁 JS 内联 QR_DATA 已可零请求显示）
  $qrSrc = Join-Path $PSScriptRoot 'qrcode.jpg'
  if (-not (Test-Path -LiteralPath $qrSrc)) {
    $qrSrc = Get-ChildItem 'D:\MyCode\*\docs\demo\assets\gate\qrcode.jpg' -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
  }
  if ($qrSrc -and (Test-Path -LiteralPath $qrSrc)) {
    $qrDst = Join-Path $gateDir 'qrcode.jpg'
    if ($Force -or -not (Test-Path -LiteralPath $qrDst)) { Copy-Item -LiteralPath $qrSrc -Destination $qrDst -Force }
  }

  [IO.File]::WriteAllText((Join-Path $endDir 'login.html'), $html, (New-Object System.Text.UTF8Encoding($false)))
  [IO.File]::WriteAllText($idx, $newC, (New-Object System.Text.UTF8Encoding($false)))
  Write-Output "OK   $endDir  → login.html  [$titleHead / $brand]"
}

if ($End) { New-LoginPage $End; return }

if (-not $All) { Write-Output '用 -All 扫描，或 -End <端目录> 处理单个端'; return }

$ends = @()
if ($Root -eq 'D:\MyCode') {
  foreach ($repo in (Get-ChildItem $Root -Directory)) {
    $demo = Join-Path $repo.FullName 'docs\demo'
    if (Test-Path $demo) { $ends += (Get-ChildItem $demo -Recurse -Filter 'index.html' | ForEach-Object { $_.Directory.FullName }) }
  }
} else {
  $demo = Join-Path $Root 'docs\demo'
  if (Test-Path $demo) { $ends += (Get-ChildItem $demo -Recurse -Filter 'index.html' | ForEach-Object { $_.Directory.FullName }) }
}

$ends = $ends | Sort-Object -Unique
foreach ($e in $ends) { New-LoginPage $e }