const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  // Let's check what exactly happens when we query as a user with limited permissions
  // by creating a test function that runs as supabase_auth_admin
  const queries = [
    // Check if the issue is that aud doesn't match
    `SELECT id, email, aud, role FROM auth.users WHERE email = 'admin@flowspace.app'`,
    
    // Check what GoTrue sees for the user count
    `SELECT count(*) FROM auth.users`,
    
    // Check if there's a trigger or constraint blocking things  
    `SELECT t.tgname, t.tgenabled, t.tgtype::int
     FROM pg_trigger t
     JOIN pg_class c ON c.oid = t.tgrelid
     WHERE c.relname = 'users' AND c.relnamespace = 'auth'::regnamespace
     ORDER BY t.tgname`,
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
    console.log(`[${res.status}] ${data.substring(0, 500)}`);
    console.log('---');
  }
}

run().catch(console.error);
