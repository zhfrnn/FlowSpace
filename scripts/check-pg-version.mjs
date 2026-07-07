const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const queries = [
    `SELECT version()`,
    `SELECT current_setting('server_version_num')::int / 10000 as major_ver`,
    `SELECT extname, extversion FROM pg_extension WHERE extname LIKE '%pgroonga%' OR extname LIKE '%pg_search%'`,
    `SELECT oid, datname, datdba::regrole FROM pg_database WHERE datname = current_database()`,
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
    console.log(`[${res.status}] ${data.substring(0, 300)}`);
  }
}

run().catch(console.error);
