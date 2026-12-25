// CI runs Vite preview against this isolated in-memory Express instance.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { test } = require('node:test');
require('./test-env');
const app = require('../src/server');
const { initDb, db } = require('../src/db/connection');

test('shop, decline, retry with a new order, and view the matching audit', async t => {
  await initDb();
  const server = app.listen(5000, '127.0.0.1');
  t.after(() => { server.close(); db.close(); });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const click = name => page.getByRole('button', { name }).click();
  const visible = text => page.getByText(text, { exact: true }).waitFor();
  await page.goto('http://127.0.0.1:4173/');
  await page.getByRole('textbox').fill('Buy wired headphones');
  await click('Find for me');
  await page.getByText(/exceeds maximum spending threshold/).waitFor();
  await click('Start New Search');
  for (const success of [false, true]) {
    await click(/Wireless headphones under/);
    await visible('Wireless Over-Ear Headphones');
    await click(/Continue to Safety/);
    const draft = await page.getByText(/Order Draft ID:/).innerText();
    const id = draft.match(/ORD_[a-f0-9]+/)[0];
    await click(/Approve & Pay/);
    await click(success ? 'Simulate Success' : 'Simulate Failure');
    await visible(success ? 'PAYMENT SUCCESSFUL' : 'PAYMENT FAILED');
    if (!success) {
      await click('New search');
      continue;
    }
    await click('View Complete Audit Trail');
    await visible('ORDER_CONFIRMED');
    assert.equal(await page.getByRole('textbox').inputValue(), id);
    await click('Orders');
    await visible('PAID');
    await visible('PAYMENT FAILED');
  }
  assert.deepEqual(errors, []);
});
