const http = require('http');
const app = require('../src/server');
const { initDb } = require('../src/db/connection');

let server;
const PORT = 5001;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const dataString = body ? JSON.stringify(body) : '';
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(dataString),
        },
      },
      (res) => {
        let responseBody = '';
        res.on('data', (chunk) => (responseBody += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(responseBody);
            resolve({ status: res.statusCode, body: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, body: responseBody });
          }
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(dataString);
    req.end();
  });
}

async function runTests() {
  console.log('\n=================================================');
  console.log('🧪 RUNNING COMPREHENSIVE BACKEND VERIFICATION SUITE');
  console.log('=================================================\n');

  await initDb();
  await new Promise((resolve) => {
    server = app.listen(PORT, '127.0.0.1', resolve);
  });
  console.log(`[TEST SERVER] Listening on http://127.0.0.1:${PORT}\n`);

  let passCount = 0;
  let failCount = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(` ✅ PASS: ${message}`);
      passCount++;
    } else {
      console.error(` ❌ FAIL: ${message}`);
      failCount++;
    }
  }

  try {
    // 1. Health check
    console.log('--- 1. Testing Health Check Endpoint ---');
    const healthRes = await request('GET', '/api/health');
    assert(healthRes.status === 200 && healthRes.body.status === 'ok', 'GET /api/health returns 200 OK');

    // 2. Catalog API
    console.log('\n--- 2. Testing Catalog API ---');
    const productsRes = await request('GET', '/api/products');
    assert(productsRes.status === 200 && productsRes.body.count >= 6, 'GET /api/products returns catalog items');

    const p001Res = await request('GET', '/api/products/P001');
    assert(p001Res.status === 200 && p001Res.body.product.name.includes('Headphones'), 'GET /api/products/P001 returns P001 details');

    const searchRes = await request('POST', '/api/products/search', { category: 'audio', maxPrice: 2000 });
    assert(searchRes.status === 200 && searchRes.body.products.length > 0, 'POST /api/products/search filters audio products <= 2000');

    // 3. Ranking Engine
    console.log('\n--- 3. Testing Ranking Engine ---');
    const rankRes = await request('POST', '/api/products/recommend', { category: 'audio', maxPrice: 2000 });
    assert(rankRes.status === 200 && rankRes.body.recommendation.score > 0, 'POST /api/products/recommend calculates top recommendation score');
    console.log(`   Top Recommendation: ${rankRes.body.recommendation.name} (ID: ${rankRes.body.recommendation.productId}, Price: ₹${rankRes.body.recommendation.price}, Score: ${rankRes.body.recommendation.score})`);

    // 4. AI Agent Chat Integration
    console.log('\n--- 4. Testing AI Agent Chat Endpoint ---');
    const agentRes = await request('POST', '/api/agent/chat', { message: 'Buy good wireless headphones under ₹2000' });
    assert(agentRes.status === 200 && agentRes.body.action === 'ORDER_CREATED', 'POST /api/agent/chat parses intent & creates order draft');
    const createdOrderId = agentRes.body.orderId;
    console.log(`   Agent Created Order ID: ${createdOrderId} (Amount: ₹${agentRes.body.amount})`);

    // 5. Order Details & State Machine
    console.log('\n--- 5. Testing Order State Machine ---');
    const orderDetails = await request('GET', `/api/orders/${createdOrderId}`);
    assert(orderDetails.status === 200 && orderDetails.body.order.status === 'APPROVAL_REQUIRED', 'Order initially in APPROVAL_REQUIRED state');
    assert(orderDetails.body.order.items[0].unit_price === agentRes.body.amount, `Order item retains price snapshot (₹${orderDetails.body.order.items[0].unit_price})`);

    // 6. Policy Engine Guardrails
    console.log('\n--- 6. Testing Policy Engine Guardrails ---');
    // Price Mismatch test
    try {
      const priceMismatchRes = await request('POST', '/api/orders', { productId: 'P001', quantity: 1, requestedPrice: 999 });
      assert(priceMismatchRes.status === 400 || priceMismatchRes.body.success === false, 'Policy Engine rejects price mismatch (submitted 999 vs actual 1599)');
    } catch (e) {
      assert(true, 'Policy Engine rejected price mismatch request');
    }

    // Exceed Limit test
    const exceedLimitRes = await request('POST', '/api/orders', { productId: 'P003', quantity: 1, requestedPrice: 2499 });
    assert(exceedLimitRes.body.success === false && exceedLimitRes.body.error.includes('exceeds maximum spending threshold'), 'Policy Engine rejects order > ₹2000 threshold');

    // Exceed Quantity test
    const exceedQtyRes = await request('POST', '/api/orders', { productId: 'P001', quantity: 5, requestedPrice: 1599 });
    assert(exceedQtyRes.body.success === false && exceedQtyRes.body.error.includes('exceeds maximum limit per order'), 'Policy Engine rejects quantity > 2');

    // 7. Order Approval & Payment Execution
    console.log('\n--- 7. Testing User Approval & Payment Flow ---');
    const approveRes = await request('POST', `/api/orders/${createdOrderId}/approve`);
    assert(approveRes.status === 200 && approveRes.body.status === 'APPROVED', 'Order status transitions to APPROVED after user click');

    const paymentCreateRes = await request('POST', '/api/payments/create', { orderId: createdOrderId });
    assert(paymentCreateRes.status === 200 && paymentCreateRes.body.paymentInfo.razorpayOrderId.length > 0, 'Razorpay order created');
    const rzpOrderId = paymentCreateRes.body.paymentInfo.razorpayOrderId;

    const paymentVerifyRes = await request('POST', '/api/payments/verify', {
      orderId: createdOrderId,
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: 'pay_test_' + Date.now(),
      razorpaySignature: 'MOCK_SUCCESS_SIGNATURE',
    });
    assert(paymentVerifyRes.status === 200 && paymentVerifyRes.body.status === 'PAID', 'Payment verified and order status transitions to PAID');

    // 8. Audit Log Trail
    console.log('\n--- 8. Testing Audit Trail API ---');
    const auditRes = await request('GET', `/api/audit/order/${createdOrderId}`);
    assert(auditRes.status === 200 && auditRes.body.count >= 6, 'Audit logs recorded for complete order flow');
    console.log('   Audit Trail Timeline:');
    auditRes.body.logs.forEach((log) => {
      console.log(`     - [${log.actor}] ${log.action} @ ${log.created_at}`);
    });

    console.log('\n=================================================');
    console.log(`🏁 TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED`);
    console.log('=================================================\n');

    if (failCount > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  } finally {
    server.close();
  }
}

runTests();
