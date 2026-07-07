const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const SERVICE_ROLE_KEY = 'sb_secret_njeFo48MFjQaZSvl-v4Ctg_2j4xcrgf';

async function createAdmin() {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      email: 'admin@flowspace.app',
      password: 'Admin123!',
      email_confirm: true,
      user_metadata: { full_name: 'Admin' },
    }),
  });

  const data = await response.text();
  console.log('Status:', response.status);
  console.log('Response:', data);

  if (response.ok) {
    const { id } = JSON.parse(data);
    // Insert profile via Data API
    const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify({
        id,
        display_name: 'Admin',
      }),
    });
    console.log('Profile status:', profileRes.status);
    const profileData = await profileRes.text();
    console.log('Profile response:', profileData);
  }
}

createAdmin().catch(console.error);
