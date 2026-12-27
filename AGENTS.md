# VoxLookout project rules

- Deliver subsequent changes as versioned in-place updates using assetName from release-channel.json. No uninstall or clean-install requirement.
- The installer build defaults to updates. Use `-FullInstaller` only for first installations or isolated test fixtures.
- Preserve the Inno AppId `OverlayedCallPanel`, Tauri identifier `com.overlayed.dev`, Windows credential `CallPanel/DiscordBot`, existing configuration and WebView data.
- Keep automatic upstream Overlayed updates disabled. In-app automatic downloads need an owned release feed and signature verification.
- Bump the patch version for every release; keep both Tauri configs and Cargo.toml consistent. Installer versions must match the binary.
- Public naming starts with `VoxLookout-Beta-0.0.1.exe`, release title `VoxLookout Beta 0.0.1`. Maintain displayVersion, releaseTag and assetName in release-channel.json. Keep the existing monotonic internal build counter for upgrades from preview builds.
- Test upgrade from the previous release, preservation of user files, rejection of missing installations and older/same versions, and uninstall after upgrade in an isolated directory.
- Keep code compact and preserve the original Overlayed AGPL attribution and complete source distribution.
