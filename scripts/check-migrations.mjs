const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT * FROM auth.schema_migrations ORDER BY version`,
    
    `SELECT EXISTS (SELECT 1 FROM auth.schema_migrations WHERE version = '20250326000000')`,
    
    `SELECT column_name, data_type, is_nullable 
     FROM information_schema.columns 
     WHERE table_schema = 'auth' AND table_name = 'users' 
     AND column_name IN ('confirmed_at', 'email_change_token_current', 'email_change_confirm_status', 'is_anonymous', 'is_sso_user', 'deleted_at')
     ORDER BY ordinal_position`,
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
