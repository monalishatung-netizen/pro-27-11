# Fix: Banglar Shiksha login "Server error" in WebView (works in Chrome)

Changes in MainActivity.kt:
1. Removed the `X-Requested-With: com.bspsms.android` header (WebSettingsCompat.setRequestedWithHeaderOriginAllowList).
2. User-Agent is now Chrome-style (no `wv`, no `Version/4.0`), built from the device's real WebView Chrome version.
3. NO_CACHE_HEADERS (Cache-Control/Pragma/Expires) are no longer sent on page loads.
Applied to all 3 portal WebViews (main, popup, background marksheet).

## v2 (captcha/session mismatch)
Screenshot showed correct captcha (4+9=13) rejected with "Incorrect captcha", then "Server error".
-> likely session cookie mismatch. Added test flags in MainActivity.kt companion:
- PORTAL_USE_PROFILE_API = false  (default WebView cookie store instead of per-user Profile)
- PORTAL_CHROME_STYLE_UA = false  (keep WebView's own UA; fake Chrome UA without sec-ch-ua hints can look suspicious)
X-Requested-With removal and no custom no-cache headers are kept.

## v3 (diagnostic)
Screenshots: captcha correct and rotating, but login shows "Server error" -> the login POST itself fails.
- Added read-only XHR/fetch observer (MainActivity.onPageStarted): when a POST fails, the banner shows
  "Portal Request Failed (diagnostic)" with URL, HTTP status and the first 300 chars of the response.
- Enabled WebView.setWebContentsDebuggingEnabled(true) so chrome://inspect works over USB.

## v4 (Result Ready tool)
Problem: wrong marks, and one extra subject column added per scanned student.
Cause: any non-marks row (remarks/name/etc.) in the Summative table could become a "subject" with a student-specific key;
the exporter then unioned subjects by key, adding a column per student. Body rowspans also shifted mark columns.
Fixes:
- PortalHrpcDomScripts.extractSummativeMarksJs: rowspan-aware body grid; rows with no marks are never subjects; stricter "art" match.
- MarksheetAutomationController: drop subjects without any marks; recompute full marks.
- ResultXlsxExporter.resolveSubjectSchema: only subjects that have marks for at least one student.

## v5 (Result Ready - rewritten from the real marksheet screenshots)  [NOT zipped yet]
Root cause: old parser counted numbers left-to-right and dropped "-" cells, so every mark after an empty
III column moved one column left (Total landed under III). Art/Health use a 2-row layout (SE(10) labels row +
marks row, subject cell rowSpan=2) and were lost.
- PortalHrpcDomScripts.extractSummativeMarksJs rewritten: finds the table titled "Summative Evaluation"
  (never the Formative one), builds a rowspan/colspan grid, maps columns by header (I / II / III / Total / Percentage),
  reads marks by column position (never compacts), uses "SE(10)" / "(50)" label rows only as full marks.
- Reads Class and Section from the page -> StudentSummativeResultRow.className / section.
- ResultXlsxExporter: one sheet per class ("Class I", "Class IV"...), each with its own subject columns;
  positions ranked inside each class.
Tested in Chromium against HTML rebuilt from the screenshots (Class I and Class IV, AB marks, Bengali digits,
2-row header). Kotlin itself could not be compiled in this environment.

## v6 (modern tools + logos + floating windows)  [NOT zipped yet]
- ToolVisuals.kt (new): per-tool gradient palette + GradientLogo/ToolLogo (used in drawer and window title bars).
- FloatingToolWindow.kt (new): draggable title bar, resize grip, minimize-to-bubble, maximize/restore, close, back-to-hub.
  Each tool (and the hub) has its own FloatingWindowState (position/size/mode). Content stays composed when minimized.
- MainActivity.kt: Hub and every Tool now open in a floating window above the portal (Admin panel stays full screen);
  top bar stays "SMS Portal"; Back button acts on the portal while a window is minimized; native tools'
  "Open Portal" minimizes their window; BSP_OPEN_TOOL:<key> lets the hub open any tool in its own window.
- assets/extension: hub.html/css/js redesigned (hero, search, gradient SVG tool logos, locked state, native mode);
  bsp-modern.css shared skin linked from formative/talk/lpcd/excel/bco popups (visual only).
Not compiled here (no Kotlin toolchain): build and send any compiler error.

## v7 (FINAL)
- Automation HUD (Pause/Stop/Dashboard) and portal error banners now also show while a tool window is minimized or
  another window is open; "Open dashboard" restores the tool window. Background WebViews (Layer 0) are untouched,
  so Bulk Marksheet and Result Ready run exactly as before.
- Admin Panel: gradient header with icon stat tiles, rounded search + filter chips, user card with avatar, status pill,
  tinted details box and a collapsible "Manage user" actions section. Logic and buttons are unchanged.
- Everything from v1-v6 is included (login WebView fix, Result Ready parser rewrite + class-wise Excel,
  modern tool hub / logos / floating windows).
Not compiled in the authoring environment (no Kotlin toolchain): if Android Studio reports an error, send it.

## v8 (Result Ready: "Summative Evaluation table not found")
- The first rewrite only accepted a table with a "Subject" header in its first rows; real marksheet markup can differ.
- Extractor now tries, in order: (B) header row anywhere in any table (incl. big single tables / nested layouts),
  (D) rows with known subject names + marks even without a recognisable header (subject column auto-detected),
  (C) text anchor "Summative Evaluation" -> following table, (F) plain rendered TEXT (tab-separated cells) - works
  even when the marksheet is not built from <table>. Works inside iframes and for display:none pages.
- On failure the error now includes diagnostics: tables, summativeText, iframes, sheets, first rows of subject tables.
- Controller: up to 4 re-reads (700 ms apart) when the table is "not found", in case the marksheet is still rendering.

## v9
- Result Ready: a dash ("-", en/em dash), an empty cell or "NA" now reads as 0 (numbers and AB unchanged).
  Blank known-subject rows become 0/0/0/0. Position stays blank (not 0). Applied in JS extractor and Kotlin sanitizer.
- Drawer: tools are now a 2-column grid of logo tiles instead of a vertical list.

## 2026-11-26 development pass

- Preserved the original Excel import, subject auto-detection, and Fill Marks implementation.
- Excel workspace import now retains all original columns; Class / Roll No. / Student Name no longer get collapsed into a name-only sheet.
- Existing Fill Marks maps the subject by its selected header and uses Roll No. first where a Roll No. column is available, falling back to the legacy name match.
- Added a separate Excel-compatible `.xls` export action while retaining CSV export.
- Enabled AndroidX WebView Multi-Profile API when supported and made profile names collision-resistant. The existing shared-cookie clearing fallback remains for WebView versions that do not support Multi-Profile.
- Added Admin-only Portal account binding/unbinding endpoints in Apps Script, duplicate-binding prevention, and Admin Panel controls. The Portal identity is not independently verified; the UI explicitly warns admins to verify the username against the actual Portal. No Portal passwords are stored.
- Validation performed: Node syntax checks for extension JavaScript and Apps Script source. Android Gradle build and device testing were not possible in this environment (no Gradle executable / wrapper JAR / Android SDK).
- Still outstanding for a production-complete release: automatic handwriting OCR in Excel Scan Fill; authoritative Portal identity verification/enforcement (requires a supported Portal identity endpoint); full native Jelly interaction coverage on login/admin Compose screens; Android build and end-to-end device regression tests.

## 2026-11-27 Individual Scan: selected-row detection + four HPRC sections
- Individual Scan now chooses the exact table containing the row the teacher tapped, rather than first choosing the page's largest writable table. This fixes row-index mismatches when multiple sections/tables or same-origin iframes are present.
- Selection is revalidated at fill time using both row index and a row-text fingerprint, preventing marks from being written into a different student row after a table refresh/selection change.
- Formative / Summative / LPCD / BCO page detection now uses the selected table text, page headings, URL and title; existing category-specific parser/mapping paths remain enabled.
- Bengali subject names (বাংলা, ইংরেজি, গণিত, কলা/কর্ম শিক্ষা, স্বাস্থ্য) are recognized by the numeric marks parser.
- Bengali numerals (০–৯) are normalized before mark validation. Bengali digits are no longer incorrectly treated as a printed full-marks token; printed full-mark annotations in parentheses remain excluded.
- Preserved the other app tools and existing project files.
- Validation: archive integrity and JavaScript syntax checks performed. Android Gradle build and physical-device camera/OCR regression tests remain outstanding in this environment.
