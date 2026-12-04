# Installs a font for the current user without the preview dialog or admin.
# Windows locks loaded font files, so each version gets its own file name
# (<BaseName>-<hash>.ttf) instead of overwriting the previous one.
# Keep this file ASCII-only: PowerShell 5.1 reads it as ANSI.
param(
  [Parameter(Mandatory)][string]$FontPath,
  [Parameter(Mandatory)][string]$BaseName
)
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing
Add-Type -Namespace VsediFonts -Name Native -MemberDefinition '
[DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern int AddFontResourceW(string lpFileName);
[DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern bool RemoveFontResourceW(string lpFileName);
[DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessageTimeoutW(IntPtr hWnd, uint Msg, UIntPtr wParam, IntPtr lParam, uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);
'

$userFontsDir = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts'
$systemFontsDir = Join-Path $env:WINDIR 'Fonts'
$userKey = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
$systemKey = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts'

function Resolve-FontFile([string]$value) {
  if ([IO.Path]::IsPathRooted($value)) { return $value }
  return Join-Path $systemFontsDir $value
}

function Get-FontFamily([string]$file) {
  $collection = New-Object System.Drawing.Text.PrivateFontCollection
  try {
    $collection.AddFontFile($file)
    if ($collection.Families.Count -gt 0) { return $collection.Families[0].Name }
    return $null
  } catch {
    return $null
  } finally {
    $collection.Dispose()
  }
}

function Get-FontEntries([string]$keyPath) {
  $key = Get-Item -LiteralPath $keyPath -ErrorAction SilentlyContinue
  if (-not $key) { return @() }
  foreach ($name in $key.GetValueNames()) {
    $value = [string]$key.GetValue($name)
    if ($value) {
      [pscustomobject]@{ Name = $name; File = (Resolve-FontFile $value) }
    }
  }
}

$hash = (Get-FileHash -LiteralPath $FontPath -Algorithm SHA256).Hash
$size = (Get-Item -LiteralPath $FontPath).Length

# Skip if an identical file is already installed (per-user or system-wide).
foreach ($entry in @(Get-FontEntries $userKey) + @(Get-FontEntries $systemKey)) {
  try {
    if (-not (Test-Path -LiteralPath $entry.File)) { continue }
    if ((Get-Item -LiteralPath $entry.File).Length -ne $size) { continue }
    if ((Get-FileHash -LiteralPath $entry.File -Algorithm SHA256).Hash -eq $hash) {
      Write-Output ('already-installed: ' + $entry.File)
      exit 0
    }
  } catch { }
}

# Copy under a version-specific name.
New-Item -ItemType Directory -Force -Path $userFontsDir | Out-Null
$extension = [IO.Path]::GetExtension($FontPath)
$target = Join-Path $userFontsDir ($BaseName + '-' + $hash.Substring(0, 8).ToLower() + $extension)
$targetIsCurrent = (Test-Path -LiteralPath $target) -and ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -eq $hash)
if (-not $targetIsCurrent) { Copy-Item -LiteralPath $FontPath -Destination $target -Force }

$family = Get-FontFamily $target
if (-not $family) { throw ('Not a valid font file: ' + $FontPath) }
$valueName = $family + ' (TrueType)'

# Unregister older versions of the same font.
if (-not (Test-Path -LiteralPath $userKey)) { New-Item -Path $userKey -Force | Out-Null }
foreach ($entry in @(Get-FontEntries $userKey)) {
  if ($entry.File -ieq $target) { continue }
  $sameEntry = $entry.Name -eq $valueName
  $sameFamily = (Test-Path -LiteralPath $entry.File) -and ((Get-FontFamily $entry.File) -eq $family)
  if (-not ($sameEntry -or $sameFamily)) { continue }
  [void][VsediFonts.Native]::RemoveFontResourceW($entry.File)
  Remove-ItemProperty -LiteralPath $userKey -Name $entry.Name -ErrorAction SilentlyContinue
  Write-Output ('replaced: ' + $entry.File)
}

# Delete old copies; locked ones are left behind.
Get-ChildItem -LiteralPath $userFontsDir -Filter ($BaseName + '-*' + $extension) -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -ine $target } |
  ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue }

foreach ($entry in @(Get-FontEntries $systemKey)) {
  if (-not $entry.Name.StartsWith($family, [StringComparison]::OrdinalIgnoreCase)) { continue }
  if ((Test-Path -LiteralPath $entry.File) -and ((Get-FontFamily $entry.File) -eq $family)) {
    Write-Output ('warning: a different system-wide version is also installed: ' + $entry.File)
  }
}

# Register, load into the session and notify running apps.
New-ItemProperty -LiteralPath $userKey -Name $valueName -Value $target -PropertyType String -Force | Out-Null
if ([VsediFonts.Native]::AddFontResourceW($target) -le 0) { throw ('Windows could not load the font: ' + $target) }
$HWND_BROADCAST = [IntPtr]0xffff
$WM_FONTCHANGE = 0x001D
$SMTO_ABORTIFHUNG = 0x0002
$result = [UIntPtr]::Zero
[void][VsediFonts.Native]::SendMessageTimeoutW($HWND_BROADCAST, $WM_FONTCHANGE, [UIntPtr]::Zero, [IntPtr]::Zero, $SMTO_ABORTIFHUNG, 1000, [ref]$result)
Write-Output ('installed: ' + $target + ' as "' + $valueName + '"')
