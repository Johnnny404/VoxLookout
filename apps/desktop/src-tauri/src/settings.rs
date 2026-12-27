use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindow, WebviewWindowBuilder};
use tokio::sync::Mutex;
use crate::constants::{SETTINGS_WINDOW_NAME, SHOW_UPDATE_MODAL};

#[derive(Default)]
pub struct SettingsState {
  creation: Mutex<()>,
  update_requested: AtomicBool,
}

pub async fn show(app: &AppHandle, update: bool) -> Result<WebviewWindow, String> {
  let state = app.state::<SettingsState>();
  let _creation = state.creation.lock().await;
  if update { state.update_requested.store(true, Ordering::Release); }
  let existing = app.get_webview_window(SETTINGS_WINDOW_NAME);
  let was_open = existing.is_some();
  let window = match existing {
    Some(window) => window,
    None => {
      let config = app.config().app.windows.iter().find(|w| w.label == SETTINGS_WINDOW_NAME)
        .ok_or("Settings configuration is unavailable")?;
      WebviewWindowBuilder::from_config(app, config).map_err(|e| e.to_string())?
        .visible(true).build().map_err(|e| e.to_string())?
    }
  };
  window.show().map_err(|e| e.to_string())?;
  window.unminimize().map_err(|e| e.to_string())?;
  window.set_focus().map_err(|e| e.to_string())?;
  if update && was_open { let _ = window.emit(SHOW_UPDATE_MODAL, ()); }
  Ok(window)
}

pub fn open(app: &AppHandle) {
  let app = app.clone();
  tauri::async_runtime::spawn(async move {
    if let Err(error) = show(&app, false).await { log::warn!("Could not open settings: {error}"); }
  });
}

#[tauri::command]
pub fn settings_take_update_request(window: WebviewWindow, state: State<SettingsState>) -> Result<bool, String> {
  if window.label() != SETTINGS_WINDOW_NAME { return Err("Settings window required".into()); }
  Ok(state.update_requested.swap(false, Ordering::AcqRel))
}
