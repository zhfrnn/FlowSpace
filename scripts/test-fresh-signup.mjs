const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const ANON_KEY = 'sb_publishable_LaO90_5rZsByAnfedH_mmw_6ny02qVV';

async function run() {
  // Try signup with a unique email
  const email = `test-${Date.now()}@example.com`;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': ANON_KEY,
    },
    body: JSON.stringify({
      email,
      password: 'TestPass123!',
      data: { full_name: 'Test User' },
    }),
  });

  const text = await res.text();
  console.log('Signup status:', res.status);
  console.log('Response:', text);

  if (res.ok) {
    // Try logging in immediately
    const loginRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': ANON_KEY,
      },
      body: JSON.stringify({
        email,
        password: 'TestPass123!',
      }),
    });
    const loginText = await loginRes.text();
    console.log('\nLogin status:', loginRes.status);
    console.log('Login response:', loginText.substring(0, 300));
  }
}

run().catch(console.error);
