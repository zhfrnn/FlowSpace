const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'auth' AND table_name LIKE '%config%'`,
    
    `SELECT version FROM auth.schema_migrations ORDER BY version DESC LIMIT 5`,
    
    `SELECT count(*) as migration_count FROM auth.schema_migrations`,
    
    `SELECT pg_is_in_recovery()`,
    
    `SELECT count(*) FROM pg_locks WHERE granted = false AND NOT pid = pg_backend_pid()`,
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
    console.log(`Query: ${query.substring(0, 100)}...`);
    console.log(`Response: ${data}`);
    console.log('---');
  }
}

run().catch(console.error);
