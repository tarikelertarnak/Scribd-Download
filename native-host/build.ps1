# Compile the zero-touch native messaging updater and register it for Chrome + Firefox.
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$out = Join-Path $dir 'ScribdUpdater.exe'
& $csc /nologo /warn:0 /optimize+ /target:exe /platform:anycpu /out:$out `
  /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll `
  (Join-Path $dir 'Updater.cs')
if ($LASTEXITCODE -ne 0) { throw "csc failed: $LASTEXITCODE" }
& $out --install
