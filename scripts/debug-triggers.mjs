const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT column_name, is_generated, generation_expression
     FROM information_schema.columns
     WHERE table_schema = 'auth' AND table_name = 'users'
     AND is_generated = 'ALWAYS'
     ORDER BY ordinal_position`,
    
    `SELECT pg_get_functiondef(oid)
     FROM pg_proc
     WHERE proname = 'create_profile_for_user'`,

    `SELECT tgname, tgrelid::regclass, tgenabled
     FROM pg_trigger
     WHERE tgrelid::regclass::text = 'auth.users'`,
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
    console.log(`Response: ${data}`);
    console.log('---');
  }
}

run().catch(console.error);
