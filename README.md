# BSP-SMS Android (Kotlin + Jetpack Compose)

Native Android wrapper for the **Banglarshiksha SMS Portal** (`https://www.school.banglarshiksha.gov.in/sms/`) and the **BSP-SMS** Chrome Extension tools.

## Included in this repository

- Jetpack Compose UI (`MainActivity.kt`) with a bilingual (**English / বাংলা**) `ModalNavigationDrawer` to switch between the Portal WebView, Tool Hub, and the five tools:
  1. Formative Filler (`formative/popup.html`)
  2. Talk to Filler (`talk/popup.html`)
  3. LPCD Filler (`lpcd/popup.html` + `lpcd/content.js`)
  4. BCO Filler (`bco/ab_form_filler_v2/popup.html` + `bco/ab_form_filler_v2/content.js`)
  5. Excel Filler (`excel/popup.html`)
- Chrome Extension compatibility bridge (`ChromeCompatBridge.kt` + `assets/extension/chrome-compat.js`):
  - `chrome.storage.local` (`get`, `set`, `remove`, `clear`) backed by Android `SharedPreferences`
  - `chrome.scripting.executeScript` executing JS files/functions against the active Portal WebView
  - `chrome.runtime.getURL` resolving local extension assets
  - `WebChromeClient.onShowFileChooser` wired to Android document picker for Excel (`.xlsx`, `.xls`) and CSV (`.csv`)
  - Runtime `RECORD_AUDIO` permission + `PermissionRequest.RESOURCE_AUDIO_CAPTURE` support for voice input
  - Persistent portal login cookies via Android `CookieManager` (no credentials are intercepted or transmitted to any third-party server)

## Adding your 5 tool subfolders

Place your existing Chrome Extension tool folders inside:

```
BSP-SMS-Android/app/src/main/assets/extension/
├── formative/
├── talk/
├── lpcd/
├── bco/ab_form_filler_v2/
└── excel/
```

The root extension files (`manifest.json`, `hub.html`, `hub.css`, `hub.js`, `background.js`, `launcher.js`) are already in `app/src/main/assets/extension/`.

## Authentication, 30-Day Activation & Admin Monitor (Serverless Google Sheets)

- **3-Tab Auth Screen (`AuthScreens.kt`)**:
  - **Register** (NO OTP): Auto-generates a `PBxxxxxx` User ID, accepts Phone Number + Password, and saves `inactive` accounts to Google Sheets.
  - **General Login**: Signs in with User ID or Phone Number + Password, checks `status == "active"`, enforces 30-day `expiry_date`, and enforces single-device lock (`active_device_id`).
  - **Admin Login**: Direct access with Admin credentials (`9679843774` / `9933115114`), no expiry limit, plus **Admin User Monitor** in the navigation drawer (`Activate 30d`, `Reset Device`, `Deactivate Account`).
- **Setup Guide**: See `GOOGLE_SHEETS_SETUP.md` and `google-apps-script/Code.gs`.
- **Custom Launcher Icon**: Saffron/gerua gradient (`#FF9933` → `#F57C00`) with bold centered white `PB SMS` lettering across all mipmap densities and Android adaptive icons.

## Building an installable APK without Android Studio

1. Push this project to GitHub.
2. Open the **Actions** tab and run **Build BSP-SMS Android APK** (or push changes inside `BSP-SMS-Android/`).
3. Download the `bsp-sms-debug-apk` artifact (`app-debug.apk`) and install it on an Android 8.0+ (API 26+) phone.

## Latest development additions (2026-11-26)

- Excel workspace now preserves imported columns (including Class and Roll No.) in the editable marks grid; the legacy subject detection and name-based Fill Marks flow remains available.
- Fill Marks now prefers Roll No. when that column exists, then falls back to the legacy student-name match. This is useful where student names are duplicated.
- Added an Excel-compatible `.xls` export alongside CSV export, Subject Manager, local resume state, Undo/Redo, History, Voice Fill, and a photo capture + manual mark confirmation flow.
- AndroidX WebView multi-profile support is enabled where the installed WebView supports it. Each App User has a stable, distinct profile name. Devices without multi-profile support still use the app's existing cookie-clearing fallback; this fallback does not provide simultaneous independent Portal sessions.
- Admin Panel can register a Portal account username against an App User and prevents the same username from being assigned to two different App Users. This is an administrative binding record only: the Banglarshiksha Portal's actual logged-in identity is not independently verified by this app, and Portal password values are never stored in the Google Sheet.

### Important deployment and verification notes

1. Redeploy the updated `google-apps-script/Code.gs` as the Google Apps Script Web App. It automatically appends `portal_account_id` and `portal_bound_at` columns to the Users sheet without shifting the legacy A:G columns.
2. A Portal username binding must be checked by an administrator against the actual Portal account. It does not, by itself, block a user from entering a different Portal username where the Portal has no identity-verification API available to the app.
3. The Scan Fill flow captures a photo and asks the teacher to confirm/type the mark. Automatic handwriting OCR inside Excel Scan Fill is not enabled in this source revision.
4. The Android APK has not been built or device-tested in this environment. The project has a GitHub Actions workflow for building the debug APK. The Gradle wrapper JAR is absent, so use the included workflow (which installs Gradle) or restore a standard wrapper before local wrapper builds.
