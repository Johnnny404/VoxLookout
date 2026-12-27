#[cfg(windows)]
mod vault {
    use std::{ptr, slice};
    use windows_sys::Win32::{Foundation::{GetLastError, ERROR_NOT_FOUND}, Security::Credentials::*};

    fn target() -> Vec<u16> { "CallPanel/DiscordBot".encode_utf16().chain(Some(0)).collect() }

    pub fn read() -> Result<Option<String>, String> {
        let mut credential = ptr::null_mut();
        unsafe {
            if CredReadW(target().as_ptr(), CRED_TYPE_GENERIC, 0, &mut credential) == 0 {
                return if GetLastError() == ERROR_NOT_FOUND { Ok(None) } else { Err("Windows-Anmeldeinformationsverwaltung nicht erreichbar.".into()) };
            }
            let bytes = if (*credential).CredentialBlobSize == 0 { Vec::new() } else { slice::from_raw_parts((*credential).CredentialBlob, (*credential).CredentialBlobSize as usize).to_vec() };
            CredFree(credential.cast());
            String::from_utf8(bytes).map(Some).map_err(|_| "Gespeicherten Bot-Token bitte erneut eingeben.".into())
        }
    }

    pub fn write(token: &str) -> Result<(), String> {
        let mut name = target();
        let credential = CREDENTIALW {
            Type: CRED_TYPE_GENERIC, TargetName: name.as_mut_ptr(),
            CredentialBlobSize: token.len() as u32, CredentialBlob: token.as_ptr() as *mut u8,
            Persist: CRED_PERSIST_LOCAL_MACHINE, ..unsafe { std::mem::zeroed() }
        };
        if unsafe { CredWriteW(&credential, 0) } != 0 { Ok(()) } else { Err("Bot-Token konnte nicht sicher gespeichert werden.".into()) }
    }

    pub fn remove() -> Result<(), String> {
        if unsafe { CredDeleteW(target().as_ptr(), CRED_TYPE_GENERIC, 0) } != 0 || unsafe { GetLastError() } == ERROR_NOT_FOUND { Ok(()) }
        else { Err("Gespeicherten Bot-Token konnte Windows nicht entfernen.".into()) }
    }
}

#[cfg(windows)]
pub use vault::{read, write, remove};
#[cfg(not(windows))]
pub fn read() -> Result<Option<String>, String> { Ok(None) }
#[cfg(not(windows))]
pub fn write(_: &str) -> Result<(), String> { Err("Sichere Bot-Tokenablage ist in diesem Build nur unter Windows verfügbar.".into()) }
#[cfg(not(windows))]
pub fn remove() -> Result<(), String> { Ok(()) }
