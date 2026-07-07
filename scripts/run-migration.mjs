import { readFileSync } from 'fs';
import { resolve } from 'path';

const SUPABASE_REF = 'vlsbjnozvlnerxevslun';
const TOKEN = process.env.SUPABASE_PAT;
const SQL_FILE = resolve('supabase/migrations/00001_initial_schema.sql');

async function runMigration() {
  const sql = readFileSync(SQL_FILE, 'utf-8');

  console.log('Executing migration SQL...');

  const res = await fetch(
    `https://api.supabase.com/v1/projects/${SUPABASE_REF}/database/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({ query: sql }),
    }
  );

  const data = await res.text();
  if (res.status >= 400) {
    console.error(`ERROR [${res.status}]: ${data}`);
  } else {
    console.log(`OK [${res.status}]`);
    console.log('Migration complete!');
  }
}

runMigration().catch(console.error);
