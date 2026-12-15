# Editor preview (no privileged backend)

The editor is isolated in the `editor-preview` branch. It has no login, credentials, database, connection to the GitHub write API, or automatic deployment ability. It is a local draft tool, not a production admin endpoint.

- Select HE/RU/EN and the content category. All text keys except language direction are editable.
- Draft changes persist in localStorage on this preview origin; the editor iframe receives a validated dictionary via same-origin postMessage. External links and form sending are disabled in the iframe.
- Download the JSON draft, or export/copy the generated `assets/content.js`. The GitHub link points to the **design-preview** branch and only opens the existing authenticated GitHub editor. No automatic commit or publishing.
- Validated drafts may be provided to the assistant to synchronize static Hebrew fallbacks, metadata, and source files before committing. The direct content.js export updates runtime translated content only; static Hebrew and SEO metadata should be synchronized during review.
- A separate authorization review is required before connecting a real administrative backend to repository writes. Do not store passwords, PATs, GitHub App private keys or customer details in localStorage or frontend JavaScript.
