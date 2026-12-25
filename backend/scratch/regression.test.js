const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
require('./test-env');
const app = require('../src/server');
const { initDb, db, get, run } = require('../src/db/connection');

let server;
before(async () => {
  await initDb();
  server = await new Promise((resolve, reject) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
    s.on('error', reject);
  });
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await new Promise((resolve, reject) => db.close(err => err ? reject(err) : resolve()));
});

async function post(path, body = {}) {
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'HTTP ' + response.status);
  return data;
}
const stock = async () => (await get("SELECT stock FROM products WHERE id='P001'")).stock;
const status = async id => (await get('SELECT status FROM orders WHERE id=?', [id])).status;
async function checkout() {
  const { order } = await post('orders', { productId: 'P001', quantity: 1 });
  await post('orders/' + order.orderId + '/approve');
  const { paymentInfo } = await post('payments/create', { orderId: order.orderId });
  return { orderId: order.orderId, razorpayOrderId: paymentInfo.razorpayOrderId,
    razorpayPaymentId: 'pay_' + order.orderId, razorpaySignature: 'MOCK_SUCCESS_SIGNATURE' };
}
for (const [message, expected] of [
  ['Wireless headphones under ₹2000', 'P001'],
  ['Mechanical gaming keyboard', 'P005'],
  ['Watch under ₹2,000', 'P004'],
  ['Earbuds under Rs. 1,500', 'P002'],
]) {
  test(message, async () => {
    const reply = await post('agent/chat', { message });
    assert.equal(reply.product?.id, expected);
    assert.equal(reply.action, 'RECOMMEND_PRODUCT');
  });
}

test('do not substitute earbuds when headphones exceed the budget', async () => {
  assert.equal((await post('agent/chat', { message: 'Buy headphones under ₹1300' })).action, 'NO_MATCH');
});
test('a negated purchase request does not create a draft', async () => {
  const reply = await post('agent/chat', { message: 'Show me headphones, do not buy' });
  assert.equal(reply.action, 'RECOMMEND_PRODUCT');
});
test('an unsupported item cannot create an unrelated order', async () => {
  const reply = await post('agent/chat', { message: 'Buy a laptop under ₹2,000' });
  assert.equal(reply.action, 'NO_MATCH');
  assert.equal(reply.orderId, undefined);
});
test('the spending cap blocks a wired headphone draft', async () => {
  const reply = await post('agent/chat', { message: 'Buy wired headphones' });
  assert.equal(reply.action, 'ORDER_BLOCKED');
  assert.match(reply.error, /spending threshold/);
});
test('a pending draft cannot initiate payment before approval', async () => {
  const { order } = await post('orders', { productId: 'P002' });
  await assert.rejects(post('payments/create', { orderId: order.orderId }), /APPROVED/);
  assert.equal(await status(order.orderId), 'APPROVAL_REQUIRED');
});
test('invalid item quantities are rejected', async () => {
  for (const quantity of [0, -1, 0.5, null, '1']) {
    await assert.rejects(post('orders', { productId: 'P001', quantity }), /quantity/i);
  }
});
test('failed simulation leaves inventory intact and persists failure', async () => {
  const payment = await checkout();
  const before = await stock();
  const result = await post('payments/verify', { ...payment, razorpaySignature: 'INVALID_SIGNATURE_MOCK' });
  assert.equal(result.success, false);
  assert.equal(await status(payment.orderId), 'PAYMENT_FAILED');
  assert.equal(await stock(), before);
});
test('only the associated pending checkout can complete', async () => {
  const payment = await checkout();
  await assert.rejects(post('payments/verify', { ...payment, razorpayOrderId: 'unrelated' }), /pending|match/i);
  assert.equal(await status(payment.orderId), 'PAYMENT_PENDING');
});
test('two confirmations decrement stock once and a paid order cannot be cancelled', async () => {
  const payment = await checkout();
  const before = await stock();
  const results = await Promise.allSettled([post('payments/verify', payment), post('payments/verify', payment)]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(await stock(), before - 1);
  await assert.rejects(post('orders/' + payment.orderId + '/reject'), /state|cancel|reject/i);
  assert.equal(await status(payment.orderId), 'PAID');
});
test('recent orders include the actual item and the selected order has its own audit', async () => {
  const { orderId } = await checkout();
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const { orders } = await (await fetch(base + '/orders')).json();
  assert.equal(orders[0].id, orderId);
  assert.equal(orders[0].items[0].product_name, 'Wireless Over-Ear Headphones');
  const { logs } = await (await fetch(base + '/audit/order/' + orderId)).json();
  assert.ok(logs.length > 0 && logs.every(log => log.order_id === orderId));
});
test('stock exhaustion rolls the entire confirmation back', async () => {
  const payment = await checkout();
  await run("UPDATE products SET stock=0 WHERE id='P001'");
  await assert.rejects(post('payments/verify', payment), /stock/i);
  assert.equal(await status(payment.orderId), 'PAYMENT_PENDING');
  assert.equal((await get('SELECT status FROM payment_transactions WHERE order_id=?', [payment.orderId])).status, 'PENDING');
});
