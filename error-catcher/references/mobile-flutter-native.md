# Adapter: Flutter / Native Android / Native iOS

## 1. Flutter (Dart)
- **Release**: Inject `--dart-define=RELEASE_ID=v1.9.0+sha` at build time via
  `const String.fromEnvironment('RELEASE_ID')` + `kReleaseMode`.
- **Device Info**: `Platform.operatingSystem`, `Platform.operatingSystemVersion`,
  `PlatformDispatcher.instance.views.first.physicalSize` (or `device_info_plus`
  / `package_info_plus` if already in `pubspec.yaml`).
- **Capture**:
  - `FlutterError.onError = (details) { logError(details.exception, stack: details.stack); ... }`
  - `PlatformDispatcher.instance.onError = (error, stack) { logError(error, stack: stack); return true; }`
  - `runZonedGuarded(() => runApp(...), (error, stack) => logError(error, stack: stack))`
- **Storage & UI**: `SharedPreferences` or local JSON file in `getApplicationDocumentsDirectory()`,
  capped at `100` entries, surfaced in a Settings → **Error Log** screen with Share/Copy/Clear.

## 2. Native Android (Kotlin)
- **Release**: `BuildConfig.VERSION_NAME`, `BuildConfig.VERSION_CODE`, and
  `buildConfigField("String", "RELEASE_ID", ...)` in `build.gradle`.
- **Device Info**: `Build.MANUFACTURER`, `Build.MODEL`, `Build.VERSION.RELEASE`,
  `Build.VERSION.SDK_INT`, `Locale.getDefault().toLanguageTag()`.
- **Capture**: Wrap `Thread.getDefaultUncaughtExceptionHandler()` and log to
  `SharedPreferences` / internal `filesDir/error_log.json` (`commit()`
  synchronously before delegating to the previous handler so crashes persist).

## 3. Native iOS (Swift)
- **Release**: `Bundle.main.infoDictionary?["CFBundleShortVersionString"]` +
  `CFBundleVersion` + `Info.plist` `RELEASE_ID`.
- **Device Info**: `UIDevice.current.systemName`, `systemVersion`, `model`,
  `ProcessInfo.processInfo.operatingSystemVersionString`.
- **Capture**: `NSSetUncaughtExceptionHandler` + `Logger` wrapper writing
  synchronously to `UserDefaults` or `Application Support/error_log.json` (capped at 100).
