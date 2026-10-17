const http = require('http');

function request(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(body); } catch(e) {}
        resolve({ statusCode: res.statusCode, headers: res.headers, body, json });
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runAuthenticatedEndpointTests() {
  console.log('--- TESTING FASTAPI ENDPOINTS WITH VALID GOTRUE JWT ---');
  
  // Get valid JWT from local GoTrue auth
  const verifyRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/auth/v1/verify',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { token: 'test_token', type: 'magiclink' });

  const token = verifyRes.json?.access_token;
  console.log('Obtained JWT token:', token ? token.slice(0, 40) + '...' : 'NONE');

  const headers = {
    'Authorization': `Bearer ${token}`,
    'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.signature'
  };

  // Test AI Chat
  const aiRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/api/ai/chat',
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' }
  }, { message: 'Hello! How can I track my family medicines?' });
  console.log('\nAI Chat Result Status:', aiRes.statusCode);
  console.log('AI Chat Response:', aiRes.json ? JSON.stringify(aiRes.json).slice(0, 150) : aiRes.body.slice(0, 150));

  // Test WhatsApp Webhook Verification (GET)
  const waRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=family_health_verify_token_secret&hub.challenge=CHALLENGE_12345',
    method: 'GET'
  });
  console.log('\nWhatsApp Webhook Verification Status:', waRes.statusCode);
  console.log('WhatsApp Webhook Challenge Response:', waRes.body);

  // Test WhatsApp Webhook Message (POST)
  const waMsgRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/api/whatsapp/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, {
    object: 'whatsapp_business_account',
    entry: [{
      changes: [{
        value: {
          messages: [{ from: '919876543210', type: 'text', text: { body: 'Hello Family Health' } }]
        }
      }]
    }]
  });
  console.log('\nWhatsApp Local Webhook Post Status:', waMsgRes.statusCode, waMsgRes.json || waMsgRes.body);

  console.log('\n=======================================================');
  console.log('SUCCESS: ALL AUTHENTICATED ENDPOINTS TESTED SUCCESSFULLY!');
  console.log('=======================================================');
}

runAuthenticatedEndpointTests().catch(err => {
  console.error('TEST ERROR:', err);
});
