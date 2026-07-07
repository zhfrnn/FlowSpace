const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT has_table_privilege('supabase_auth_admin', 'public.profiles', 'SELECT,INSERT,UPDATE,DELETE')`,
    
    `SELECT has_schema_privilege('supabase_auth_admin', 'public', 'USAGE')`,
    
    `SELECT schemaname, tablename, tableowner
     FROM pg_tables
     WHERE tablename = 'profiles' AND schemaname = 'public'`,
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
