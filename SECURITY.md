# Israbyte IT – security

- Production is a static-only site. Editor and API remain on the protected admin-preview branch. Do not copy admin credentials, API or editor files to main.
- Vercel Authentication (Standard Protection) protects preview deployments; the custom production domain remains public. Keep the two admin environment variables scoped to admin-preview only.
- Production CSP restricts JavaScript to same-origin, disallows framing, plugins, network requests and form submissions. Inline CSS is needed for existing animations. Google Fonts stylesheet/fonts and embedded JPEG images are allowed.
- The quote form opens WhatsApp only after user interaction; it has no server-side submission and no named fields. Do not include credentials or sensitive data in a quote description.
- Use GitHub MFA, least-privileged repository-specific fine-grained tokens with expiry, Secret Scanning and Push Protection where available. Review production changes before merging. Keep admin credentials confidential, rotate after suspected exposure.
- Rollback: use Vercel Instant Rollback to the previous ready deployment, then reconcile main via GitHub. DNS and email records are independent and must not be changed.

Report security problems to pasha@israbyte.net. Do not include passwords or tokens.
