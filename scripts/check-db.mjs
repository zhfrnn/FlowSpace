const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  // Query the actual users in the database
  const res = await fetch(
    `https://api.supabase.com/v1/projects/${SUPABASE_REF}/database/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({
        query: `SELECT id, email, email_confirmed_at FROM auth.users LIMIT 10`
      }),
    }
  );

  const data = await res.text();
  console.log('Status:', res.status);
  console.log('Response:', data);

  // Also check GoTrue error
  if (res.ok) {
    const res2 = await fetch(
      `https://api.supabase.com/v1/projects/${SUPABASE_REF}/database/query`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TOKEN}`,
        },
        body: JSON.stringify({
          query: `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'auth' AND table_name = 'users' ORDER BY ordinal_position`
        }),
      }
    );
    const data2 = await res2.text();
    console.log('\n--- Auth users schema ---');
    console.log(data2);
  }
}

run().catch(console.error);
