Add-Type -AssemblyName System.Drawing

$out = Join-Path $PSScriptRoot 'icons'
New-Item -ItemType Directory -Force -Path $out | Out-Null

function Add-RoundedRect($path, $x, $y, $w, $h, $r) {
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
}

function New-GridlightIcon($size, $file, $maskable) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(24, 37, 54))

  $unit = $size / 48.0
  $scale = if ($maskable) { 0.7 } else { 1.0 }
  $off = ($size - 48 * $unit * $scale) / 2
  $u = $unit * $scale
  $X = { param($v) $off + $v * $u }
  $Y = { param($v) $off + $v * $u }
  $S = { param($v) $v * $u }

  if (-not $maskable) {
    $bgPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    Add-RoundedRect $bgPath (& $X 0) (& $Y 0) (& $S 48) (& $S 48) (& $S 10)
    $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(24,37,54))), $bgPath)
    $g.Clear([System.Drawing.Color]::Transparent)
    $bgPath.Dispose()
  }

  $cells = @(
    @{ x = 8;  y = 8;  c = 'stroke' },
    @{ x = 27; y = 8;  c = 'fill'   },
    @{ x = 8;  y = 27; c = 'stroke' },
    @{ x = 27; y = 27; c = 'stroke' }
  )
  $strokePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(243,245,248), (& $S 2.2))
  $strokePen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $fillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(233,173,50))
  $cellBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Transparent)

  foreach ($cell in $cells) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    Add-RoundedRect $p (& $X $cell.x) (& $Y $cell.y) (& $S 13) (& $S 13) (& $S 2.2)
    if ($cell.c -eq 'fill') {
      $g.FillPath($fillBrush, $p)
      $g.DrawPath($strokePen, $p)
    } else {
      $g.DrawPath($strokePen, $p)
    }
    $p.Dispose()
  }

  $strokePen.Dispose(); $fillBrush.Dispose(); $cellBrush.Dispose()
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Write-Output "created $file"
}

New-GridlightIcon 192 (Join-Path $out 'icon-192.png') $false
New-GridlightIcon 512 (Join-Path $out 'icon-512.png') $false
New-GridlightIcon 512 (Join-Path $out 'icon-maskable-512.png') $true
New-GridlightIcon 180 (Join-Path $out 'apple-touch-icon.png') $false
