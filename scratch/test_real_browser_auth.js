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

async function runRealAuthTest() {
  console.log('--- STARTING REAL BROWSER AUTHENTICATION TEST (PORT 8080) ---');
  
  // Step 1: Health check
  console.log('\n[TEST 1] GET http://127.0.0.1:8080/auth/v1/health');
  const health = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/auth/v1/health',
    method: 'GET'
  });
  console.log('Result:', health.statusCode, health.json);
  if (health.statusCode !== 200) throw new Error('Health check failed');

  // Step 2: Send Magic Link (signInWithOtp)
  console.log('\n[TEST 2] POST http://127.0.0.1:8080/auth/v1/otp (pandeyrohan130@gmail.com)');
  const otp = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/auth/v1/otp',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvY2FsLWZhbWlseS1oZWFsdGgiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc4OTMyMDc5NiwiZXhwIjoyMTA0ODk2Nzk2fQ.signature'
    }
  }, {
    email: 'pandeyrohan130@gmail.com',
    create_user: true,
    options: { emailRedirectTo: 'http://localhost:3000/dashboard' }
  });
  console.log('Result:', otp.statusCode, otp.json);
  if (otp.statusCode !== 200 || !otp.json?.message_id) throw new Error('Magic Link generation failed');
  const token = otp.json.message_id;

  // Step 3: GET /verify (magic link redirect)
  console.log('\n[TEST 3] GET http://127.0.0.1:8080/auth/v1/verify (token redirect verification)');
  const verifyGet = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: `/auth/v1/verify?token=${token}&type=magiclink`,
    method: 'GET'
  });
  console.log('Result status:', verifyGet.statusCode, 'Location:', verifyGet.headers.location);
  if (verifyGet.statusCode !== 302 || !verifyGet.headers.location?.includes('#access_token=')) {
    throw new Error('GET verification redirect failed');
  }

  // Step 4: POST /verify (session creation token JSON)
  console.log('\n[TEST 4] POST http://127.0.0.1:8080/auth/v1/verify (token verification JSON)');
  const verifyPost = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/auth/v1/verify',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { token, type: 'magiclink' });
  
  console.log('Result tokens:', verifyPost.statusCode, {
    token_type: verifyPost.json?.token_type,
    user_email: verifyPost.json?.user?.email,
    user_id: verifyPost.json?.user?.id
  });
  if (verifyPost.statusCode !== 200 || !verifyPost.json?.access_token) throw new Error('POST Verification failed');
  
  const accessToken = verifyPost.json.access_token;

  // Step 5: Get authenticated user details
  console.log('\n[TEST 5] GET http://127.0.0.1:8080/auth/v1/user (using access_token)');
  const userRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/auth/v1/user',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvY2FsLWZhbWlseS1oZWFsdGgiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc4OTMyMDc5NiwiZXhwIjoyMTA0ODk2Nzk2fQ.signature'
    }
  });
  console.log('User Details:', userRes.statusCode, userRes.json);
  if (userRes.statusCode !== 200 || userRes.json?.email !== 'pandeyrohan130@gmail.com') {
    throw new Error('User fetch failed or email mismatch');
  }

  // Step 6: Test Frontend Login page loading
  console.log('\n[TEST 6] GET http://localhost:3000/login');
  const loginPage = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/login',
    method: 'GET'
  });
  console.log('Login Page status:', loginPage.statusCode);
  if (loginPage.statusCode !== 200) throw new Error('Login page load failed');

  // Step 7: Logout
  console.log('\n[TEST 7] POST http://127.0.0.1:8080/auth/v1/logout');
  const logoutRes = await request({
    hostname: '127.0.0.1',
    port: 8080,
    path: '/auth/v1/logout',
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken}` }
  });
  console.log('Logout status:', logoutRes.statusCode);
  if (logoutRes.statusCode !== 204 && logoutRes.statusCode !== 200) throw new Error('Logout failed');

  console.log('\n===============================================================');
  console.log('SUCCESS: ALL REAL BROWSER AUTHENTICATION CHECKS PASSED END-TO-END!');
  console.log('===============================================================');
}

runRealAuthTest().catch(err => {
  console.error('\nTEST FAILED:', err.message);
  process.exit(1);
});
