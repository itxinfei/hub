<#
  apply-captcha.ps1 —— 给静态演示登录页批量接入内层 canvas 图形验证码（路径 B）。

  真源：hub/demo-gate/demo-captcha.js（与 demo-gate.js 同模式，各仓 docs/demo/assets/ 放副本）。
  安全策略：
    1. 只处理白名单仓库（-Repos），绝不扫描 itxinfei-coldchain / itxinfei-logistics / itxinfei-callcenter 等并行或 SPA 仓；
    2. 只处理「标准同构模板页」：含 id="login-form"、type="submit"、标准 demo.css；
       深层定制 / 已有验证码 / 非标准跳转的页面自动 MANUAL 跳过，绝不覆盖；
    3. 幂等：已含 demo-captcha.js 或 data-demo-captcha 的页面跳过，可重复运行；
    4. 自动把真源组件复制到该仓 docs/demo/assets/demo-captcha.js。

  用法：
    pwsh apply-captcha.ps1 -DryRun
    pwsh apply-captcha.ps1
    pwsh apply-captcha.ps1 -Repos itxinfei-finance,itxinfei-news -DryRun
#>
[CmdletBinding()]
param(
  [string]$Root = 'D:\MyCode',
  [string[]]$Repos = @('itxinfei-onsite','itxinfei-wms','itxinfei-takeout','itxinfei-catering','itxinfei-housekeeping','itxinfei-finance','itxinfei-health','itxinfei-eldercare','itxinfei-social','itxinfei-im','itxinfei-markdown','itxinfei-lottery','itxinfei-cloud','itxinfei-news'),
  [switch]$DryRun,
  [switch]$Force
)
$ErrorActionPreference = 'Stop'

$src = Join-Path $PSScriptRoot 'demo-captcha.js'
if (-not (Test-Path -LiteralPath $src)) { throw "缺少验证码真源: $src" }

$results = @()
foreach ($repo in $Repos) {
  $demo = Join-Path $Root "$repo\docs\demo"
  if (-not (Test-Path -LiteralPath $demo)) { continue }
  $assetsDir = Join-Path $demo 'assets'
  $pages = Get-ChildItem $demo -Recurse -Filter login.html -File -EA SilentlyContinue |
    Where-Object { $_.FullName -notmatch 'node_modules' }

  foreach ($p in $pages) {
    $c = [IO.File]::ReadAllText($p.FullName)
    $rel = $p.FullName.Replace("$demo\", '')
    $status = ''; $note = ''

    if ($c -match 'demo-captcha\.js') {
      $status = 'SKIP-ALREADY'; $note = '已接入组件'
    }
    elseif ($c -notmatch '<form\b[^>]*\bid=["'']login-form["'']' -or
            $c -notmatch 'type=["'']submit["'']' -or
            $c -notmatch 'demo\.css') {
      $status = 'MANUAL'; $note = '非标准同构(深层/定制/已有验证码)，需手工接入，未改动'
    }
    else {
      $loginDir = $p.DirectoryName
      $prefix = (([IO.Path]::GetRelativePath($loginDir, $assetsDir)) -replace '\\', '/').TrimEnd('/') + '/'
      $new = $c

      if ($new -notmatch 'data-demo-captcha') {
        $new = [regex]::Replace($new, '(<form\b[^>]*\bid=["'']login-form["''][^>]*?)>', '$1 data-demo-captcha>', 1)
      }
      if ($new -notmatch 'demo-captcha\.js') {
        $tag = '<script src="' + $prefix + 'demo-captcha.js" defer></script>'
        if ($new -match '</body>') {
          $new = $new -replace '</body>', ($tag + "`r`n</body>")
        } else {
          $new = $new.TrimEnd() + "`r`n" + $tag + "`r`n"
        }
      }

      $dst = Join-Path $assetsDir 'demo-captcha.js'
      if ($DryRun) {
        $status = 'DRY-APPLY'; $note = "prefix=$prefix; 组件目标=$dst"
      } else {
        if (-not (Test-Path -LiteralPath $assetsDir)) { New-Item -ItemType Directory -Path $assetsDir -Force | Out-Null }
        if ($Force -or -not (Test-Path -LiteralPath $dst)) { Copy-Item -LiteralPath $src -Destination $dst -Force }
        [IO.File]::WriteAllText($p.FullName, $new, (New-Object System.Text.UTF8Encoding($false)))
        $status = 'APPLIED'; $note = "prefix=$prefix"
      }
    }

    $results += [pscustomobject]@{ Repo = $repo; Page = $rel; Status = $status; Note = $note }
    "{0,-16} {1,-46} {2}" -f $repo, $rel, $status
  }
}

"`n=== 汇总 ==="
$results | Group-Object Status | Sort-Object Name | ForEach-Object { "{0}: {1}" -f $_.Name, $_.Count }
if ($DryRun) { "（DryRun 未写盘；去掉 -DryRun 实际执行）" }
