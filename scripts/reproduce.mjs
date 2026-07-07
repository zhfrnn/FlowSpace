const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  // Try to find the actual PostgreSQL error by reproducing what GoTrue does
  const queries = [
    // Query that GoTrue might use for schema introspection
    `SELECT column_name, data_type, is_nullable, ordinal_position FROM information_schema.columns WHERE table_schema = 'auth' AND table_name = 'users' ORDER BY ordinal_position`,
    
    // Query to find user by email
    `SELECT id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, raw_app_meta_data, created_at, updated_at, last_sign_in_at, is_sso_user, is_anonymous, confirmed_at, phone, phone_confirmed_at FROM auth.users WHERE email = 'admin@flowspace.app'`,
    
    // Check auth schema permissions again
    `SELECT has_table_privilege(current_user, 'auth.users', 'SELECT,INSERT,UPDATE')`,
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
    console.log(`[${res.status}] ${data.substring(0, 300)}`);
    console.log('---');
  }
}

run().catch(console.error);
