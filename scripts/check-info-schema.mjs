const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT has_schema_privilege('supabase_auth_admin', 'information_schema', 'USAGE')`,
    
    `SELECT has_table_privilege('supabase_auth_admin', 'information_schema.columns', 'SELECT')`,
    
    `SELECT has_schema_privilege('supabase_auth_admin', 'pg_catalog', 'USAGE')`,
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
