# Israbyte IT — security policy

Report security problems privately to pasha@israbyte.net or through GitHub private vulnerability reporting when available. Do not include passwords, tokens, session cookies or client data in public issues.

- Production is static-only. `editor/` and `api/` are confined to admin-preview; never merge that branch wholesale into main.
- Vercel Authentication (Standard Protection) protects Preview; the production custom domain remains public. The administrative API also requires server-side key/session authentication, exact environment/branch, JSON and same-origin requests; writes only selected files in content-review.
- Production CSP disallows inline JavaScript, arbitrary network requests, framing and form submission; same-origin scripts and stylesheets, Google Fonts and local/data images are permitted. Production forbids inline CSS attributes and style blocks; animations use direct CSSOM property updates. HSTS and other response headers are configured in vercel.json. Do not loosen them for visual changes. Admin preview needs same-origin iframe/connect; editor itself cannot be framed.
- Quote form opens WhatsApp only after user interaction; no server-side submission or named fields. Do not include sensitive data in a quote.
- Use MFA, least-privileged expiring repository-specific fine-grained tokens; secret scanning and push protection. Keep server variables scope restricted to admin-preview. Never commit secrets, post them in chat or log them. On suspected exposure, revoke and rotate, investigate history and logs, redeploy and verify.
- Use the protected main PR workflow, validate preview, check release. Rollback via Vercel then reconcile main via protected Git workflow. DNS and email records are independent; never alter mail records for website deployment.
- The public code repository does not expose server environment values. Its visibility and a preview access wall are not a substitute for API checks. No external penetration test or guarantee of complete security is claimed.

See [admin security and configuration](docs/admin-setup.md), [deployment and recovery](docs/deployment.md), [testing](docs/testing.md), [remaining tasks](docs/admin-roadmap.md).

Public vulnerability contact: `/.well-known/security.txt` (RFC 9116). Review the contact and renew the Expires date before 2027-12-01; update the file on production/review through the normal PR workflow.
