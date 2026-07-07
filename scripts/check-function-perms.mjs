const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT has_function_privilege('supabase_auth_admin', 'public.create_profile_for_user()', 'EXECUTE')`,
    
    `SELECT p.proname, p.proowner::regrole
     FROM pg_proc p
     JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public' AND p.proname = 'create_profile_for_user'`,
  ];

  for (const query of queries) {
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
    console.log(`${query}: ${data}`);
  }
}

run().catch(console.error);
