const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    // Check if supabase_auth_admin has proper schema permissions
    `SELECT has_schema_privilege('supabase_auth_admin', 'auth', 'USAGE') as has_auth_usage;
     SELECT has_table_privilege('supabase_auth_admin', 'auth.users', 'SELECT,INSERT,UPDATE,DELETE') as has_users_access;
     SELECT has_table_privilege('supabase_auth_admin', 'auth.identities', 'SELECT,INSERT,UPDATE,DELETE') as has_identities_access;`,
    
    // Check if there are any broken triggers
    `SELECT tgname, tgenabled, tgrelid::regclass
     FROM pg_trigger
     WHERE tgrelid::regclass::text LIKE 'auth.%'
     AND tgenabled = 'D'`,
    
    // Check GoTrue schema tables
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'auth' ORDER BY table_name`,
    
    // Check search_path for supabase_auth_admin
    `SELECT rolname, rolconfig FROM pg_roles WHERE rolname = 'supabase_auth_admin'`,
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
    console.log(`Query: ${query.substring(0, 80)}...`);
    console.log(`Status: ${res.status}`);
    console.log(`Response: ${data}`);
    console.log('---');
  }
}

run().catch(console.error);
