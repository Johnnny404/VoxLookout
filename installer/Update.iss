const
  InstallKey = 'Software\Microsoft\Windows\CurrentVersion\Uninstall\OverlayedCallPanel_is1';
var
  Updating, HadDesktopIcon, HadGroupIcon: Boolean;
  InstalledDir, InstalledVersion: String;
  UpdateWaits: Integer;

function IsAutomaticUpdate: Boolean;
begin
#ifdef InstallerTest
  Result := False;
#else
  Result := ExpandConstant('{param:AUTOUPDATE|0}') = '1';
#endif
end;

function GetAppMutex(Param: String): String;
begin
  if IsAutomaticUpdate then Result := '' else Result := 'com.overlayed.dev-sim';
end;

function IsFreshInstall: Boolean;
begin
  Result := not Updating;
end;

function InitializeSetup: Boolean;
var
  AppFile: String;
  CurrentVersion, TargetVersion: Int64;
begin
  Result := False;
#ifdef InstallerTest
  InstalledDir := ExpandConstant('{param:TESTINSTALLEDIR|}');
#else
  if not RegQueryStringValue(HKCU64, InstallKey, 'Inno Setup: App Path', InstalledDir) then
    RegQueryStringValue(HKCU32, InstallKey, 'Inno Setup: App Path', InstalledDir);
#endif
  InstalledDir := RemoveBackslashUnlessRoot(InstalledDir);
  Updating := InstalledDir <> '';
#ifdef UpdateOnly
  if not Updating then begin
    Log('Update rejected: no existing installation.');
    SuppressibleMsgBox(CustomMessage('UpdateMissing'), mbError, MB_OK, IDOK);
    Exit;
  end;
#endif
  if Updating then begin
    AppFile := AddBackslash(InstalledDir) + 'VoxLookout.exe';
    if not FileExists(AppFile) then
      AppFile := AddBackslash(InstalledDir) + 'Overlayed-Call-Panel.exe';
    if not FileExists(AddBackslash(InstalledDir) + 'unins000.dat') or
       not GetVersionNumbersString(AppFile, InstalledVersion) or
       not StrToVersion(InstalledVersion, CurrentVersion) or
       not StrToVersion('{#AppVersion}', TargetVersion) then begin
      Log('Update rejected: incomplete installation.');
      SuppressibleMsgBox(CustomMessage('UpdateInvalid'), mbError, MB_OK, IDOK);
      Exit;
    end;
    if ComparePackedVersion(TargetVersion, CurrentVersion) <= 0 then begin
      Log('Update rejected: version is not newer.');
      SuppressibleMsgBox(CustomMessage('UpdateNotNewer'), mbInformation, MB_OK, IDOK);
      Exit;
    end;
    Log('Updating version ' + InstalledVersion + ' to {#AppVersion}.');
  end;
  Result := True;
end;

procedure InitializeWizard;
begin
  if not Updating then Exit;
  WizardForm.DirEdit.Text := InstalledDir;
  WizardForm.Caption := 'VoxLookout {#DisplayVersion} Update';
  WizardForm.ReadyLabel.Caption := CustomMessage('UpdateReady');
  WizardForm.ReadyMemo.Text := InstalledDir;
end;

procedure RememberExistingShortcuts;
begin
  if not Updating then Exit;
  HadDesktopIcon := FileExists(ExpandConstant('{userdesktop}\VoxLookout.lnk')) or
    FileExists(ExpandConstant('{userdesktop}\Overlayed Call Panel.lnk'));
  HadGroupIcon := FileExists(ExpandConstant('{group}\VoxLookout.lnk')) or
    FileExists(ExpandConstant('{group}\Overlayed Call Panel.lnk'));
end;

function ShouldSkipPage(PageID: Integer): Boolean;
begin
  Result := Updating and ((PageID = wpWelcome) or (PageID = wpLicense) or
    (PageID = wpInfoBefore) or (PageID = wpSelectDir) or
    (PageID = wpSelectProgramGroup) or (PageID = wpSelectTasks));
end;

procedure CurPageChanged(CurPageID: Integer);
begin
  if Updating and (CurPageID = wpReady) then begin
    WizardForm.NextButton.Caption := CustomMessage('UpdateButton');
    WizardForm.ReadyLabel.Caption := CustomMessage('UpdateReady');
    WizardForm.ReadyMemo.Text := 'VoxLookout {#DisplayVersion}' + #13#10 + InstalledDir;
  end;
end;

function KeepGroupIcon: Boolean;
begin
  Result := not Updating or HadGroupIcon;
end;

function KeepGroupLink(Name: String): Boolean;
begin
  Result := not Updating or FileExists(ExpandConstant('{group}\') + Name + '.lnk');
end;

function KeepDesktopIcon: Boolean;
begin
  if Updating then Result := HadDesktopIcon
  else Result := WizardIsTaskSelected('desktopicon');
end;

procedure MigrateAutostart;
var
  Command: String;
begin
  if RegQueryStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run',
      'OverlayedCallPanel', Command) then
    if StringChangeEx(Command, AddBackslash(InstalledDir) + 'Overlayed-Call-Panel.exe',
        AddBackslash(InstalledDir) + 'VoxLookout.exe', True) > 0 then
      RegWriteStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run',
        'OverlayedCallPanel', Command);
end;
