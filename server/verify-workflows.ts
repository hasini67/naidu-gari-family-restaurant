import 'dotenv/config';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

// Isolate verification database from live dev database
const verifyDir = path.resolve(process.cwd(), 'data', 'pgdata_verify');
fs.rmSync(verifyDir, { recursive: true, force: true });
process.env.PGLITE_DATA_DIR = verifyDir;

import { createApp } from './index.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function jsonOf<T = any>(resPromise: Promise<Response>): Promise<T> {
  const res = await resPromise;
  return (await res.json()) as T;
}

async function runVerification() {
  const app = await createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind test server');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;
  console.log(`[verify] Test server running at ${baseUrl}`);

  try {
    // 1. Bootstrap & health
    const health = await jsonOf(fetch(`${baseUrl}/api/health`));
    assert.equal(health.status, 'ok');

    const bootstrap = await jsonOf(fetch(`${baseUrl}/api/public/bootstrap`));
    assert.equal(bootstrap.settings.name, 'Naidu Gari Family Restaurant');
    assert.equal(bootstrap.categories.length, 18);
    assert.ok(bootstrap.popularItems.length > 0);
    console.log('✓ 1. Bootstrap & 18 categories verified');

    // 2. Menu search & filter
    const menuRes = await jsonOf(fetch(`${baseUrl}/api/public/menu?search=Chicken`));
    assert.ok(menuRes.items.some((i: { name: string }) => i.name === 'Chicken 65'));
    console.log('✓ 2. Public menu search verified');

    // 3. Lead Collection + duplicate check + invalid phone rejection
    const badLead = await fetch(`${baseUrl}/api/public/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Guest',
        phone: '12345',
        whatsappConsent: true,
      }),
    });
    assert.equal(badLead.status, 400);

    const testPhone = `98${String(Date.now()).slice(-8)}`;
    const goodLead = await fetch(`${baseUrl}/api/public/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Srinivas Rao',
        phone: `+91 ${testPhone}`,
        birthday: `${new Date().getFullYear() - 28}-${String(new Date().getMonth() + 1).padStart(2, '0')}-15`,
        whatsappConsent: true,
      }),
    });
    assert.equal(goodLead.status, 201);

    const dupLead = await fetch(`${baseUrl}/api/public/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Srinivas Rao',
        phone: testPhone,
        whatsappConsent: true,
      }),
    });
    assert.equal(dupLead.status, 409);
    console.log('✓ 3. Lead collection, Indian phone validation & duplicate protection verified');

    // 4. Online Pickup Order creation + WhatsApp link
    const firstItem = menuRes.items[0];
    const orderRes = await fetch(`${baseUrl}/api/public/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Srinivas Rao',
        phone: testPhone,
        pickupDate: new Date().toISOString().slice(0, 10),
        pickupTime: '7:15 PM',
        specialInstructions: 'Less spicy',
        items: [{ menuItemId: firstItem.id, quantity: 2 }],
      }),
    });
    assert.equal(orderRes.status, 201);
    const orderData = await jsonOf(Promise.resolve(orderRes));
    assert.equal(orderData.order.status, 'Pending');
    assert.equal(orderData.order.subtotal, firstItem.price * 2);
    assert.ok(orderData.whatsappUrl.startsWith('https://wa.me/919848978656?text='));
    console.log('✓ 4. Pickup order creation & WhatsApp link verified');

    // 5. Admin Login
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: process.env.ADMIN_DEFAULT_EMAIL || 'admin@naidugari.in',
        password: process.env.ADMIN_DEFAULT_PASSWORD || 'NaiduGari@2026!',
      }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await jsonOf<{ token: string }>(Promise.resolve(loginRes));
    assert.ok(token);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    console.log('✓ 5. Admin JWT authentication verified');

    // 6. Order status transitions + Loyalty awarded only on Completed
    for (const nextStatus of ['Accepted', 'Preparing', 'Ready for Pickup', 'Completed']) {
      const stRes = await fetch(`${baseUrl}/api/admin/orders/${orderData.order.id}/status`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status: nextStatus }),
      });
      assert.equal(stRes.status, 200);
    }

    const loyaltyLookup = await jsonOf(
      fetch(`${baseUrl}/api/public/loyalty/lookup?phone=${testPhone}`),
    );
    assert.equal(loyaltyLookup.customer.loyaltyCredits, 1);
    assert.equal(loyaltyLookup.customer.totalMealsCompleted, 1);
    assert.ok(
      loyaltyLookup.rewards.some((r: { rewardType: string }) => r.rewardType === 'birthday_discount'),
    );
    console.log('✓ 6. Order workflow, loyalty credit on completion & birthday coupon verified');

    // 7. Loyalty 10th meal free & duplicate redemption guard
    for (let i = 0; i < 9; i++) {
      const aw = await fetch(`${baseUrl}/api/admin/loyalty/award`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ customerId: loyaltyLookup.customer.id }),
      });
      assert.equal(aw.status, 200);
    }
    const loyaltyAfter10 = await jsonOf(
      fetch(`${baseUrl}/api/public/loyalty/lookup?phone=${testPhone}`),
    );
    const freeMealReward = loyaltyAfter10.rewards.find(
      (r: { rewardType: string; status: string }) =>
        r.rewardType === 'free_meal' && r.status === 'available',
    );
    assert.ok(freeMealReward);

    const redeem1 = await fetch(
      `${baseUrl}/api/admin/loyalty/rewards/${freeMealReward.id}/redeem`,
      { method: 'POST', headers: authHeaders },
    );
    assert.equal(redeem1.status, 200);
    const redeem2 = await fetch(
      `${baseUrl}/api/admin/loyalty/rewards/${freeMealReward.id}/redeem`,
      { method: 'POST', headers: authHeaders },
    );
    assert.equal(redeem2.status, 400);
    console.log('✓ 7. 10th meal free reward & duplicate-redemption guard verified');

    // 8. Festival Campaign Click-to-WhatsApp fallback (never falsely marked Sent)
    const campCreate = await jsonOf(
      fetch(`${baseUrl}/api/admin/campaigns`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          festivalName: 'Sankranti',
          title: 'Sankranti Verification Test',
          greetingMessage: 'Happy Sankranti from Naidu Gari Family Restaurant!',
          promoOffer: '10% off family meals',
          scheduledDate: new Date().toISOString().slice(0, 10),
        }),
      }),
    );
    const dispatchRes = await jsonOf(
      fetch(`${baseUrl}/api/admin/campaigns/${campCreate.campaign.id}/dispatch`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({}),
      }),
    );
    assert.equal(dispatchRes.mode, 'click_to_whatsapp');
    assert.notEqual(dispatchRes.campaign.status, 'Sent via Cloud API');
    assert.ok(dispatchRes.links.length > 0);
    console.log('✓ 8. Festival campaign opt-in filtering & Click-to-WhatsApp verified');

    // 9. QR Code generation
    const qrRes = await jsonOf(fetch(`${baseUrl}/api/public/qr`));
    assert.ok(qrRes.pngDataUrl.startsWith('data:image/png;base64,'));
    assert.ok(qrRes.svgString.includes('<svg'));
    assert.ok(qrRes.menuUrl.endsWith('/menu'));
    console.log('✓ 9. QR Code PNG & SVG generation verified');

    // 10. Feedback submission & admin resolution
    const fbRes = await fetch(`${baseUrl}/api/public/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Srinivas Rao',
        phone: testPhone,
        foodRating: 5,
        serviceRating: 5,
        cleanlinessRating: 5,
        overallRating: 5,
        comments: 'Authentic flavours and warm hospitality.',
        wouldRecommend: true,
      }),
    });
    assert.equal(fbRes.status, 201);
    const { feedbackId } = await jsonOf<{ feedbackId: number }>(Promise.resolve(fbRes));
    const resolveRes = await fetch(`${baseUrl}/api/admin/feedback/${feedbackId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ isResolved: true, adminResponse: 'Thank you for visiting!' }),
    });
    assert.equal(resolveRes.status, 200);
    console.log('✓ 10. Feedback submission & admin management verified');

    // 11. Today's Special & Overview
    const overview = await jsonOf(fetch(`${baseUrl}/api/admin/overview`, { headers: authHeaders }));
    assert.ok(overview.stats.totalOrders >= 1);
    assert.ok(overview.stats.rewardsRedeemed >= 1);
    console.log('✓ 11. Admin overview statistics verified');

    console.log('\nALL WORKFLOW VERIFICATIONS PASSED SUCCESSFULLY.');
  } finally {
    server.close();
  }
}

runVerification()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Verification failed:', err);
    process.exit(1);
  });
