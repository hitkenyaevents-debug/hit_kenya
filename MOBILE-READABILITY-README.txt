HIT KENYA — Owner + Staff mobile readability / Owner PWA polish

Merge assets/, owner/ and staff/ into the existing GitHub repository, replacing matching files only. Do not delete other files. This patch assumes the earlier secure owner/staff portal and Google/MFA recovery updates are installed; it does not replace authentication or API code, database or public homepage.

All 29 staff department entry routes plus owner and staff login/overview pages use the normal device viewport. Phones get two summary cards per row, one department card per row; wider tablets and landscape get two department columns. The full navigation drawer is available via the menu button. Existing record tables retain all columns and can be swiped sideways. Laptop layout stays as before.

Owner PWA keeps the same manifest ID, start URL and owner-only scope, icons and no private record caching. Service worker is network-only for owner navigation. No staff PWA installation is added; staff use their employee portal. Existing installed owner apps should pick up updated pages and worker on next online launch; if stale, close/reopen and refresh the portal in Chrome. No need to uninstall or change credentials.

Tests: Chromium simulated layouts 360x800, 390x844, 412x915, 800x390, 1366x768, using actual portal markup and JS with mock auth and records. Verified page width, cards, sidebar and table scrolling. Live GitHub, actual device and OAuth login not tested. No database changes.
