const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT column_name, data_type, is_nullable, column_default 
     FROM information_schema.columns 
     WHERE table_schema = 'auth' AND table_name = 'instances' 
     ORDER BY ordinal_position`,
    `SELECT * FROM auth.instances`,
    `SELECT * FROM auth.sessions WHERE user_id = 'cdbade07-70cf-485c-9af0-bf45703cbe75'`,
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
    console.log(`[${res.status}] ${data.substring(0, 400)}`);
    console.log('---');
  }
}

run().catch(console.error);
