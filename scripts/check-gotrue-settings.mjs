const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const SERVICE_ROLE_KEY = 'sb_secret_njeFo48MFjQaZSvl-v4Ctg_2j4xcrgf';

async function run() {
  // Try getting settings
  const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    }
  });
  console.log('Settings Status:', res.status);
  const text = await res.text();
  console.log('Response:', text.substring(0, 500));
}

run().catch(console.error);
