const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const ANON_KEY = 'sb_publishable_LaO90_5rZsByAnfedH_mmw_6ny02qVV';

async function testSignUp() {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': ANON_KEY,
    },
    body: JSON.stringify({
      email: 'test-user@example.com',
      password: 'TestPass123!',
      data: { full_name: 'Test User' },
    }),
  });

  const data = await res.text();
  console.log('Signup status:', res.status);
  console.log('Response:', data);
}

testSignUp().catch(console.error);
