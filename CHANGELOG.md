# VoxLookout

## Beta 0.0.2 (interner Build 0.6.7)

- Settings now create their WebView only when opened and release it when closed.
- Separate panel and settings JavaScript entry points; the panel skips the settings interface.
- Call context is sent only while settings are open. Join/leave history stays bounded to 100 entries in the main panel and survives reopening settings during the same session.
- Join/leave notifications run in the main panel, with listener cleanup and permission handling.
- Update installers stream to disk and are signature-verified without keeping the complete installer in RAM. Failed downloads are deleted.
- A fixed 50-60 MB total RAM ceiling has not been demonstrated; include all WebView2 processes when measuring.

## Beta 0.0.1 (interner Build 0.6.6)

- Automatic update checks on startup and every four hours through the own GitHub release channel.
- Manual check, release notes, download progress and installation from the application.
- Signed manifests and signed installers verified with the pinned VoxLookout public key.
- Inno updates wait for the old app and restart VoxLookout while keeping configuration and bot credentials.

## 0.6.5

- Versioned update files upgrade an existing installation without uninstalling it.
- The updater keeps the install folder, shortcuts, autostart choice, configuration and saved bot credentials.
- Updates reject missing or incomplete installations and same/older release versions.
- Release packaging defaults to updates and checks the application version.

## 0.6.4

- VoxLookout name and application icon.
- Manual server ranks, join/leave history and automatic Discord bot role lookup.
