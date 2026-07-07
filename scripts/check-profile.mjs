const SUPABASE_REF = 'vlsbjnozvlnerxevslun';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const res = await fetch(
    `https://api.supabase.com/v1/projects/${SUPABASE_REF}/database/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({
        query: `SELECT id, display_name FROM public.profiles WHERE id = '995576d9-6f38-446f-91f0-16bfadccbade'`
      }),
    }
  );
  const data = await res.text();
  console.log('Status:', res.status);
  console.log('Response:', data);
}

run().catch(console.error);
