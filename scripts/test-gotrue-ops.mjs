const SUPABASE_URL = 'https://vlsbjnozvlnerxevslun.supabase.co';
const ANON_KEY = 'sb_publishable_YEQqPVbJ54FA4BBzFg6bVQ_7_OilTyS';

async function run() {
  // Try magic link (OTP) - this might work since it just sends an email
  console.log('=== Testing OTP ===');
  const otpRes = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': ANON_KEY,
    },
    body: JSON.stringify({
      email: 'admin@flowspace.app',
      should_create_user: false,
    }),
  });
  const otpText = await otpRes.text();
  console.log(`Status: ${otpRes.status}`);
  console.log(`Response: ${otpText.substring(0, 300)}`);
  console.log('');

  // Try admin user creation via GoTrue (not direct SQL)
  console.log('=== Testing Admin GoTrue User Create ===');
  const adminRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsc2Jqbm96dmxuZXJ4ZXZzbHVuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTg4NjY2MCwiZXhwIjoyMDk3NDYyNjYwfQ.TNdISBPcW74n25woZPaoI06_gOREGUOkrLdjHJvJbWk',
      'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsc2Jqbm96dmxuZXJ4ZXZzbHVuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTg4NjY2MCwiZXhwIjoyMDk3NDYyNjYwfQ.TNdISBPcW74n25woZPaoI06_gOREGUOkrLdjHJvJbWk',
    },
    body: JSON.stringify({
      email: 'admin2@flowspace.app',
      password: 'Admin123!',
      email_confirm: true,
    }),
  });
  const adminText = await adminRes.text();
  console.log(`Status: ${adminRes.status}`);
  console.log(`Response: ${adminText.substring(0, 300)}`);
}

run().catch(console.error);
