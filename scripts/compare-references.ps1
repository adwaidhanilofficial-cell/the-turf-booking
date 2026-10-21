Add-Type -AssemblyName System.Drawing
$comparisonRoot = Join-Path $PSScriptRoot '../docs/verification/comparisons'
New-Item -ItemType Directory -Force $comparisonRoot | Out-Null
$referenceBounds = @{
 '07' = @(0,65,941,1607); '08' = @(60,45,821,1627); '09' = @(57,45,826,1627)
 '10' = @(39,45,864,1627); '11' = @(49,45,842,1627); '12' = @(42,45,858,1627)
 '13' = @(65,45,812,1627); '14' = @(65,45,812,1627); '15' = @(65,45,812,1627); '16' = @(103,45,734,1627)
}
Get-ChildItem (Join-Path $PSScriptRoot '../design/original-pages/*.png') | ForEach-Object {
 $renderPath = Join-Path $PSScriptRoot ('../docs/verification/visual/' + $_.Name)
 if (Test-Path $renderPath) {
  $ref = [System.Drawing.Image]::FromFile($_.FullName)
  $render = [System.Drawing.Image]::FromFile((Resolve-Path $renderPath))
  $b = $referenceBounds[$_.Name.Substring(0,2)]
  $refHeight = [int]($b[3] * 390 / $b[2])
  $canvas = New-Object System.Drawing.Bitmap(790, ([Math]::Max($refHeight,$render.Height)+25))
  $g=[System.Drawing.Graphics]::FromImage($canvas)
  $g.Clear([System.Drawing.Color]::White)
  $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $font=New-Object System.Drawing.Font('Arial',10)
  $g.DrawString('REFERENCE: app crop, status bar removed',$font,[System.Drawing.Brushes]::Black,0,3)
  $g.DrawString('IMPLEMENTATION: 390 CSS pixels',$font,[System.Drawing.Brushes]::Black,400,3)
  $g.DrawImage($ref,[System.Drawing.Rectangle]::new(0,25,390,$refHeight),[System.Drawing.Rectangle]::new($b[0],$b[1],$b[2],$b[3]),[System.Drawing.GraphicsUnit]::Pixel)
  $g.DrawImage($render,400,25,390,$render.Height)
  $canvas.Save((Join-Path $comparisonRoot $_.Name),[System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose();$canvas.Dispose();$ref.Dispose();$render.Dispose();$font.Dispose()
 }
}
