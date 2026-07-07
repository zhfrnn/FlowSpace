const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `INSERT INTO auth.instances (id, uuid, raw_base_config, created_at, updated_at)
     VALUES (
       '00000000-0000-0000-0000-000000000000',
       '00000000-0000-0000-0000-000000000000',
       '{"gotrue":{"host":"https://jyxqrmkejyenldwbtzkn.supabase.co/auth/v1"}}',
       now(),
       now()
     )
     ON CONFLICT (id) DO NOTHING
     RETURNING id`,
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
    console.log(`[${res.status}] ${data}`);
  }
}

run().catch(console.error);
