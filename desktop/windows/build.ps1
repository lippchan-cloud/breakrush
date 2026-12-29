$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..\..")
node build.js
if ($LASTEXITCODE) { throw "Game build failed" }
$nsis = Join-Path ${env:ProgramFiles(x86)} "NSIS\makensis.exe"
if (!(Test-Path $nsis)) { throw "NSIS 3 is required" }
$zip = "dist\webview2.zip"
Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile $zip
if ((Get-FileHash $zip).Hash -ne "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74") { throw "Unexpected SDK archive" }
Expand-Archive $zip -DestinationPath "dist\sdk" -Force
New-Item -ItemType Directory -Force "dist\win" | Out-Null
Copy-Item dist\breakrush\index.html dist\win
Copy-Item dist\sdk\lib\net462\Microsoft.Web.WebView2.Core.dll dist\win
Copy-Item dist\sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll dist\win
Copy-Item dist\sdk\runtimes\win-x64\native\WebView2Loader.dll dist\win
Copy-Item dist\sdk\LICENSE.txt dist\win\WebView2-LICENSE.txt
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /platform:x64 /target:winexe /optimize+ /win32icon:desktop\icons\game.ico /win32manifest:desktop\windows\app.manifest /out:dist\win\BreakRush.exe /reference:dist\win\Microsoft.Web.WebView2.Core.dll /reference:dist\win\Microsoft.Web.WebView2.WinForms.dll desktop\windows\BreakRush.cs
if ($LASTEXITCODE) { throw "C# build failed" }
& $nsis /INPUTCHARSET UTF8 desktop\windows\setup.nsi
if ($LASTEXITCODE) { throw "Installer build failed" }
