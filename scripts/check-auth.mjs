const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const SERVICE_ROLE_KEY = 'sb_secret_njeFo48MFjQaZSvl-v4Ctg_2j4xcrgf';

async function checkAuthHealth() {
  // Check GoTrue health
  const healthRes = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
    headers: { 'apikey': SERVICE_ROLE_KEY }
  });
  console.log('Health status:', healthRes.status);
  const healthText = await healthRes.text();
  console.log('Health:', healthText);

  // Try to list users (admin API)
  const listRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    }
  });
  console.log('\nList users status:', listRes.status);
  const listText = await listRes.text();
  console.log('Users:', listText.substring(0, 500));
}

checkAuthHealth().catch(console.error);
