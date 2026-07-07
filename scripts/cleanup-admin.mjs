const SUPABASE_REF = 'vlsbjnozvlnerxevslun';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  // Delete the SQL-created admin user
  const sql = `
    DELETE FROM public.profiles WHERE id IN (
      SELECT id FROM auth.users WHERE email = 'admin@flowspace.app'
    );
    DELETE FROM auth.identities WHERE user_id IN (
      SELECT id FROM auth.users WHERE email = 'admin@flowspace.app'
    );
    DELETE FROM auth.users WHERE email = 'admin@flowspace.app';
  `;

  const res = await fetch(
    `https://api.supabase.com/v1/projects/${SUPABASE_REF}/database/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({ query: sql }),
    }
  );
  const data = await res.text();
  console.log('Status:', res.status);
  console.log('Response:', data);
}

run().catch(console.error);
