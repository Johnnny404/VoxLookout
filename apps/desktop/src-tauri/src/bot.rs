use std::{collections::{BTreeMap, BTreeSet}, sync::atomic::{AtomicU64, Ordering}, time::Duration};
use reqwest::{header::{HeaderMap, HeaderValue, AUTHORIZATION}, Client, StatusCode};
use serde::{de::DeserializeOwned, Deserialize, Serialize};
use tauri::{State, WebviewWindow};
use tokio::{sync::Mutex, time::{Instant, sleep_until}};
use crate::credentials;

#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct BotError { pub code: String, pub message: String, pub retry_after_ms: u64 }
fn error(code: &str, message: &str) -> BotError { BotError { code: code.into(), message: message.into(), retry_after_ms: 0 } }
fn vault_error(message: String) -> BotError { error("credential", &message) }
fn id(value: &str) -> bool { !value.is_empty() && value.bytes().all(|c| c.is_ascii_digit()) && value.parse::<u64>().is_ok_and(|v| v > 0) }

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BotIdentity { pub id: String, pub name: String, #[serde(default)] pub invite_url: String }
#[derive(Clone, Deserialize, Serialize)]
pub struct Role { pub id: String, pub name: String, #[serde(default)] pub position: i32 }
#[derive(Deserialize)]
struct Guild { id: String, name: String, roles: Vec<Role> }
#[derive(Deserialize)]
struct Member { roles: Vec<String> }
#[derive(Serialize)]
pub struct Profile { name: String, roles: Vec<Role>, assignments: BTreeMap<String, String> }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RoleSnapshot { guild_id: String, profile: Profile }

struct BotApi { client: Client, base: String, pause: Instant, identity: Option<BotIdentity> }
impl BotApi {
    fn new(token: &str) -> Result<Self, BotError> {
        let token = token.trim();
        if token.len() < 20 || token.len() > 4096 || token.chars().any(char::is_whitespace) { return Err(error("token", "Bitte einen gültigen Bot-Token eingeben.")); }
        let mut auth = HeaderValue::from_str(&format!("Bot {token}")).map_err(|_| error("token", "Ungültiges Tokenformat."))?;
        auth.set_sensitive(true);
        let mut headers = HeaderMap::new();
        headers.insert(AUTHORIZATION, auth);
        let client = Client::builder().default_headers(headers).user_agent(concat!("VoxLookout/", env!("CARGO_PKG_VERSION")))
            .redirect(reqwest::redirect::Policy::none()).timeout(Duration::from_secs(15)).build()
            .map_err(|_| error("network", "Discord-Verbindung konnte nicht vorbereitet werden."))?;
        Ok(Self { client, base: "https://discord.com/api/v10".into(), pause: Instant::now(), identity: None })
    }

    async fn get<T: DeserializeOwned>(&mut self, path: &str) -> Result<T, BotError> {
        let wait = self.pause.saturating_duration_since(Instant::now());
        if wait > Duration::from_secs(30) { return Err(self.limited(wait)); }
        sleep_until(self.pause).await;
        let response = self.client.get(format!("{}{path}", self.base)).send().await
            .map_err(|_| error("network", "Discord ist nicht erreichbar. Rollen werden später erneut abgeglichen."))?;
        let status = response.status();
        if response.headers().get("x-ratelimit-remaining").is_some_and(|v| v == "0") {
            if let Some(seconds) = response.headers().get("x-ratelimit-reset-after").and_then(|v| v.to_str().ok()).and_then(|s| s.parse::<f64>().ok()).filter(|v| v.is_finite() && *v >= 0.0) {
                self.pause = Instant::now() + Duration::from_secs_f64(seconds.min(86400.0));
            }
        }
        if status == StatusCode::TOO_MANY_REQUESTS {
            let body: serde_json::Value = response.json().await.unwrap_or_default();
            let seconds = body["retry_after"].as_f64().filter(|v| v.is_finite() && *v >= 0.0).unwrap_or(30.0).clamp(0.1, 86400.0);
            let wait = Duration::from_secs_f64(seconds);
            self.pause = Instant::now() + wait;
            return Err(self.limited(wait));
        }
        match status.as_u16() {
            401 => return Err(error("unauthorized", "Bot-Token ist ungültig oder wurde zurückgesetzt.")),
            403 => return Err(error("forbidden", "Der Bot hat keinen Zugriff auf diesen Server. Bitte dort einladen.")),
            404 => return Err(error("not-found", "Server oder Mitglied wurde nicht gefunden.")),
            200..=299 => (),
            _ => return Err(error("discord", "Discord konnte die Rollen derzeit nicht liefern.")),
        }
        response.json().await.map_err(|_| error("response", "Discord hat eine ungültige Antwort geliefert."))
    }

    fn limited(&self, wait: Duration) -> BotError {
        BotError { retry_after_ms: wait.as_millis() as u64 + 250, ..error("rate-limit", "Discord fordert eine kurze Pause. Der Abgleich wird automatisch fortgesetzt.") }
    }

    async fn identity(&mut self) -> Result<BotIdentity, BotError> {
        if let Some(identity) = &self.identity { return Ok(identity.clone()); }
        let mut identity: BotIdentity = self.get("/applications/@me").await?;
        if !id(&identity.id) { return Err(error("response", "Ungültige Discord-Anwendungs-ID.")); }
        identity.invite_url = format!("https://discord.com/oauth2/authorize?client_id={}&scope=bot&permissions=0&integration_type=0", identity.id);
        self.identity = Some(identity.clone());
        Ok(identity)
    }

    async fn roles(&mut self, guild_id: &str, user_ids: &[String], current: impl Fn() -> bool + Send) -> Result<RoleSnapshot, BotError> {
        if !id(guild_id) || user_ids.len() > 200 || user_ids.iter().any(|v| !id(v)) { return Err(error("input", "Ungültige IDs oder mehr als 200 Callteilnehmer.")); }
        if !current() { return Err(error("cancelled", "Rollenabgleich wurde durch einen neueren Call ersetzt.")); }
        let mut guild: Guild = self.get(&format!("/guilds/{guild_id}")).await?;
        if guild.id != guild_id { return Err(error("response", "Discord-Antwort gehört zu einem anderen Server.")); }
        guild.roles.sort_by(|a, b| b.position.cmp(&a.position).then_with(|| a.id.parse::<u64>().unwrap_or(u64::MAX).cmp(&b.id.parse::<u64>().unwrap_or(u64::MAX))));
        let mut assignments = BTreeMap::new();
        for user_id in user_ids.iter().collect::<BTreeSet<_>>() {
            if !current() { return Err(error("cancelled", "Rollenabgleich wurde durch einen neueren Call ersetzt.")); }
            let member: Member = match self.get(&format!("/guilds/{guild_id}/members/{user_id}")).await {
                Ok(member) => member,
                Err(e) if e.code == "not-found" => continue,
                Err(e) => return Err(e),
            };
            if let Some(role) = guild.roles.iter().find(|r| r.id == guild_id || member.roles.contains(&r.id)) { assignments.insert(user_id.clone(), role.id.clone()); }
        }
        Ok(RoleSnapshot { guild_id: guild.id, profile: Profile { name: guild.name, roles: guild.roles, assignments } })
    }
}

#[derive(Default)]
pub struct BotService(Mutex<Option<BotApi>>, AtomicU64);
fn window_allowed(window: &WebviewWindow, settings_only: bool) -> Result<(), BotError> {
    if window.label() == "settings" || (!settings_only && window.label() == "main") { Ok(()) } else { Err(error("window", "Aufruf aus diesem Fenster nicht erlaubt.")) }
}
fn load_api(slot: &mut Option<BotApi>) -> Result<(), BotError> {
    if slot.is_none() {
        let token = credentials::read().map_err(vault_error)?.ok_or_else(|| error("unconfigured", "Bot-Token unter Einstellungen → Bot hinterlegen."))?;
        *slot = Some(BotApi::new(&token)?);
    }
    Ok(())
}

#[tauri::command]
pub async fn bot_status(window: WebviewWindow, state: State<'_, BotService>) -> Result<Option<BotIdentity>, BotError> {
    window_allowed(&window, false)?;
    let mut slot = state.0.lock().await;
    match load_api(&mut slot) { Err(e) if e.code == "unconfigured" => return Ok(None), Err(e) => return Err(e), _ => () }
    slot.as_mut().unwrap().identity().await.map(Some)
}

#[tauri::command]
pub async fn bot_save_token(window: WebviewWindow, state: State<'_, BotService>, token: String) -> Result<BotIdentity, BotError> {
    window_allowed(&window, true)?;
    let mut api = BotApi::new(&token)?;
    let identity = api.identity().await?;
    state.1.fetch_add(1, Ordering::SeqCst);
    let mut slot = state.0.lock().await;
    credentials::write(token.trim()).map_err(vault_error)?;
    *slot = Some(api);
    Ok(identity)
}

#[tauri::command]
pub async fn bot_clear_token(window: WebviewWindow, state: State<'_, BotService>) -> Result<(), BotError> {
    window_allowed(&window, true)?;
    state.1.fetch_add(1, Ordering::SeqCst);
    let mut slot = state.0.lock().await;
    credentials::remove().map_err(vault_error)?;
    *slot = None;
    Ok(())
}

#[tauri::command]
pub async fn bot_sync_roles(window: WebviewWindow, state: State<'_, BotService>, guild_id: String, user_ids: Vec<String>) -> Result<RoleSnapshot, BotError> {
    if window.label() != "main" { return Err(error("window", "Rollenabgleich ist nur aus dem Panel erlaubt.")); }
    let revision = state.1.fetch_add(1, Ordering::SeqCst) + 1;
    let mut slot = state.0.lock().await;
    load_api(&mut slot)?;
    slot.as_mut().unwrap().roles(&guild_id, &user_ids, || state.1.load(Ordering::SeqCst) == revision).await
}

#[cfg(test)]
#[path = "bot_tests.rs"]
mod tests;
