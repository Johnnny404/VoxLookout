; Custom Windows installer for VoxLookout, based on Overlayed.
; Built with Inno Setup 7 (x64 compiler and x64 Setup).
#ifndef PayloadDir
  #error PayloadDir must point to the prepared installer payload.
#endif
#ifndef SetupOutput
  #error SetupOutput must point to the installer output directory.
#endif
#define AppName "VoxLookout"
#ifndef AppVersion
  #error AppVersion must match the application version.
#endif

#ifndef DisplayVersion
  #define DisplayVersion AppVersion
#endif
#ifndef UpdateFilename
  #define UpdateFilename "VoxLookout-" + AppVersion + "-Update"
#endif
#ifndef SetupFilename
  #define SetupFilename "VoxLookout-" + AppVersion + "-Setup"
#endif

[Setup]
#ifdef InstallerTest
AppId=OverlayedCallPanelInstallerTest
CreateUninstallRegKey=no
#else
AppId=OverlayedCallPanel
AppMutex={code:GetAppMutex}
#endif
#ifdef UpdateOnly
  #define ReleaseKind "Update"
#else
  #define ReleaseKind "Setup"
#endif
#ifdef InstallerTest
OutputBaseFilename=VoxLookout-{#AppVersion}-{#ReleaseKind}-Test
#else
#ifdef UpdateOnly
OutputBaseFilename={#UpdateFilename}
#else
OutputBaseFilename={#SetupFilename}
#endif
#endif
AppName={#AppName}
AppVersion={#DisplayVersion}
AppVerName={#AppName} {#DisplayVersion}
AppPublisher=VoxLookout Community
AppComments=Lokale Erweiterung von Overlayed mit Teilnehmerverlauf und serverbezogenen Raengen.
VersionInfoVersion={#AppVersion}.0
VersionInfoDescription={#AppName} {#ReleaseKind}
SetupArchitecture=x64
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
DefaultDirName={localappdata}\Programs\VoxLookout
DefaultGroupName=VoxLookout
UsePreviousAppDir=yes
UsePreviousGroup=yes
UsePreviousTasks=yes
PrivilegesRequired=lowest
AllowNoIcons=yes
DisableWelcomePage=no
DisableDirPage=no
DisableProgramGroupPage=no
#ifndef UpdateOnly
LicenseFile={#PayloadDir}\LICENSE.txt
InfoBeforeFile={#PayloadDir}\Installationshinweise.txt
#endif
SetupIconFile=..\apps\desktop\src-tauri\icons\voxlookout\icon.ico
UninstallDisplayIcon={app}\VoxLookout.exe
OutputDir={#SetupOutput}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ShowLanguageDialog=auto
CloseApplications=yes
RestartApplications=no
Uninstallable=yes
UninstallDisplayName={#AppName}

[Languages]
Name: german; MessagesFile: compiler:Languages\German.isl
Name: english; MessagesFile: compiler:Default.isl

[CustomMessages]
german.Shortcuts=Verknüpfungen:
english.Shortcuts=Shortcuts:
german.DesktopShortcut=Verknüpfung auf dem Desktop erstellen
english.DesktopShortcut=Create a desktop shortcut
german.StartupGroup=Programmstart:
english.StartupGroup=Startup:
german.AutoStart=VoxLookout mit Windows starten
english.AutoStart=Start VoxLookout with Windows
german.LaunchPanel=VoxLookout starten
english.LaunchPanel=Launch VoxLookout
german.OpenInstructions=Anleitung öffnen
english.OpenInstructions=Open instructions
german.WebViewInstall=Microsoft Edge WebView2 Runtime wird eingerichtet ...
english.WebViewInstall=Installing Microsoft Edge WebView2 Runtime ...
german.WebViewError=Die WebView2 Runtime konnte nicht eingerichtet werden. Bitte prüfe die Internetverbindung und starte die Installation erneut.
english.WebViewError=The WebView2 Runtime could not be installed. Please check the internet connection and run Setup again.
german.UpdateMissing=Keine installierte VoxLookout-Version gefunden. Dieses Update benoetigt eine vorhandene Installation.
english.UpdateMissing=No installed VoxLookout version found. This update requires an existing installation.
german.UpdateInvalid=Die vorhandene Installation ist unvollstaendig. Bitte den VoxLookout-Installationsordner pruefen.
english.UpdateInvalid=The existing installation is incomplete. Please check the VoxLookout installation folder.
german.UpdateNotNewer=Diese Version ist bereits installiert oder aelter als die vorhandene Version. Es wurde nichts geaendert.
english.UpdateNotNewer=This version is already installed or older than the existing version. Nothing was changed.
german.UpdateWrongDir=Updates muessen den vorhandenen Installationsordner verwenden.
english.UpdateWrongDir=Updates must use the existing installation folder.
german.UpdateReady=VoxLookout wird im vorhandenen Ordner aktualisiert. Deine Einstellungen, Rollen und die Bot-Verbindung bleiben erhalten.
english.UpdateReady=VoxLookout will be updated in its existing folder. Settings, ranks and the bot connection are preserved.
german.UpdateButton=&Aktualisieren
english.UpdateButton=&Update

#ifdef UpdateOnly
[Messages]
german.ButtonInstall=&Aktualisieren
english.ButtonInstall=&Update
german.ReadyLabel2a=Klicke auf Aktualisieren, um das Update anzuwenden.
english.ReadyLabel2a=Click Update to apply this release.
german.FinishedLabelNoIcons=VoxLookout wurde erfolgreich aktualisiert.
english.FinishedLabelNoIcons=VoxLookout was successfully updated.
#endif

[Tasks]
Name: desktopicon; Description: {cm:DesktopShortcut}; GroupDescription: {cm:Shortcuts}
Name: autostart; Description: {cm:AutoStart}; GroupDescription: {cm:StartupGroup}; Flags: unchecked

[Files]
Source: {#PayloadDir}\VoxLookout.exe; DestDir: {app}; Flags: ignoreversion
Source: {#PayloadDir}\Anleitung.md; DestDir: {app}; Flags: ignoreversion
Source: {#PayloadDir}\Bot-Einrichtung.md; DestDir: {app}; Flags: ignoreversion
Source: {#PayloadDir}\LICENSE.txt; DestDir: {app}; Flags: ignoreversion
Source: {#PayloadDir}\Quellcode.zip; DestDir: {app}; Flags: ignoreversion
Source: {#PayloadDir}\MicrosoftEdgeWebview2Setup.exe; Flags: dontcopy

[Icons]
#ifndef InstallerTest
Name: {group}\VoxLookout; Filename: {app}\VoxLookout.exe; WorkingDir: {app}; Check: KeepGroupIcon
Name: {group}\Anleitung; Filename: {app}\Anleitung.md; Check: KeepGroupLink('Anleitung')
Name: {group}\Bot einrichten; Filename: {app}\Bot-Einrichtung.md; Check: KeepGroupLink('Bot einrichten')
Name: {group}\Deinstallieren; Filename: {uninstallexe}; Check: KeepGroupLink('Deinstallieren')
Name: {userdesktop}\VoxLookout; Filename: {app}\VoxLookout.exe; WorkingDir: {app}; Check: KeepDesktopIcon
#endif

[InstallDelete]
#ifndef InstallerTest
Type: files; Name: {app}\Overlayed-Call-Panel.exe
Type: files; Name: {group}\Overlayed Call Panel.lnk
Type: files; Name: {userdesktop}\Overlayed Call Panel.lnk
#endif

[Registry]
#ifndef InstallerTest
Root: HKCU; Subkey: Software\Microsoft\Windows\CurrentVersion\Run; ValueType: string; ValueName: OverlayedCallPanel; ValueData: """{app}\VoxLookout.exe"""; Tasks: autostart; Flags: uninsdeletevalue; Check: IsFreshInstall
#endif

[Run]
Filename: {app}\VoxLookout.exe; WorkingDir: {app}; Description: {cm:LaunchPanel}; Flags: nowait postinstall skipifsilent; Check: not IsAutomaticUpdate
Filename: {app}\VoxLookout.exe; WorkingDir: {app}; Flags: nowait; Check: IsAutomaticUpdate
Filename: {app}\Anleitung.md; Description: {cm:OpenInstructions}; Flags: shellexec nowait postinstall skipifsilent unchecked

[Code]
#include "Update.iss"

function HasWebView2InRoot(Root: Integer): Boolean;
var
  Version: String;
begin
  Result := RegQueryStringValue(Root,
    'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version)
    and (Version <> '') and (Version <> '0.0.0.0');
end;

function HasWebView2: Boolean;
begin
  Result := HasWebView2InRoot(HKLM32) or HasWebView2InRoot(HKCU32)
    or HasWebView2InRoot(HKLM64) or HasWebView2InRoot(HKCU64);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ExitCode: Integer;
begin
  Result := '';
  if Updating and (CompareText(RemoveBackslashUnlessRoot(ExpandConstant('{app}')), InstalledDir) <> 0) then begin
    Result := CustomMessage('UpdateWrongDir');
    Exit;
  end;
  RememberExistingShortcuts;
  if IsAutomaticUpdate then begin
    while CheckForMutexes('com.overlayed.dev-sim') do begin
      if UpdateWaits >= 300 then begin
        Result := 'VoxLookout bitte beenden und das Update erneut starten.';
        Exit;
      end;
      Sleep(100);
      UpdateWaits := UpdateWaits + 1;
    end;
  end;
#ifndef InstallerTest
  if not HasWebView2 then begin
    WizardForm.StatusLabel.Caption := CustomMessage('WebViewInstall');
    WizardForm.Update;
    ExtractTemporaryFile('MicrosoftEdgeWebview2Setup.exe');
    if not Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebview2Setup.exe'), '/silent /install', '',
        SW_HIDE, ewWaitUntilTerminated, ExitCode) then begin
      Result := CustomMessage('WebViewError');
      Exit;
    end;
    if (ExitCode <> 0) and (ExitCode <> 3010) then
      Result := CustomMessage('WebViewError')
    else if not HasWebView2 then
      Result := CustomMessage('WebViewError');
    NeedsRestart := ExitCode = 3010;
  end;
#endif
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
#ifndef InstallerTest
  if CurStep = ssPostInstall then begin
    if Updating then
      MigrateAutostart
    else if not WizardIsTaskSelected('autostart') then
      RegDeleteValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', 'OverlayedCallPanel');
  end;
#endif
end;
