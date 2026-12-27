const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/lib/auth-links.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function load(platform) {
  const exports = {};
  vm.runInNewContext(code, {
    exports, URLSearchParams,
    require(name) {
      if (name === 'react-native') return { Platform: { OS: platform } };
      if (name === 'expo-linking') return { createURL(route, { queryParams }) {
        return `http://localhost:8081/${route}?${new URLSearchParams(queryParams)}`;
      } };
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exports;
}
const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../app.json'), 'utf8'));
assert.equal(config.expo.scheme, 'mobile', 'Native callback scheme must match app config');
for (const platform of ['android', 'ios']) {
  const auth = load(platform);
  assert.equal(auth.getAuthRedirectUrl('google'), 'mobile://auth/callback');
  for (const intent of ['signup', 'recovery']) {
    const redirect = auth.getAuthRedirectUrl(intent);
    assert.equal(redirect, `mobile://auth/callback?intent=${intent}`);
    assert.equal(auth.parseAuthLink(redirect).intent, intent);
  }
  assert.equal(auth.parseAuthLink('mobile://auth/callback?code=sample-pkce-code').code, 'sample-pkce-code');
  assert.equal(auth.parseAuthLink('mobile://auth/callback#error_description=Access+denied').error, 'Access denied');
}
assert.equal(load('web').getAuthRedirectUrl('google'), 'http://localhost:8081/auth/callback?intent=google');
console.log('Auth callback regression checks passed for Android, iOS and web.');
