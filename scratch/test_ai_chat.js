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

async function testAiChat() {
  console.log('--- TESTING REAL OLLAMA AI CHAT INFERENCE ---');

  const verifyRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/auth/v1/verify',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { token: 'test_token', type: 'magiclink' });

  const token = verifyRes.json?.access_token;

  const aiRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/api/ai/chat',
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.signature',
      'Content-Type': 'application/json'
    }
  }, {
    family_member_id: 'mem_1',
    message: 'What general advice do you have for keeping track of daily family medications?'
  });

  console.log('AI Chat Status:', aiRes.statusCode);
  console.log('AI Chat Result:', JSON.stringify(aiRes.json, null, 2));
}

testAiChat().catch(console.error);
