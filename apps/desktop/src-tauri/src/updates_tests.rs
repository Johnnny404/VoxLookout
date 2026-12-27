use super::*;

fn manifest(version: &str) -> Manifest {
    Manifest { version: version.into(), display_version: format!("Beta {version}"), release_tag: format!("v{version}"), notes: "Test release".into(), published_at: "2026-12-27T00:00:00Z".into(),
        url: format!("https://github.com/Johnnny404/VoxLookout/releases/download/v{version}/VoxLookout-{version}-Update.exe"),
        signature: "test".into(), size: 10 }
}

#[test]
fn release_channel_is_owned_and_has_a_valid_public_key() {
    assert_eq!(channel().unwrap().repository, "Johnnny404/VoxLookout");
    assert_eq!(channel().unwrap().display_version, "Beta 0.0.2");
}

#[test]
#[ignore = "requires prepared release directory"]
fn prepared_release_matches_the_pinned_production_key() {
    let dir = std::path::PathBuf::from(std::env::var("VOXLOOKOUT_RELEASE_DIR").unwrap());
    let bytes = std::fs::read(dir.join("latest.json")).unwrap();
    let signature = std::fs::read_to_string(dir.join("latest.json.sig")).unwrap();
    let config = channel().unwrap();
    verify(&config.public_key, &signature, &bytes).unwrap();
    let manifest: Manifest = serde_json::from_slice(&bytes).unwrap();
    assert!(validate_manifest(&config, &manifest, "0.6.5").unwrap());
    assert_eq!(manifest.display_version, "Beta 0.0.2");
    let filename = manifest.url.rsplit('/').next().unwrap();
    let installer = std::fs::read(dir.join(filename)).unwrap();
    assert_eq!(installer.len(), manifest.size);
    assert!(installer.starts_with(b"MZ"));
    verify(&config.public_key, &manifest.signature, &installer).unwrap();
    let key = public_key(&config.public_key).unwrap();
    let signature = Signature::decode(&decoded(&manifest.signature).unwrap()).unwrap();
    let mut download = VerifiedDownload::new(&key, &signature, manifest.size).unwrap();
    for chunk in installer.chunks(8192) { download.write(&mut std::io::sink(), chunk).unwrap(); }
    download.finish().unwrap();
}

#[test]
fn streamed_downloads_verify_and_reject_corruption_truncation_and_overflow() {
    let key = public_key(include_str!("../testdata/test-update.pub")).unwrap();
    let signature = Signature::decode(&decoded(include_str!("../testdata/update-proof.txt.sig")).unwrap()).unwrap();
    let bytes = include_bytes!("../testdata/update-proof.txt");
    for chunk_size in [1, 7, 8192] {
        let mut download = VerifiedDownload::new(&key, &signature, bytes.len()).unwrap();
        let mut output = Vec::new();
        for chunk in bytes.chunks(chunk_size) { download.write(&mut output, chunk).unwrap(); }
        download.finish().unwrap();
        assert_eq!(output, bytes);
    }
    let mut download = VerifiedDownload::new(&key, &signature, bytes.len()).unwrap();
    let mut modified = bytes.to_vec(); modified[0] ^= 1;
    download.write(&mut std::io::sink(), &modified).unwrap();
    assert!(download.finish().is_err());
    let mut download = VerifiedDownload::new(&key, &signature, bytes.len()).unwrap();
    download.write(&mut std::io::sink(), &bytes[..bytes.len()-1]).unwrap();
    assert!(download.finish().is_err());
    let mut download = VerifiedDownload::new(&key, &signature, bytes.len()-1).unwrap();
    let mut output = Vec::new();
    assert!(download.write(&mut output, bytes).is_err());
    assert!(output.is_empty());
}

#[test]
fn unfinished_installers_are_closed_and_deleted() {
    let path;
    let dir;
    {
        let mut installer = InstallerFile::create("test-cleanup").unwrap();
        path = installer.path.clone(); dir = installer.dir.clone();
        installer.file.as_mut().unwrap().write_all(b"partial download").unwrap();
        assert!(path.exists());
    }
    assert!(!path.exists());
    assert!(!dir.exists());
}

#[test]
fn authentic_signatures_verify_and_modified_files_are_rejected() {
    let key = include_str!("../testdata/test-update.pub");
    let signature = include_str!("../testdata/update-proof.txt.sig");
    let bytes = include_bytes!("../testdata/update-proof.txt");
    assert!(verify(key, signature, bytes).is_ok());
    assert!(verify(key, signature, b"modified update").is_err());
    assert!(verify(key, "invalid signature", bytes).is_err());
    assert!(verify(&channel().unwrap().public_key, signature, bytes).is_err());
}

#[test]
fn versions_are_compared_numerically_and_never_downgraded() {
    let config = channel().unwrap();
    assert!(validate_manifest(&config, &manifest("0.6.10"), "0.6.9").unwrap());
    assert!(!validate_manifest(&config, &manifest("0.6.6"), "0.6.6").unwrap());
    assert!(!validate_manifest(&config, &manifest("0.6.5"), "0.6.6").unwrap());
    assert!(validate_manifest(&config, &manifest("0.6.7-beta.1"), "0.6.6").is_err());
}

#[test]
fn downloads_must_belong_to_the_exact_repository_and_release() {
    let config = channel().unwrap();
    for url in ["https://example.com/update.exe", "http://github.com/Johnnny404/VoxLookout/releases/download/v0.6.7/VoxLookout-0.6.7-Update.exe", "https://github.com/other/VoxLookout/releases/download/v0.6.7/VoxLookout-0.6.7-Update.exe", "https://github.com/Johnnny404/VoxLookout/releases/download/v0.6.6/VoxLookout-0.6.7-Update.exe"] {
        let mut value = manifest("0.6.7"); value.url = url.into();
        assert!(validate_manifest(&config, &value, "0.6.6").is_err());
    }
}

#[test]
fn signed_release_can_choose_its_own_safe_filename() {
    let mut value = manifest("0.6.7");
    value.url = "https://github.com/Johnnny404/VoxLookout/releases/download/v0.6.7/VoxLookout_Update_0.6.7.exe".into();
    assert!(validate_manifest(&channel().unwrap(), &value, "0.6.6").unwrap());
    value.url.push_str("?redirect=elsewhere");
    assert!(validate_manifest(&channel().unwrap(), &value, "0.6.6").is_err());
}

#[test]
fn oversized_or_empty_artifacts_are_rejected() {
    for size in [0, MAX_INSTALLER + 1] {
        let mut value = manifest("0.6.7"); value.size = size;
        assert!(validate_manifest(&channel().unwrap(), &value, "0.6.6").is_err());
    }
}

#[tokio::test]
async fn download_enforces_limits_before_using_response_data() {
    use tokio::{net::TcpListener, io::{AsyncReadExt, AsyncWriteExt}};
    for response in ["HTTP/1.1 200 OK\r\nContent-Length: 100\r\n\r\n", "HTTP/1.1 200 OK\r\nConnection: close\r\n\r\n123456789"] {
        let server = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = server.local_addr().unwrap();
        let task = tokio::spawn(async move {
            let (mut socket, _) = server.accept().await.unwrap();
            let mut request = [0; 1024]; let _ = socket.read(&mut request).await;
            let _ = socket.write_all(response.as_bytes()).await;
        });
        assert!(download(&Client::new(), &format!("http://{address}/fixture"), 4, None).await.is_err());
        task.await.unwrap();
    }
}
