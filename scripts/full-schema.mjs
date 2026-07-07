const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  // Check all columns of auth.users that we inserted vs what currently exists
  const queries = [
    `SELECT column_name, data_type, is_nullable, column_default, is_generated
     FROM information_schema.columns
     WHERE table_schema = 'auth' AND table_name = 'users'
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
    console.log(data);
  }
}

run().catch(console.error);
