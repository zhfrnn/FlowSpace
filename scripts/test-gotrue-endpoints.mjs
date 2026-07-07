const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const ANON_KEY = 'sb_publishable_LaO90_5rZsByAnfedH_mmw_6ny02qVV';

async function run() {
  // Try different GoTrue endpoints that might not hit the database
  const endpoints = [
    // Get settings (no auth needed, and might not query database)
    ['GET', '/auth/v1/settings', null],
    
    // Check if anonymous users can be created (probably hits database)
    ['POST', '/auth/v1/signup', {
      email: 'anon-test-' + Date.now() + '@example.com',
      password: 'TestPass123!',
    }],
    
    // Check OTP
    ['POST', '/auth/v1/otp', {
      email: 'otp-test@example.com',
    }],
  ];

  for (const [method, path, body] of endpoints) {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'apikey': ANON_KEY,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    console.log(`${method} ${path}: ${res.status}`);
    console.log(`  ${text.substring(0, 300)}`);
    console.log('');
  }
}

run().catch(console.error);
