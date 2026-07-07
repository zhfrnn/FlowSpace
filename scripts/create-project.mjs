const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  const body = {
    organization_id: 'noptapcvgqohhpvsogvp',
    name: 'flowspace',
    region: 'ap-southeast-1',
    db_pass: '5d45cb66f065f58b00d1bb79069dbb17',
  };

  const res = await fetch('https://api.supabase.com/v1/projects', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${TOKEN}`,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  console.log('Status:', res.status);
  console.log(JSON.stringify(data, null, 2));
}

run().catch(console.error);
