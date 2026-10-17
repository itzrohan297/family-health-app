const http = require('http');

function testEndpoint(path, method = 'GET', postData = null) {
  return new Promise((resolve) => {
    const options = {
      hostname: '127.0.0.1',
      port: 8080,
      path: path,
      method: method,
      headers: {
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvY2FsLWZhbWlseS1oZWFsdGgiLCJzdWIiOiJ1c3JfMTAwMDAwMDAtNDAwMC04MDAwLTAwMDAwMDAwMDAwMCIsImVtYWlsIjoicGFuZGV5cm9oYW4xMwA.signature',
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.signature'
      }
    };
    if (postData) {
      options.headers['Content-Type'] = 'application/json';
    }
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        resolve({ path, statusCode: res.statusCode, bodySnippet: body.slice(0, 100) });
      });
    });
    req.on('error', (err) => resolve({ path, statusCode: 0, error: err.message }));
    if (postData) req.write(JSON.stringify(postData));
    req.end();
  });
}

async function runAllEndpointTests() {
  console.log('--- TESTING ALL FASTAPI BACKEND ROUTERS & ENDPOINTS ---');
  const endpoints = [
    { path: '/', method: 'GET' },
    { path: '/auth/v1/health', method: 'GET' },
    { path: '/api/medicines', method: 'GET' },
    { path: '/api/drugs/interactions/check', method: 'POST', body: { medicines: ['Amoxicillin', 'Ibuprofen'] } },
    { path: '/api/timeline', method: 'GET' },
    { path: '/api/metrics', method: 'GET' },
    { path: '/api/emergency/card/generate', method: 'POST', body: { family_member_id: 'mem_1', public_fields: ['name', 'blood_group'] } },
    { path: '/api/ai/chat', method: 'POST', body: { message: 'Hello, what are my active medicines?' } },
    { path: '/api/whatsapp/webhook', method: 'GET' },
  ];

  for (const ep of endpoints) {
    const res = await testEndpoint(ep.path, ep.method, ep.body);
    console.log(`[${res.statusCode}] ${ep.method} ${ep.path} -> ${res.bodySnippet}`);
  }
}

runAllEndpointTests();
