const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('production CSP blocks inline scripts/styles and framing', () => {
  const headers = JSON.parse(read('vercel.json')).headers.find(x => x.source === '/(.*)').headers;
  const csp = headers.find(x => x.key === 'Content-Security-Policy').value;
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /style-src 'self' https:\/\/fonts\.googleapis\.com/);
  for (const name of ['index.html', 'services/business/index.html', 'services/equipment/index.html', 'services/home/index.html']) {
    assert.doesNotMatch(read(name), /\sstyle\s*=|<style\b/i, name);
  }
});
test('public vulnerability contact has a valid future expiry and canonical URL', () => {
  const txt = read('.well-known/security.txt');
  assert.match(txt, /^Contact: mailto:[^\s@]+@israbyte\.net$/m);
  assert.match(txt, /^Canonical: https:\/\/israbyte\.net\/\.well-known\/security\.txt$/m);
  const expiry = Date.parse(txt.match(/^Expires: (.+)$/m)[1]);
  assert.ok(Number.isFinite(expiry) && expiry > Date.now(), 'renew security.txt before expiry');
  assert.ok(expiry - Date.now() <= 366 * 86400_000);
});
