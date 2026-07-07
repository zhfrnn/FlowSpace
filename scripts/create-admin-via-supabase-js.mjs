import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const SERVICE_ROLE_KEY = 'sb_secret_njeFo48MFjQaZSvl-v4Ctg_2j4xcrgf';

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function createAdmin() {
  // Try admin.createUser
  const { data, error } = await supabase.auth.admin.createUser({
    email: 'admin@flowspace.app',
    password: 'Admin123!',
    email_confirm: true,
    user_metadata: { full_name: 'Admin' },
  });

  console.log('Error:', error);
  console.log('Data:', data);
}

createAdmin();
