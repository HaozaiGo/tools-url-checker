const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const context = vm.createContext({URL, document: {addEventListener() {}}});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8'), context);
test('schemes and host ports are distinguished', () => {
  for (const [input, expected] of [
    ['mailto:user@example.test', 'mailto:user@example.test'],
    ['localhost:3000/path', 'https://localhost:3000/path'],
    ['example.test:8080/a', 'https://example.test:8080/a'],
    ['//example.test/a', 'https://example.test/a'],
    ['https://[::1]/', 'https://[::1]/'],
  ]) assert.equal(context.parseURL(input).href, expected);
});
test('invalid host and port are rejected', () => {
  for (const input of ['https://', 'https://exa mple.test', 'https://example.test:99999']) assert.throws(() => context.parseURL(input));
});
