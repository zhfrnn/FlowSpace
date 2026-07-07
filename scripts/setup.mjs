import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = "https://jyxqrmkejyenldwbtzkn.supabase.co"
const SERVICE_KEY = "sb_secret_njeFo48MFjQaZSvl-v4Ctg_2j4xcrgf"

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function main() {
  console.log("Membuat admin user via Supabase JS client...")

  const { data, error } = await supabase.auth.admin.createUser({
    email: "admin@flowspace.app",
    password: "Admin123!",
    email_confirm: true,
    user_metadata: { full_name: "Admin" },
  })

  if (error) {
    console.error("Gagal:", JSON.stringify(error, null, 2))
    process.exit(1)
  }

  console.log("✅ Admin user berhasil dibuat!")
  console.log(`   Email:    admin@flowspace.app`)
  console.log(`   Password: Admin123!`)
  console.log(`   User ID:  ${data.user.id}`)
}

main().catch(console.error)
