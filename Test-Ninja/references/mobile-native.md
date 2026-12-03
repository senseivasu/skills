# Module: Native & Hybrid Mobile Verification

Applicable to **Capacitor, React Native, Flutter, or native Android/iOS** apps.

## 1. Build & Sync Integrity
- Verify web/shared bundle builds cleanly and syncs to native projects (e.g., `npx cap sync`).
- Verify native project compiles without resource or manifest errors (e.g., Gradle / Xcode build).

## 2. Device / Emulator (AVD) Checks
Desktop browsers cannot simulate native WebView and OS interactions. On an emulator or physical device, verify:
- **Edge-to-Edge & Safe Areas**: Status bar / notch / navigation bar overlays do not clip headers, dropdowns, or bottom action bars; light/dark status bar icons adapt properly.
- **System Navigation**: Hardware/gesture back button navigates or closes modals instead of unexpectedly exiting the app.
- **Virtual Keyboard**: Focusing bottom inputs does not trap or hide submit buttons behind the soft keyboard.
- **Offline & Local Storage**: App boots cleanly offline and persists data across full process restarts.
