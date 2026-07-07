const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const SERVICE_ROLE_KEY = 'sb_secret_njeFo48MFjQaZSvl-v4Ctg_2j4xcrgf';

async function run() {
  // Check various GoTrue endpoints
  const endpoints = [
    '/auth/v1/health',
    '/auth/v1/status',
  ];

  for (const ep of endpoints) {
    const res = await fetch(`${SUPABASE_URL}${ep}`, {
      headers: {
        'apikey': SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      }
    });
    const text = await res.text();
    console.log(`${ep}: ${res.status}`);
    console.log(`  ${text.substring(0, 200)}`);
  }

  // Try a simple login with wrong password to see error format
  const loginRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
    },
    body: JSON.stringify({
      email: 'nonexistent@example.com',
      password: 'wrong',
    }),
  });
  const loginText = await loginRes.text();
  console.log(`\n/token (wrong creds): ${loginRes.status}`);
  console.log(`  ${loginText.substring(0, 200)}`);
}

run().catch(console.error);
