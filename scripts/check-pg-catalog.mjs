const SUPABASE_REF = 'vlsbjnozvlnerxevslun';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT has_schema_privilege('supabase_auth_admin', 'pg_catalog', 'USAGE')`,
    `SELECT has_table_privilege('supabase_auth_admin', 'pg_catalog.pg_class', 'SELECT')`,
    `SELECT has_table_privilege('supabase_auth_admin', 'pg_catalog.pg_attribute', 'SELECT')`,
    `SELECT has_table_privilege('supabase_auth_admin', 'pg_catalog.pg_type', 'SELECT')`,
    
    // Try querying as a regular query to see if GoTrue can access the data
    `SET ROLE supabase_auth_admin; SELECT id, email FROM auth.users; RESET ROLE`,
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
    console.log(`[${res.status}] ${data.substring(0, 300)}`);
  }
}

run().catch(console.error);
