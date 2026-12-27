use std::{io::Write, time::{Duration, Instant, SystemTime, UNIX_EPOCH}};
use base64::{engine::general_purpose::STANDARD, Engine};
use minisign_verify::{PublicKey, Signature};
use reqwest::{redirect::Policy, Client};
use semver::Version;
use serde::{Deserialize, Serialize};
use tauri::{Emitter, Manager, State, WebviewWindow};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};
use tokio::sync::Mutex;

const MAX_MANIFEST: usize = 64 * 1024;
const MAX_INSTALLER: usize = 128 * 1024 * 1024;
const CHANNEL: &str = include_str!("../../../../release-channel.json");
type Result<T> = std::result::Result<T, String>;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Channel { repository: String, public_key: String, display_version: String }
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Manifest { version: String, display_version: String, release_tag: String, notes: String, published_at: String, url: String, signature: String, size: usize }
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AvailableUpdate { available: bool, version: String, notes: String, published_at: String, size: usize }
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo { configured: bool, repository: String, current_version: String, update: Option<AvailableUpdate>, message: String }
#[derive(Clone, Serialize)]
struct Progress { downloaded: usize, total: usize }
#[derive(Default)]
struct Pending { manifest: Option<Manifest>, checked: Option<Instant>, message: String }
#[derive(Default)]
pub struct UpdateService(Mutex<Pending>);

fn channel() -> Result<Channel> {
    let value: Channel = serde_json::from_str(CHANNEL).map_err(|_| "Update-Kanal ist nicht eingerichtet.")?;
    let parts: Vec<_> = value.repository.split('/').collect();
    if parts.len() != 2 || parts.iter().any(|p| p.is_empty() || *p == "." || *p == ".." ||
        !p.bytes().all(|c| c.is_ascii_alphanumeric() || b"-_.".contains(&c))) || value.public_key.is_empty() {
        return Err("Update-Kanal ist nicht eingerichtet.".into());
    }
    public_key(&value.public_key)?;
    Ok(value)
}

fn decoded(value: &str) -> Result<String> {
    let bytes = STANDARD.decode(value.trim()).map_err(|_| "Update-Signatur ist ungueltig.")?;
    String::from_utf8(bytes).map_err(|_| "Update-Signatur ist ungueltig.".into())
}
fn public_key(value: &str) -> Result<PublicKey> {
    PublicKey::decode(&decoded(value)?).map_err(|_| "Update-Schluessel ist ungueltig.".into())
}
fn verify(key: &str, signature: &str, bytes: &[u8]) -> Result<()> {
    let signature = Signature::decode(&decoded(signature)?).map_err(|_| "Update-Signatur ist ungueltig.")?;
    public_key(key)?.verify(bytes, &signature, false).map_err(|_| "Signaturpruefung fehlgeschlagen. Update wurde nicht gestartet.".into())
}

fn validate_manifest(channel: &Channel, manifest: &Manifest, current: &str) -> Result<bool> {
    let version = Version::parse(&manifest.version).map_err(|_| "Update-Version ist ungueltig.")?;
    let current = Version::parse(current).map_err(|_| "Installierte Version ist ungueltig.")?;
    let tag = &manifest.release_tag;
    if tag.is_empty() || tag.len() > 80 || tag == "." || tag == ".." ||
        !tag.bytes().all(|c| c.is_ascii_alphanumeric() || b"-_.".contains(&c)) ||
        manifest.display_version.is_empty() || manifest.display_version.len() > 64 {
        return Err("Update-Bezeichnung ist ungueltig.".into());
    }
    let prefix = format!("https://github.com/{}/releases/download/{tag}/", channel.repository);
    let name = manifest.url.strip_prefix(&prefix).unwrap_or_default();
    if name.len() < 5 || name.len() > 120 || !name.ends_with(".exe") ||
        !name.bytes().all(|c| c.is_ascii_alphanumeric() || b"-_.".contains(&c)) ||
        !version.pre.is_empty() || !version.build.is_empty() ||
        manifest.size < 2 || manifest.size > MAX_INSTALLER || manifest.notes.len() > 32768 ||
        manifest.published_at.len() > 64 || manifest.signature.len() > 4096 {
        return Err("Update-Daten sind ungueltig.".into());
    }
    Ok(version > current)
}

fn info(pending: &Pending) -> UpdateInfo {
    let config = channel();
    UpdateInfo {
        configured: config.is_ok(), repository: config.map(|c| c.repository).unwrap_or_default(),
        current_version: channel().map(|c| c.display_version).unwrap_or_else(|_| env!("CARGO_PKG_VERSION").into()), message: pending.message.clone(),
        update: pending.manifest.as_ref().map(|m| AvailableUpdate { available: true, version: m.display_version.clone(), notes: m.notes.clone(), published_at: m.published_at.clone(), size: m.size }),
    }
}

fn allowed(window: &WebviewWindow, install: bool) -> Result<()> {
    if window.label() == "settings" || (!install && window.label() == "main") { Ok(()) }
    else { Err("Update-Aufruf aus diesem Fenster nicht erlaubt.".into()) }
}
fn client() -> Result<Client> {
    Client::builder().user_agent(concat!("VoxLookout/", env!("CARGO_PKG_VERSION")))
        .connect_timeout(Duration::from_secs(10)).redirect(Policy::custom(|attempt| {
            let url = attempt.url();
            if attempt.previous().len() >= 5 || url.scheme() != "https" ||
                !matches!(url.host_str(), Some("github.com" | "objects.githubusercontent.com" | "release-assets.githubusercontent.com" | "objects-origin.githubusercontent.com")) {
                attempt.stop()
            } else { attempt.follow() }
        })).build().map_err(|_| "Update-Verbindung konnte nicht vorbereitet werden.".into())
}

async fn download(client: &Client, url: &str, limit: usize, progress: Option<(&WebviewWindow, usize)>) -> Result<Vec<u8>> {
    let mut response = client.get(url).timeout(Duration::from_secs(if limit > MAX_MANIFEST { 180 } else { 30 }))
        .send().await.map_err(|_| "Update-Server ist gerade nicht erreichbar.")?;
    if response.status().as_u16() == 404 { return Err("Noch keine Update-Veroeffentlichung vorhanden.".into()); }
    if !response.status().is_success() { return Err("Update-Server konnte die Datei nicht liefern.".into()); }
    if response.content_length().is_some_and(|size| size > limit as u64) { return Err("Update-Datei ist zu gross.".into()); }
    let mut bytes = Vec::new();
    let mut emitted = Instant::now();
    while let Some(chunk) = response.chunk().await.map_err(|_| "Update-Download wurde unterbrochen.")? {
        if bytes.len().saturating_add(chunk.len()) > limit { return Err("Update-Datei ist zu gross.".into()); }
        bytes.extend_from_slice(&chunk);
        if let Some((window, total)) = progress {
            if emitted.elapsed() > Duration::from_millis(100) || bytes.len() == total {
                let _ = window.emit("voxlookout-update-progress", Progress { downloaded: bytes.len(), total });
                emitted = Instant::now();
            }
        }
    }
    Ok(bytes)
}

#[tauri::command]
pub async fn updates_status(window: WebviewWindow, state: State<'_, UpdateService>) -> Result<UpdateInfo> {
    allowed(&window, false)?;
    Ok(info(&*state.0.lock().await))
}

#[tauri::command]
pub async fn updates_check(window: WebviewWindow, state: State<'_, UpdateService>) -> Result<UpdateInfo> {
    allowed(&window, false)?;
    let mut pending = state.0.lock().await;
    if pending.checked.is_some_and(|t| t.elapsed() < Duration::from_secs(60)) { return Ok(info(&pending)); }
    let checked = async {
        let channel = channel()?;
        let base = format!("https://github.com/{}/releases/latest/download/", channel.repository);
        let client = client()?;
        let manifest = download(&client, &format!("{base}latest.json"), MAX_MANIFEST, None).await?;
        let signature = download(&client, &format!("{base}latest.json.sig"), 4096, None).await?;
        let signature = std::str::from_utf8(&signature).map_err(|_| "Update-Signatur ist ungueltig.")?;
        verify(&channel.public_key, signature, &manifest)?;
        let manifest: Manifest = serde_json::from_slice(&manifest).map_err(|_| "Update-Daten sind ungueltig.")?;
        if validate_manifest(&channel, &manifest, env!("CARGO_PKG_VERSION"))? { Ok(Some(manifest)) } else { Ok(None) }
    }.await;
    pending.checked = Some(Instant::now());
    match checked {
        Ok(manifest) => { pending.message = if manifest.is_some() { "Neue Version verfuegbar." } else { "VoxLookout ist aktuell." }.into(); pending.manifest = manifest; }
        Err(message) => { pending.manifest = None; pending.message = message; }
    }
    let result = info(&pending);
    let _ = window.app_handle().emit("voxlookout-update-state", &result);
    Ok(result)
}

#[tauri::command]
pub async fn updates_install(window: WebviewWindow, state: State<'_, UpdateService>) -> Result<()> {
    allowed(&window, true)?;
    #[cfg(not(target_os = "windows"))]
    return Err("Diese Updates sind fuer Windows vorgesehen.".into());
    #[cfg(target_os = "windows")]
    {
        use std::{fs, os::windows::process::CommandExt, process::Command};
        let pending = state.0.lock().await;
        let manifest = pending.manifest.as_ref().ok_or("Bitte zuerst nach Updates suchen.")?;
        let channel = channel()?;
        if !validate_manifest(&channel, manifest, env!("CARGO_PKG_VERSION"))? { return Err("Update ist nicht neuer.".into()); }
        let bytes = download(&client()?, &manifest.url, manifest.size, Some((&window, manifest.size))).await?;
        if bytes.len() != manifest.size || !bytes.starts_with(b"MZ") { return Err("Update-Datei ist unvollstaendig.".into()); }
        verify(&channel.public_key, &manifest.signature, &bytes)?;
        let stamp = SystemTime::now().duration_since(UNIX_EPOCH).map_err(|_| "Ungueltige Systemzeit.")?.as_nanos();
        let dir = std::env::temp_dir().join(format!("VoxLookout-Update-{}-{stamp}", std::process::id()));
        fs::create_dir(&dir).map_err(|_| "Update-Ordner konnte nicht erstellt werden.")?;
        let path = dir.join(format!("VoxLookout-{}-Update.exe", manifest.version));
        let mut file = fs::OpenOptions::new().write(true).create_new(true).open(&path).map_err(|_| "Update-Datei konnte nicht gespeichert werden.")?;
        file.write_all(&bytes).and_then(|_| file.sync_all()).map_err(|_| "Update-Datei konnte nicht gespeichert werden.")?;
        drop(file);
        window.app_handle().save_window_state(StateFlags::POSITION | StateFlags::SIZE).map_err(|_| "Fensterposition konnte nicht gespeichert werden.")?;
        Command::new(&path).args(["/SILENT", "/NORESTART", "/SP-", "/AUTOUPDATE=1"])
            .creation_flags(0x08000000).spawn().map_err(|_| "Update konnte nicht gestartet werden. Bitte erneut versuchen.")?;
        let app = window.app_handle().clone();
        std::thread::spawn(move || { std::thread::sleep(Duration::from_millis(300)); app.exit(0); });
        Ok(())
    }
}

#[cfg(test)]
#[path = "updates_tests.rs"]
mod tests;
