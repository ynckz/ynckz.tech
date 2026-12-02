// Run with: node tests/copy-controls.test.js
// Exercise the inline copy handler without a browser or third-party packages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const template = fs.readFileSync('layouts/index.shtml', 'utf8');
const code = template.split('<script>')[1].split('// камуфляж:')[0];

async function run(writeText) {
  const display = { textContent: '0x123...abc' };
  const status = { textContent: '' };
  const classes = [];
  let handler;
  const button = {
    dataset: { copy: '0x123456789abc' },
    querySelector: () => display,
    addEventListener: (type, fn) => { assert.equal(type, 'click'); handler = fn; },
  };
  const timers = new Map();
  let nextTimer = 0;
  const document = {
    querySelector: () => status,
    querySelectorAll: () => [button],
    documentElement: { classList: { add: name => classes.push(name) } },
  };
  vm.runInNewContext(code, {
    document, navigator: writeText ? { clipboard: { writeText } } : {},
    setTimeout: fn => { const id = ++nextTimer; timers.set(id, fn); return id; },
    clearTimeout: id => timers.delete(id),
  });
  assert.deepEqual(classes, ['js']);
  return { display, status, handler, timers };
}

(async () => {
  let copied;
  const ok = await run(async text => { copied = text; });
  await ok.handler();
  assert.equal(copied, '0x123456789abc');
  assert.equal(ok.display.textContent, 'copied!');
  assert.equal(ok.status.textContent, 'Copied to clipboard.');
  await ok.handler();
  assert.equal(ok.timers.size, 1, 'repeated clicks cancel the old reset');
  [...ok.timers.values()][0]();
  assert.equal(ok.display.textContent, '0x123...abc');

  for (const write of [null, async () => { throw new Error('denied'); }]) {
    const fail = await run(write);
    await fail.handler();
    assert.equal(fail.display.textContent, '0x123...abc');
    assert.match(fail.status.textContent, /Select and copy manually: 0x123456789abc/);
  }
  console.log('copy controls: success, retry, unavailable and rejected clipboard OK');
})().catch(error => { console.error(error); process.exitCode = 1; });
