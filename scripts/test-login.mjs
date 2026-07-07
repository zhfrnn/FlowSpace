import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://jyxqrmkejyenldwbtzkn.supabase.co';
const ANON_KEY = 'sb_publishable_LaO90_5rZsByAnfedH_mmw_6ny02qVV';

const supabase = createClient(SUPABASE_URL, ANON_KEY);

async function testLogin() {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'admin@flowspace.app',
    password: 'Admin123!',
  });

  console.log('Error:', error);
  console.log('Data:', data ? { user: data.user?.email, session: !!data.session } : null);
}

testLogin();
