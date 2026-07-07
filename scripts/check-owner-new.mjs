const SUPABASE_REF = 'vlsbjnozvlnerxevslun';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT schemaname, tablename, tableowner FROM pg_tables WHERE schemaname = 'auth' AND tablename = 'users'`,
    `SELECT rolname FROM pg_roles WHERE rolname LIKE 'supabase%'`,
    `SELECT current_setting('search_path')`,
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
