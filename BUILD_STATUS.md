BSP-SMS Android — Development Snapshot
Date: 2026-11-26

This is an updated SOURCE project snapshot, not a verified production release or APK.

Included in this snapshot:
- Existing app source, existing tools, existing Formative Max/Min + Full Marks changes, Tool 6/7 source, and prior UI/window changes.
- Excel improvements: preserve imported columns; prefer Roll No. matching when available; editable workspace; Subject Manager; local resume; Undo/Redo; History; Voice Fill; photo capture with manual teacher confirmation; CSV and Excel-compatible XLS export.
- AndroidX WebView multi-profile enabled when supported, with collision-resistant profile IDs and existing shared-store clearing fallback.
- Admin-only Portal account username binding/unbinding in Google Apps Script and Admin Panel, including duplicate binding prevention.
- README and FIX_NOTES with deployment and limitations.

Not yet complete / not verified:
- Automatic handwriting OCR in Excel Scan Fill.
- Portal's real authenticated account identity verification and strict binding enforcement. The Portal identity endpoint has not been identified; current binding is an admin registry only.
- Full Jelly animation coverage on every native Compose login/Admin screen.
- Android Gradle build, APK generation, and physical-device regression testing.

Validation:
- All local extension JavaScript files passed `node --check`.
- Apps Script `Code.gs` passed Node syntax check after copying to a `.js` filename.
- Local HTML script references were checked; no missing local script references were found.
- No Android SDK/Gradle executable or Gradle wrapper JAR was available, so Android compilation was not performed.

Deployment note:
- Before testing account binding, redeploy `google-apps-script/Code.gs` as the Apps Script Web App and ensure the Android app uses that deployment URL.

## 2026-11-27 Individual Scan repair
- Fixed the underlying `Subject row was not found` path: the scan now resolves the table from the exact student row selected by the teacher instead of selecting the largest writable table elsewhere on the page. Same-origin iframe rows are included.
- Before applying OCR values, the selected row is rechecked by index and row-text fingerprint so a refresh or row switch cannot redirect marks to another student.
- Added an explicit Individual Scan section selector: Auto, Summative, Formative, LPCD, and BCO. The four section-specific OCR and field-mapping paths are available from the same tool.
- Added Bengali subject-label matching and Bengali numeral normalization for numeric Summative/Formative marks. Bengali digits are not mistaken for full-mark annotations.
- Validation completed: all extension JavaScript files pass `node --check`; Apps Script passes `node --check`; manifest JSON files parse; HPRC individual parser compiles with lightweight ML Kit type stubs; edited Compose file reports no Kotlin syntax/parser errors.
- Not verified: Android Gradle build / APK generation and camera/OCR tests on a physical phone. The supplied ZIP does not include the Gradle wrapper JAR and this environment has no Android SDK/Gradle installation.
