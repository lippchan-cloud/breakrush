$ErrorActionPreference = "Stop"
$dir = Join-Path $env:LOCALAPPDATA "Programs\BreakRush"
if (Test-Path $dir) { throw "Install test needs a clean machine" }
function Invoke-CheckedProcess($path, $parameters) {
    $process = Start-Process -PassThru -FilePath $path -ArgumentList $parameters
    if (!$process.WaitForExit(60000)) { throw "Timeout in $path" }
    if ($process.ExitCode -ne 0) { throw "$path returned $($process.ExitCode)" }
}
Invoke-CheckedProcess ".\dist\BreakRush-Windows-x64-Setup.exe" "/S"
if ((Get-FileHash "$dir\index.html").Hash -ne (Get-FileHash dist\breakrush\index.html).Hash) { throw "Installed content differs" }
Invoke-CheckedProcess "$dir\BreakRush.exe" "--self-test"
Write-Output 'Installed app rendered training successfully'
Invoke-CheckedProcess "$dir\Uninstall.exe" "/S"
for ($i = 0; $i -lt 25 -and (Test-Path "$dir\BreakRush.exe"); $i++) { Start-Sleep -Seconds 1 }
if (Test-Path "$dir\BreakRush.exe") { throw "Uninstall failed" }
Write-Output 'Uninstall OK'
