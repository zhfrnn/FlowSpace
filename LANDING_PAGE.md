# Landing Page FlowSpace

## Overview

Halaman publik di `/` yang menjelaskan FlowSpace kepada user baru. User bisa login atau sign up dari sini. Jika sudah login, proxy redirect ke `/dashboard`.

## File Locations

```
src/components/landing/
├── landing-page.tsx          ← Komponen utama (gabung semua section)
├── landing-nav.tsx           ← Navbar (logo + login/signup buttons)
├── hero-section.tsx          ← Headline + CTA buttons + dashboard preview
├── features-section.tsx      ← 6 kartu fitur
├── social-proof-section.tsx  ← 3 statistik (free, private, PWA)
├── faq-section.tsx           ← 4 FAQ dengan accordion manual
└── cta-section.tsx           ← CTA akhir sebelum footer

src/app/page.tsx              ← Render LandingPage
src/proxy.ts                  ← Routing (landing page public)
src/app/(auth)/login/page.tsx ← Login page (hanya AuthCard)
public/dashboard-preview.png  ← Screenshot dashboard untuk hero section
```

## Section Breakdown

### 1. Landing Nav (`landing-nav.tsx`)
- **Posisi:** Sticky top, backdrop blur
- **Kiri:** Logo (icon variant) + "FlowSpace" text
- **Kanan:** "Login" (ghost button) + "Sign Up" (primary button)
- **Mobile:** Sama (tidak ada hamburger menu)

### 2. Hero Section (`hero-section.tsx`)
- **Headline:** "Organize your work. Build momentum."
- **Subheadline:** "Manage tasks, projects, notes, habits, and focus sessions in one beautiful workspace. Designed for personal productivity."
- **CTA:** "Get Started, it's free" (primary) + "Sign In" (secondary)
- **Dashboard Preview:** Screenshot dengan glassmorphism effect (rounded-2xl, border-white/10, bg-card/50, backdrop-blur-xl, shadow-primary/10)
- **Dekorasi:** Gradient blobs (primary/10 dan primary-light/5)

### 3. Features Section (`features-section.tsx`)
- **Section title:** "Everything you need"
- **Subtitle:** "A complete productivity workspace designed to help you stay focused and organized."
- **Grid:** 3 kolom (desktop), 2 kolom (mobile), 1 kolom (xs)
- **Hover effect:** border-primary-light/30, -translate-y-1, shadow-lg, icon scale 110

| Icon | Title | Description |
|------|-------|-------------|
| `ListTodo` | Task Management | Organize tasks with priorities, due dates, and project links. |
| `FolderKanban` | Project Tracking | Track progress across multiple projects with status updates. |
| `FileText` | Rich Notes | Capture ideas with a powerful note editor and organize by project. |
| `Target` | Habit Building | Build daily & weekly habits with streak tracking and analytics. |
| `Timer` | Focus Sessions | Deep work sessions with timer, goals, and productivity analytics. |
| `Sparkles` | AI Planning | Let AI create your optimal daily schedule based on your tasks. |

### 4. Social Proof Section (`social-proof-section.tsx`)
- **Section title:** "Built for personal use"
- **Subtitle:** "No tracking, no ads, no nonsense."
- **Stats:** 3 kolom (100% Free Forever, Private Your Data, PWA Works Offline)
- **Style:** Gradient background (primary/3), text-centered, large numbers

### 5. FAQ Section (`faq-section.tsx`)
- **Section title:** "Frequently asked questions"
- **Subtitle:** "Everything you need to know about FlowSpace."
- **Accordion:** Manual implementation dengan Framer Motion (AnimatePresence)
- **Questions:** 4 (Is FlowSpace free?, Does it work on mobile?, Is my data private?, Can I use it offline?)

### 6. CTA Section (`cta-section.tsx`)
- **Headline:** "Ready to take control?"
- **Subtitle:** "Start building momentum today. It's free, personal, and private."
- **CTA:** "Start for Free" (primary)
- **Background:** Gradient from primary/5 to transparent

### 7. Footer (inline di `landing-page.tsx`)
- Copyright: "FlowSpace, Personal Productivity Workspace"
- Links: Privacy Policy, Terms of Service (placeholder)

## Design Tokens

- Background: `#0A0A0A` (`bg-background`)
- Card: `#111827` (`bg-card`)
- Border: `#1F2937` (`border-border`)
- Primary: `#22C55E` (`text-primary-light`)
- Text: `#F1F5F9` (`text-text`)
- Text secondary: `#94A3B8` (`text-text-secondary`)

## Routing Changes

### `src/app/page.tsx`
- Before: `redirect("/dashboard")`
- After: `<LandingPage />`

### `src/proxy.ts:36`
- Before: `if (session && (pathname === "/login" || pathname === "/"))`
- After: `if (session && pathname === "/login")`

### `src/app/(auth)/login/page.tsx`
- Before: BrandShowcase + AuthCard (split layout)
- After: Hanya AuthCard (centered)

## Testing

1. Buka `http://localhost:3000` → landing page muncul
2. Klik "Login" → redirect ke `/login`
3. Klik "Sign Up" → redirect ke `/login?mode=signup`
4. Login → redirect ke `/dashboard`
5. Buka `/` lagi → redirect ke `/dashboard` (karena sudah login)
6. Mobile view: landing page responsive
7. FAQ accordion: klik untuk expand/collapse
8. Hover effects: features cards

## Accessibility

- [ ] Semua interactive elements punya focus states
- [ ] FAQ accordion bisa diakses dengan keyboard (Enter/Space)
- [ ] Dashboard image punya alt text yang meaningful
- [ ] Color contrast meet WCAG AA
- [ ] Animations respect prefers-reduced-motion

## Known Improvements

- [x] Dashboard mockup di hero section
- [x] Social proof section (3 statistik)
- [x] FAQ section dengan accordion manual
- [x] Hover effects pada features cards
- [x] Footer links (Privacy Policy, Terms)
- [x] Gradient transitions antar sections
