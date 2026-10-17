const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'http://localhost:8080';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvY2FsLWZhbWlseS1oZWFsdGgiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc4OTMyMDc5NiwiZXhwIjoyMTA0ODk2Nzk2fQ.signature';

async function runClientTests() {
  console.log('--- Initializing Supabase JavaScript Client ---');
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  console.log('\n--- Test 1: Sign in with valid email & password ---');
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: 'pandeyrohan130@gmail.com',
    password: 'FamilyHealth@2026',
  });

  if (signInError) {
    console.error('Sign in failed:', signInError);
    process.exit(1);
  }

  console.log('[PASS] Signed in successfully:');
  console.log('  User ID:', signInData.user.id);
  console.log('  Email:', signInData.user.email);
  console.log('  Token exists:', !!signInData.session?.access_token);

  console.log('\n--- Test 2: Get active user session ---');
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    console.error('Session retrieval failed:', sessionError);
    process.exit(1);
  }
  console.log('[PASS] Active session verified for:', sessionData.session.user.email);

  console.log('\n--- Test 3: Sign in with invalid password ---');
  const { data: badData, error: badError } = await supabase.auth.signInWithPassword({
    email: 'pandeyrohan130@gmail.com',
    password: 'wrong_password_test',
  });
  if (!badError) {
    console.error('Expected bad login to fail, but it succeeded:', badData);
    process.exit(1);
  }
  console.log('[PASS] Invalid password rejected as expected:', badError.message);

  console.log('\n--- Test 4: Sign up a new user via Supabase Client ---');
  const testNewEmail = `client_user_${Date.now()}@familyhealth.test`;
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: testNewEmail,
    password: 'NewUserPassword!789',
    options: {
      data: {
        full_name: 'Test Client Member'
      }
    }
  });

  if (signUpError) {
    console.error('Sign up failed:', signUpError);
    process.exit(1);
  }
  console.log('[PASS] Sign up succeeded:');
  console.log('  New User ID:', signUpData.user?.id);
  console.log('  New User Email:', signUpData.user?.email);

  console.log('\n--- Test 5: Sign in with the newly created user ---');
  const { data: newLoginData, error: newLoginError } = await supabase.auth.signInWithPassword({
    email: testNewEmail,
    password: 'NewUserPassword!789'
  });

  if (newLoginError) {
    console.error('Login with new user failed:', newLoginError);
    process.exit(1);
  }
  console.log('[PASS] New user successfully signed in:', newLoginData.user.email);

  console.log('\n--- Test 6: Sign out via Supabase Client ---');
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) {
    console.error('Sign out failed:', signOutError);
    process.exit(1);
  }
  console.log('[PASS] Signed out successfully.');

  console.log('\n======================================================');
  console.log('[SUCCESS] ALL CLIENT INTEGRATION TESTS PASSED 100%!');
  console.log('======================================================');
}

runClientTests().catch((err) => {
  console.error('Unexpected error in client test:', err);
  process.exit(1);
});
