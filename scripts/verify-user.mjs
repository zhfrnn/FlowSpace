const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const query = `
    SELECT u.id, u.email, u.email_confirmed_at, u.raw_user_meta_data,
           i.provider, i.provider_id, i.identity_data,
           p.id as profile_id, p.display_name
    FROM auth.users u
    LEFT JOIN auth.identities i ON i.user_id = u.id
    LEFT JOIN public.profiles p ON p.id = u.id
    WHERE u.email = 'admin@flowspace.app'
  `;

  const res = await fetch(
    `https://api.supabase.com/v1/projects/${SUPABASE_REF}/database/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({ query }),
    }
  );

  const data = await res.text();
  console.log('Status:', res.status);
  console.log('Response:', JSON.stringify(JSON.parse(data), null, 2));
}

run().catch(console.error);
