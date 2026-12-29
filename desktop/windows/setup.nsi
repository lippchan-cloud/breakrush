Unicode true
!include "MUI2.nsh"
!define PRODUCT "Break Rush"
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\BreakRush"
Name "裂空对决 · Break Rush"
OutFile "..\..\dist\BreakRush-Windows-x64-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\BreakRush"
RequestExecutionLevel user
SetCompressor /SOLID lzma
Icon "..\icons\game.ico"
UninstallIcon "..\icons\game.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\BreakRush.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "English"
Section "Game"
 SetOutPath "$INSTDIR"
 File "..\..\dist\win\*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\Break Rush.lnk" "$INSTDIR\BreakRush.exe"
 CreateShortcut "$DESKTOP\Break Rush.lnk" "$INSTDIR\BreakRush.exe"
 WriteRegStr HKCU "${REGKEY}" "DisplayName" "裂空对决 · Break Rush"
 WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "1.0.0"
 WriteRegStr HKCU "${REGKEY}" "Publisher" "lippchan-cloud"
 WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\BreakRush.exe"
 WriteRegStr HKCU "${REGKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
 WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\Break Rush.lnk"
 Delete "$DESKTOP\Break Rush.lnk"
 Delete "$INSTDIR\BreakRush.exe"
 Delete "$INSTDIR\index.html"
 Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
 Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
 Delete "$INSTDIR\WebView2Loader.dll"
 Delete "$INSTDIR\WebView2-LICENSE.txt"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "${REGKEY}"
SectionEnd
