const SUPABASE_REF = 'jyxqrmkejyenldwbtzkn';
const TOKEN = process.env.SUPABASE_PAT;

async function run() {
  // Try inserting as supabase_auth_admin
  const sql = `
    SET ROLE supabase_auth_admin;

    INSERT INTO auth.users (
      instance_id, id, aud, role, email,
      encrypted_password, email_confirmed_at,
      confirmation_sent_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      is_sso_user, is_anonymous
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'test-role@example.com',
      '$2b$10$FDv0kHri7w7m1SI84OlXGu.OVFTmKHGEdxW1KgncbcDhlR/Q4KWci',
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Test Role"}',
      now(),
      now(),
      false,
      false
    );

    RESET ROLE;
  `;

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
  console.log('Status:', res.status);
  console.log('Response:', data);
}

run().catch(console.error);
