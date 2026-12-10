HIT KENYA — OWNER PERMISSIONS CENTRE: FRONTEND UPDATE ONLY

LIVE BACKEND STATUS (10 December 2026)
The Supabase project hit-kenya-backend now has migration add_owner_permissions_centre installed. DO NOT run the previous permissions-centre.sql again. This ZIP deliberately excludes it. The four public permissions RPC signatures remain compatible with the existing frontend patch. The deployed implementation uses private, privileged functions and public invoker wrappers, existing owner MFA checks, verified customer sessions, and a private RLS-protected grant table.

INSTALLATION — use a current copy of the GitHub repository
1. Download the current repository ZIP from https://github.com/hitkenyaevents-debug/hit_kenya and extract it. Back it up. Extract this update separately.
2. Open a terminal in this update folder. Run:
   py install_permissions.py "C:\path\to\hit_kenya-main"
   (On systems without py, use python3.)
3. Review the dry run. It should show only these paths:
   owner/index.html
   assets/workforce/api.js
   assets/owner-permissions/centre.js
   assets/owner-permissions/centre.css
4. Run the same command with --apply, then commit/upload ONLY those four website files into their corresponding locations in the existing GitHub repository. Do not replace the whole repository. If the installer reports an incompatibility, stop and retain the backup.
5. Open https://hitkenyaevents-debug.github.io/hit_kenya/owner/ and sign in with your existing owner account and MFA. Open User & Permissions. Search a verified non-owner test account. Do not use the owner account as the employee/customer test target.

VERIFICATION STATUS
- Migration applied successfully; four authenticated-only public RPCs installed.
- New grant table has RLS enabled; anon/authenticated direct read denied; authenticated insert/update denied.
- Unauthenticated permission check returns false; owner-only lookup, grant write and own-grant reads reject absent session.
- Existing owner count 1, department count 30; no grants created during checks.
- Existing workforce assignment/revoke APIs are reused. Actual browser owner login, successful writes with test accounts, and customer access restrictions on the existing customer endpoints remain unverified.
- Security advisor reported informational RLS-without-policies notices on private RPC-only tables and warned leaked password protection is disabled. No unrelated Auth settings changed.

CUSTOMER PERMISSION ENFORCEMENT IS NOT YET ENABLED
The centre records grants but does not yet enforce them on the existing customer dashboards. This is deliberately non-disruptive. Existing customer/business APIs must be integrated with grant checks and existing record ownership and approval rules before the owner can reliably deny live customer access. Existing hk_accounts and hk_business APIs use distinct identifiers. Mapping:
Canonical grant | hk_accounts.types.id | hk_business.types.id
foundation | foundation | foundation
tours | tours | tours
cars | cars | cars
marketplace | vendors | vendors
properties | stays | properties
venues | venues | venues
creators | creators | creators
organisers | organisers | events
customers | ordinary customer (not business type) | ordinary customer (not business type)
Grant flags are generic and do not bypass existing business approvals, payments or other restrictions. No customer policy was replaced. The UI explicitly warns that customer enforcement is pending.

ROLLBACK
Restore the two modified original files from the backup and remove the two added owner-permissions assets. Do not remove the live backend schema or existing records without reviewing dependencies.
