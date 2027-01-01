# Builds ..\roblox-2012-theme from src: inlines every img(name) as a data URI.
$ErrorActionPreference = 'Stop'
$src = $PSScriptRoot
$out = Join-Path (Split-Path $src) 'roblox-2012-theme'
New-Item -ItemType Directory -Force $out | Out-Null
# The pictures are kept in sprites.zip; the first build unpacks them to src\img.
if (-not (Test-Path "$src\img")) { Expand-Archive "$src\sprites.zip" $src }
$utf8 = New-Object Text.UTF8Encoding $false
$mime = @{ '.png' = 'image/png'; '.gif' = 'image/gif'; '.ico' = 'image/x-icon'; '.svg' = 'image/svg+xml' }
function Get-DataUri($name) {
  $p = Join-Path $src "img\$name"
  'data:' + $mime[[IO.Path]::GetExtension($p).ToLower()] + ';base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($p))
}
$css = [IO.File]::ReadAllText("$src\theme.css")
# Each sprite becomes one custom property, so a sprite used ten times is stored once.
$names = [regex]::Matches($css, 'img\(([\w.-]+\.\w+)\)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
$vars = ($names | ForEach-Object { '  --i-' + ($_ -replace '\W', '-') + ': url("' + (Get-DataUri $_) + '");' }) -join "`n"
# Artwork with a dark drawing in img\dark, and every color, gets a second value for the dark version.
$dark = @($names | Where-Object { Test-Path "$src\img\dark\$_" } | ForEach-Object { '  --i-' + ($_ -replace '\W', '-') + ': url("' + (Get-DataUri "dark\$_") + '");' })
function Get-Dark($kind, $hex) {
  if ($hex.Length -eq 3) { $hex = -join ($hex.ToCharArray() | ForEach-Object { "$_$_" }) }
  $rgb = 0, 2, 4 | ForEach-Object { [Convert]::ToInt32($hex.Substring($_, 2), 16) / 255 }
  $hi = ($rgb | Measure-Object -Maximum).Maximum; $lo = ($rgb | Measure-Object -Minimum).Minimum
  $l = ($hi + $lo) / 2; $gray = ($hi - $lo) -lt 0.12
  if ($kind -eq 'bg') { if ($l -lt 0.5 -or (-not $gray -and $l -lt 0.75)) { return $null }; $to = 0.12 + (1 - $l) * 0.6 }
  elseif ($kind -eq 'line') { if (-not $gray) { return $null }; $to = [Math]::Min(0.5, 0.2 + (1 - $l) * 0.5) }
  else { if ($l -gt 0.55) { return $null }; $to = if ($gray) { 0.92 - $l * 0.6 } else { 0.66 } }
  # keep the hue, change only how light it is
  $h = 0; $d = $hi - $lo
  if (-not $gray) {
    if ($hi -eq $rgb[0]) { $h = (($rgb[1] - $rgb[2]) / $d + 6) % 6 } elseif ($hi -eq $rgb[1]) { $h = ($rgb[2] - $rgb[0]) / $d + 2 } else { $h = ($rgb[0] - $rgb[1]) / $d + 4 }
  }
  $s = if ($gray) { 0 } elseif ($kind -eq 'bg') { 25 } else { 75 }
  'hsl({0:0} {1}% {2:0.#}%)' -f ($h * 60), $s, ($to * 100)
}
$pairs = @{}
$css = [regex]::Replace($css, '(?<![\w-])((?:background|border|outline|color|--rbx12-link|fill)[\w-]*)(\s*:\s*)([^;{}]+)(?=[;}])', { param($m)
  $kind = switch -Regex ($m.Groups[1].Value) { '^background' { 'bg' } '^(border|outline)' { 'line' } default { 'text' } }
  $value = [regex]::Replace($m.Groups[3].Value, '#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b', { param($n)
    $hex = $n.Groups[1].Value.ToLower(); $d = Get-Dark $kind $hex
    if (-not $d) { return $n.Value }
    $pairs["--$kind-$hex"] = @("#$hex", $d); "var(--$kind-$hex)" })
  $m.Groups[1].Value + $m.Groups[2].Value + $value })
$vars += "`n" + (($pairs.Keys | Sort-Object | ForEach-Object { "  ${_}: $($pairs[$_][0]);" }) -join "`n")
$dark += $pairs.Keys | Sort-Object | ForEach-Object { "  ${_}: $($pairs[$_][1]);" }
$vars += "`n&.rbx12-dark {`n" + ($dark -join "`n") + "`n}"
$css = [regex]::Replace($css, 'img\(([\w.-]+\.\w+)\)', { param($m) 'var(--i-' + ($m.Groups[1].Value -replace '\W', '-') + ')' })
# loader.js swaps this scope when it applies a newer theme.css to a browser that started with an older one.
$css = "html.rbx12 {`n$vars`n}`n$css".Replace("html.rbx12 {", "html.rbx12:not(.rbx12-live) {")
[IO.File]::WriteAllText("$out\theme.css", $css, $utf8)
$js = [IO.File]::ReadAllText("$src\content.js").Replace('%FAVICON%', (Get-DataUri 'favicon.ico')) + "`n" + [IO.File]::ReadAllText("$src\avatar.js") + "`n" + [IO.File]::ReadAllText("$src\forum.js")
[IO.File]::WriteAllText("$out\content.js", $js, $utf8)
Copy-Item "$src\loader.js", "$src\popup.html", "$src\popup.js", "$src\icon128.png" $out
# Written last, so a browser never sees a new version with old files.
$n = Get-Date
$ver = '1.{0}.{1}' -f ($n.Month * 100 + $n.Day), ($n.Hour * 1000 + $n.Minute * 10 + [int][math]::Floor($n.Second / 6))
[IO.File]::WriteAllText("$out\manifest.json", [IO.File]::ReadAllText("$src\manifest.json").Replace('%VERSION%', $ver), $utf8)
"built ${ver}: $($names.Count) sprites, $($pairs.Count) colors with dark versions, css $((Get-Item "$out\theme.css").Length) bytes"
