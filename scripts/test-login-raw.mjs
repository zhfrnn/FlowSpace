const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const ANON_KEY = 'sb_publishable_LaO90_5rZsByAnfedH_mmw_6ny02qVV';

async function run() {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': ANON_KEY,
    },
    body: JSON.stringify({
      email: 'admin@flowspace.app',
      password: 'Admin123!',
    }),
  });

  const text = await res.text();
  console.log('Status:', res.status);
  console.log('Response:', text);
}

run().catch(console.error);
