const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const SERVICE_ROLE_KEY = 'sb_secret_njeFo48MFjQaZSvl-v4Ctg_2j4xcrgf';

async function run() {
  const endpoints = [
    // Try getting a single user by ID
    ['GET', '/auth/v1/admin/users/cdbade07-70cf-485c-9af0-bf45703cbe75'],
    
    // Try getting user by email  
    ['GET', '/auth/v1/admin/users?filter=email:eq:admin@flowspace.app'],
    
    // Check token with different grant types
    ['POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: 'dummy' }],
  ];

  for (const [method, path, body] of endpoints) {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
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
