<#
.SYNOPSIS
  心飞 hub 导航站只读可达性巡检脚本。

.DESCRIPTION
  从 sites.html 解析所有卡片按钮里的 Cloudflare / GitHub Pages 地址，并发发起只读 HTTP 请求
  （curl.exe，跟随重定向、失败重试 1 次），汇总状态码、耗时、字节数，只输出异常清单，
  不修改任何文件、不调用任何写接口、不触碰远程配置。

  脚本仅依赖 Windows 自带 curl.exe 与 PowerShell 7（ForEach-Object -Parallel）。

.PARAMETER SitesHtml
  sites.html 路径，默认为脚本上级目录的 sites.html。

.PARAMETER TimeoutSec
  单个请求超时秒数，默认 20。

.PARAMETER ThrottleLimit
  并发数，默认 10。

.PARAMETER IncludeExternal
  同时探测 github.com / gitee.com 等非 Pages 外链（默认只探测 pages.dev 与 github.io）。

.PARAMETER CsvPath
  可选：把完整结果导出为 CSV 的路径。

.EXAMPLE
  pwsh -File .\scripts\check-sites.ps1
  pwsh -File .\scripts\check-sites.ps1 -TimeoutSec 30 -ThrottleLimit 12 -CsvPath .\check-result.csv
#>
[CmdletBinding()]
param(
    [string]$SitesHtml,
    [int]$TimeoutSec = 20,
    [int]$ThrottleLimit = 10,
    [switch]$IncludeExternal,
    [string]$CsvPath
)

$ErrorActionPreference = 'Stop'
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $SitesHtml) { $SitesHtml = Join-Path (Split-Path -Parent $scriptRoot) 'sites.html' }
if (-not (Test-Path -LiteralPath $SitesHtml)) { throw "找不到 sites.html：$SitesHtml" }

$html = [System.IO.File]::ReadAllText($SitesHtml, [System.Text.Encoding]::UTF8)

# 按官网 / 演示两个 section 切分，解析每张卡片的名称与按钮链接
function Get-CardLinks {
    param([string]$SectionHtml, [string]$Zone)
    $cards = [regex]::Matches($SectionHtml, '(?s)<article class="card"[^>]*>(.*?)</article>')
    foreach ($c in $cards) {
        $body = $c.Groups[1].Value
        $name = ([regex]::Match($body, '(?s)<h3[^>]*>(.*?)</h3>')).Groups[1].Value -replace '<[^>]+>', ''
        $name = ($name -replace '\s+', ' ').Trim()
        $links = [regex]::Matches($body, '<a class="btn[^"]*" href="(https?://[^"]+)"') |
            ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
        foreach ($u in $links) {
            [pscustomobject]@{ Zone = $Zone; Name = $name; Url = $u }
        }
    }
}

$siteSeg = [regex]::Match($html, '(?s)<section[^>]*id="sites"[^>]*>(.*?)</section>').Groups[1].Value
$demoSeg = [regex]::Match($html, '(?s)<section[^>]*id="demos"[^>]*>(.*?)</section>').Groups[1].Value
$targets = @(Get-CardLinks $siteSeg '官网') + @(Get-CardLinks $demoSeg '演示')

if (-not $IncludeExternal) {
    $targets = $targets | Where-Object { $_.Url -match 'pages\.dev' -or $_.Url -match 'github\.io' }
}
$targets = $targets | Sort-Object Url -Unique
Write-Host ("共解析 {0} 个待探测入口（{1}），并发 {2}，超时 {3}s ..." -f $targets.Count, $(if ($IncludeExternal) { '含外链' } else { '仅 Pages' }), $ThrottleLimit, $TimeoutSec) -ForegroundColor Cyan

$sw = [Diagnostics.Stopwatch]::StartNew()
$results = $targets | ForEach-Object -Parallel {
    $t = $_
    $plat = if ($t.Url -match 'pages\.dev') { 'CF' } elseif ($t.Url -match 'github\.io') { 'GH' } else { 'EXT' }
    $out = & curl.exe -sS -m $using:TimeoutSec -L --retry 1 --retry-delay 1 -o NUL `
        -w "%{http_code}|%{time_total}|%{size_download}|%{remote_ip}" $t.Url 2>$null
    $code = '000'; $time = ''; $size = ''; $ip = ''; $err = ''
    if ($LASTEXITCODE -eq 0 -and $out) {
        $p = $out -split '\|'
        $code = $p[0]; $time = $p[1]; $size = $p[2]; $ip = $p[3]
    } else {
        $err = "curl_exit=$LASTEXITCODE"
    }
    [pscustomobject]@{
        Zone = $t.Zone; Name = $t.Name; Platform = $plat; Code = $code
        TimeSec = $time; SizeBytes = $size; Ip = $ip; Error = $err; Url = $t.Url
    }
} -ThrottleLimit $ThrottleLimit
$sw.Stop()

if ($CsvPath) {
    $results | Export-Csv -LiteralPath $CsvPath -NoTypeInformation -Encoding UTF8
    Write-Host "完整结果已导出：$CsvPath" -ForegroundColor DarkGray
}

Write-Host ("`n探测完成，用时 {0:N1}s，共 {1} 条" -f $sw.Elapsed.TotalSeconds, $results.Count) -ForegroundColor Green
Write-Host "--- 状态码分布 ---"
$results | Group-Object Code | Sort-Object Name | ForEach-Object { "  HTTP $($_.Name): $($_.Count)" }
Write-Host "--- 分区/平台分布 ---"
$results | Group-Object Zone, Platform | Sort-Object Name | ForEach-Object { "  $($_.Name): $($_.Count)" }

$bad = $results | Where-Object { $_.Code -ne '200' } | Sort-Object Platform, Code
if ($bad) {
    Write-Host "`n--- 异常清单（非 200，建议串行复测排除并发抖动） ---" -ForegroundColor Yellow
    $bad | Format-Table Zone, Platform, Code, TimeSec, Name, Error, Url -AutoSize | Out-String -Width 220 | Write-Host
    exit 1
} else {
    Write-Host "`n全部入口 HTTP 200。" -ForegroundColor Green
    exit 0
}
