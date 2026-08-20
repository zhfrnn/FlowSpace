import "server-only"

import { createServiceClient } from "@/lib/supabase/service"

const RESEND_URL = "https://api.resend.com/emails"

interface EmailProps {
  to: string
  subject: string
  html: string
}

export async function sendEmail({ to, subject, html }: EmailProps) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { error: "RESEND_API_KEY not set" }

  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "FlowSpace <onboarding@resend.dev>",
      to,
      subject,
      html,
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    return { error: `Resend ${res.status}: ${detail}` }
  }

  return { ok: true }
}

function layout(body: string) {
  return `
  <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1a1a1a">
    <div style="font-size:20px;font-weight:700;margin-bottom:16px">FlowSpace</div>
    ${body}
    <div style="margin-top:24px;font-size:12px;color:#888;border-top:1px solid #eee;padding-top:12px">
      FlowSpace · Personal Productivity Workspace
    </div>
  </div>`
}

export function welcomeEmail(name: string) {
  return {
    subject: "Selamat datang di FlowSpace!",
    html: layout(`
      <p style="font-size:16px">Halo, <strong>${name}</strong>!</p>
      <p style="font-size:15px;line-height:1.6">
        Terima kasih sudah bergabung dengan FlowSpace. Semoga membantu kamu tetap fokus,
        rapi, dan produktif setiap hari.
      </p>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard"
         style="display:inline-block;margin-top:16px;padding:12px 24px;background:#1a1a1a;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
        Buka Dashboard
      </a>
    `),
  }
}

export function paymentReceiptEmail({ amount, plan }: { amount: string; plan: string }) {
  return {
    subject: "Pembayaran diterima - FlowSpace",
    html: layout(`
      <p style="font-size:16px">Terima kasih atas pembayaran Anda!</p>
      <p style="font-size:15px;line-height:1.6">
        Pembayaran untuk paket <strong>${plan}</strong> sebesar <strong>${amount}</strong>
        telah kami terima. Fitur premium Anda sekarang aktif.
      </p>
    `),
  }
}

export async function sendWelcomeOnce(userId: string, email: string, name: string) {
  const supabase = createServiceClient()

  const { data } = await supabase
    .from("email_logs")
    .upsert(
      { user_id: userId, email_type: "welcome" } as never,
      { onConflict: "user_id,email_type", ignoreDuplicates: true }
    )
    .select("id")

  if (!(data?.length ?? 0)) return { skipped: true }

  const { subject, html } = welcomeEmail(name)
  return sendEmail({ to: email, subject, html })
}