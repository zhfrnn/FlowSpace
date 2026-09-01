# FlowSpace — System Overview & Product Analysis

> A comprehensive AI-powered personal productivity platform that unifies task management, academic tracking, habit building, focus sessions, and intelligent scheduling into a single beautiful workspace.

**Version:** 1.0  
**Stack:** Next.js 16, Supabase, Groq AI, Tailwind CSS, PWA  
**Status:** Live at [flowspace-id.vercel.app](https://flowspace-id.vercel.app)  
**Last Updated:** August 2026

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Core Features (16 Modules)](#2-core-features-16-modules)
3. [What Makes FlowSpace Special](#3-what-makes-flowspace-special)
4. [Technical Architecture](#4-technical-architecture)
5. [Competitive Analysis](#5-competitive-analysis)
6. [Database Schema](#6-database-schema)
7. [Subscription Model Proposal](#7-subscription-model-proposal)
8. [Code Highlights](#8-code-highlights)

---

## 1. Executive Summary

FlowSpace is a **personal productivity platform** designed for students and professionals who need more than a simple task manager. It combines 16 interconnected modules into a single workspace, powered by context-aware AI that understands the user's actual data — not generic advice.

### The Problem

Most productivity tools solve one problem well:
- **Todoist** → tasks only
- **Notion** → notes and docs
- **Forest** → focus timer
- **Google Calendar** → scheduling
- **UniWiki / Studocu** → academic resources

None of them **connect** these pieces. A student still needs 4-5 apps to manage their academic life. FlowSpace replaces all of them.

### The Solution

One app. One workspace. Everything connected.

```
Tasks ←→ Projects ←→ Notes
  ↓
Habits ←→ Focus Sessions ←→ Gamification (XP, Levels, Achievements)
  ↓
Academic: Subjects → Assignments → Exams → Study Goals → Study Sessions → Analytics
  ↓
AI: Context-aware Planner + Chat Assistant
  ↓
Dashboard: Unified view of ALL data
```

### Target Users

- **Primary:** Indonesian university/college students managing academics + personal productivity
- **Secondary:** High school students preparing for university entrance exams (UTBK)
- **Tertiary:** Young professionals seeking a beautiful, all-in-one productivity system

---

## 2. Core Features (16 Modules)

### A. Task Management

Full CRUD task system with priorities, statuses, due dates, and project linking.

```typescript
// Task priority enum (from database migration)
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'done');

-- Tasks table with 10 columns
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority task_priority DEFAULT 'medium',
  status task_status DEFAULT 'todo',
  due_date DATE,
  end_time TIME,
  color TEXT,
  tags TEXT[] DEFAULT '{}',
  position INTEGER DEFAULT 0,
  project_id UUID REFERENCES projects(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Key capabilities:**
- Priority system: urgent > high > medium > low
- Status workflow: todo → in_progress → done
- Due dates with datetime-local inputs
- Color coding and tags
- Project linking
- Position-based ordering (drag to reorder)

---

### B. Project Tracking

Projects group related tasks with status tracking and progress visualization.

```typescript
CREATE TYPE project_status AS ENUM ('active', 'completed', 'archived');

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#8B5CF6',
  status project_status DEFAULT 'active',
  deadline DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Dashboard integration:** Projects appear on the dashboard with progress bars calculated from linked tasks completion rate.

---

### C. Rich Notes

Note editor with project linking and archive capability.

- Rich text editing
- Filterable by project
- Archive support
- Linked to projects

---

### D. Habit Building + Gamification

The most feature-rich module. Combines habit tracking with a complete gamification system.

#### Habit Tracking

```typescript
CREATE TYPE habit_frequency AS ENUM ('daily', 'weekly');

CREATE TABLE habits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#8B5CF6',
  frequency habit_frequency DEFAULT 'daily',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE habit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  habit_id UUID REFERENCES habits(id) ON DELETE CASCADE NOT NULL,
  completed_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(habit_id, completed_date)
);
```

**Features:**
- Daily/weekly frequency
- Streak tracking (consecutive completions)
- 30-day heatmap (GitHub-style)
- Weekly completion chart
- Performance status: on-track (≥80%), at-risk (≥50%), off-track (<50%)

#### Gamification System

```typescript
// XP rewards for every action
export const XP_REWARDS = {
  HABIT_COMPLETION: 10,    // +10 XP per habit completed
  TASK_COMPLETION: 15,     // +15 XP per task done
  FOCUS_SESSION: 20,       // +20 XP per focus session
  STREAK_BONUS_PER_DAY: 2, // +2 XP per streak day
} as const

// 10 level thresholds (cumulative XP)
export const LEVEL_THRESHOLDS = [
  0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500
]
```

**8 Achievements:**
| Achievement | Requirement |
|-------------|------------|
| First Step | Complete your first habit |
| Getting Started | 3-day streak on any habit |
| Week Warrior | 7-day streak on any habit |
| Perfect Week | Complete every habit for 7 days |
| Monthly Master | 30-day streak on any habit |
| Dedicated | Active every day for 30 days |
| All In | Complete all habits in a single day |
| Rising Star | Reach Level 5 |

**Level titles:** Novice → Apprentice → Scholar → Expert → Master → Sage → Legend → Mythic → Transcendent

---

### E. Focus Timer (Pomodoro)

A beautiful circular timer with multiple durations and completion sound.

```typescript
const DURATIONS = [15, 25, 30, 45, 60]

// Web Audio API chime — zero dependencies, zero files
function playCompletionSound() {
  audioCtx = new AudioContext()
  const notes = [523.25, 659.25, 783.99] // C5 → E5 → G5
  notes.forEach((freq, i) => {
    const osc = audioCtx!.createOscillator()
    const gain = audioCtx!.createGain()
    osc.connect(gain)
    gain.connect(audioCtx!.destination)
    osc.frequency.value = freq
    osc.type = "sine"
    gain.gain.setValueAtTime(0.3, audioCtx!.currentTime + i * 0.2)
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx!.currentTime + i * 0.2 + 0.5)
    osc.start(audioCtx!.currentTime + i * 0.2)
    osc.stop(audioCtx!.currentTime + i * 0.2 + 0.5)
  })
}
```

**Key features:**
- 5 duration options (15/25/30/45/60 minutes)
- Start / Pause / Resume / Stop
- Circular SVG progress ring
- Web Audio API completion chime (no external files)
- Session persistence (survives page refresh)
- XP reward: 20 XP per completed session

---

### F. Calendar

Full calendar view showing tasks and exams with day-view sidebar.

- Monthly calendar grid
- Tasks displayed on their due dates
- Exams displayed on exam dates
- Day view with task sidebar for adding tasks to specific days

---

### G. AI Day Planner

**The flagship feature.** An AI-powered daily scheduling system that considers ALL user data.

#### How It Works

1. User selects items to schedule: tasks, exams, assignments, study goals
2. AI (Groq GPT-OSS-120B) receives a structured prompt with indexed items
3. AI generates a 3-block schedule: Morning (09:00-12:00), Afternoon (13:00-17:00), Evening (19:00-22:00)
4. Each block contains items with estimated duration and reasoning
5. Plan is saved to `daily_plans` table as JSONB

```typescript
// The AI system prompt (simplified)
const systemPrompt = `You are a professional productivity planner. Create a detailed daily schedule.

Time blocks:
- Morning (09:00 – 12:00) — best for high-priority deep work
- Afternoon (13:00 – 17:00) — good for medium-priority tasks
- Evening (19:00 – 22:00) — light tasks, review, planning

Rules:
1. Put urgent/high priority tasks in Morning if possible
2. Distribute tasks evenly across blocks
3. Respect due dates — items due sooner get priority
4. Estimate realistic duration in minutes for each item
5. Schedule study/review sessions before upcoming exams
6. Exams within 3 days get highest priority
7. Consider readiness_level: "low" needs more study time
8. Assignments with due dates should be scheduled before deadline
9. Study goals should be spread across the day

CRITICAL: Use exact 0-based indices. Do NOT make up IDs.

Respond with this exact JSON structure:
{
  "schedule": [
    { "block": "Morning", "items": [{ "index": 0, "estimatedMinutes": 60, "note": "..." }], "reasoning": "..." },
    { "block": "Afternoon", "items": [...], "reasoning": "..." },
    { "block": "Evening", "items": [...], "reasoning": "..." }
  ]
}`
```

#### Index System

Items are numbered in a flat array for the AI to reference:
- Tasks: indices `[0, taskCount)`
- Exams: indices `[taskCount, taskCount + examCount)`
- Assignments: indices `[taskCount + examCount, taskCount + examCount + assignmentCount)`
- Goals: indices `[taskCount + examCount + assignmentCount, ...)`

The system resolves indices back to real IDs after AI response:

```typescript
// Tasks
if (idx < tasks.length) {
  items.push({ taskId: tasks[idx].id, ... })
  continue
}
// Exams (prefixed)
const examOffset = tasks.length
if (idx >= examOffset && idx < examOffset + exams.length) {
  items.push({ taskId: `exam:${exams[idx - examOffset].id}`, ... })
  continue
}
// Assignments (prefixed)
const assignmentOffset = examOffset + exams.length
if (idx >= assignmentOffset && idx < assignmentOffset + assignments.length) {
  items.push({ taskId: `assignment:${assignments[idx - assignmentOffset].id}`, ... })
  continue
}
// Goals (prefixed)
const goalOffset = assignmentOffset + assignments.length
if (idx >= goalOffset && idx < goalOffset + goals.length) {
  items.push({ taskId: `goal:${goals[idx - goalOffset].id}`, ... })
  continue
}
```

#### Data Persistence

```typescript
// Saved to daily_plans table
interface DailyPlanData {
  selectedIds: string[]      // Items user selected
  aiSchedule: AIBlock[] | null  // AI-generated schedule
  completedIds: string[]     // Items marked complete
}

// Upsert on (user_id, plan_date)
await supabase
  .from("daily_plans")
  .upsert(row, { onConflict: "user_id,plan_date" })
```

---

### H. AI Chat (Command Center)

A context-aware chat assistant that knows the user's actual data.

```typescript
function buildSystemPrompt(ctx: UserContext): string {
  return `You are FlowSpace AI, a helpful productivity assistant. The user's workspace:

- Active tasks: ${ctx.activeTasks}
- Focus time today: ${ctx.focusMinutesToday}m
- Habit streak: ${ctx.habitStreak} days
- Upcoming deadlines: ${ctx.upcomingDeadlines}

User's tasks:
${taskList}

Rules:
1. When asked which task is more important, answer SPECIFICALLY by naming actual tasks
2. Never claim you don't know the user's tasks — they are listed above
3. Keep replies concise (2-3 sentences). Be encouraging and practical.
4. If the task list is empty, suggest what to do next.`
}
```

**Quick Actions:**
- Plan My Day → navigates to `/ai-planner`
- Focus Session → navigates to `/focus`
- Review Tasks → navigates to `/tasks`
- Analytics → navigates to `/dashboard`

**Suggested Prompts:** "What's my schedule?", "Overdue tasks?", "Focus summary?"

**Technical:** Groq GPT-OSS-120B, temperature 0.5, max_tokens 500, 30s timeout

---

### I. Academic Module (FULL)

A complete academic management system — the ONLY productivity app with this.

#### Data Model

```sql
-- 6 tables, deeply interconnected
CREATE TABLE subjects (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#8B5CF6'
);

CREATE TABLE assignments (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  subject_id UUID REFERENCES subjects(id),
  title TEXT NOT NULL,
  weight TEXT,
  priority task_priority DEFAULT 'medium',
  status assignment_status DEFAULT 'todo',
  due_date TIMESTAMPTZ,
  points NUMERIC
);

CREATE TABLE exams (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  subject_id UUID REFERENCES subjects(id),
  title TEXT NOT NULL,
  exam_date TIMESTAMPTZ NOT NULL,
  score NUMERIC,
  target_score NUMERIC,
  readiness_level readiness_level DEFAULT 'low',
  notes TEXT
);

CREATE TABLE study_goals (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  title TEXT NOT NULL,
  description TEXT,
  target_date DATE,
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  target_minutes INTEGER,
  subject_id UUID REFERENCES subjects(id),
  category study_goal_category DEFAULT 'study'
);

CREATE TABLE study_sessions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  subject_id UUID REFERENCES subjects(id),
  goal_id UUID REFERENCES study_goals(id),
  duration_minutes INTEGER,
  notes TEXT,
  is_completed BOOLEAN DEFAULT FALSE,
  started_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE daily_reviews (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  review_date DATE NOT NULL,
  mood_score INTEGER CHECK (mood_score >= 1 AND mood_score <= 5),
  note TEXT,
  tasks_completed INTEGER DEFAULT 0,
  focus_minutes INTEGER DEFAULT 0,
  UNIQUE(user_id, review_date)
);
```

#### Data Flow

```
Subject
  ├── Assignments (with priority, due dates, weight)
  ├── Exams (with target score, readiness, actual score)
  ├── Study Goals (with progress, target minutes)
  └── Study Sessions (linked to subject + goal)
        ↓
Daily Reviews (mood, task count, focus minutes)
        ↓
Analytics (risk score, heatmap, charts, breakdowns)
```

---

### J. Academic Analytics

A rich analytics dashboard with 7 visualization types.

#### KPI Cards (4 metrics)
1. **Assignments Done** — completion rate with progress bar
2. **Upcoming Exams** — count with total planned
3. **Goal Progress** — average progress percentage
4. **Study Time** — total hours + minutes

#### Study Activity Chart
- 7-day bar chart of study minutes
- Responsive height scaling
- Individual day labels

#### Study Risk Score
- Composite algorithm (see Section 3G)
- Color-coded: green (low) / amber (medium) / red (high)
- 3 risk factors displayed: Assignments, Exams, Study Consistency
- Visual progress bar from LOW to HIGH

#### Study Heatmap
- GitHub-style contribution grid
- Responsive: adapts to screen width via ResizeObserver
- 4 intensity levels: <30m, 30-60m, 60-120m, 120m+
- Month labels, legend, tooltip on hover

#### Exam Performance
- Score vs target for each completed exam
- Progress bar with percentage
- Color: green (hit target) / amber (missed)

#### Subject Breakdown
- Per-subject: assignments done, exams, study time
- Color-coded dots
- Progress bars for each subject

#### Mood Trend
- 14-day bar chart of mood scores (1-5)
- Color: green (≥4) / amber (3) / red (≤2)
- Good/Okay/Tough days summary

---

### K. Study Risk Scoring Algorithm

**A proprietary algorithm that predicts academic burnout risk.**

```typescript
const PRIORITY_MULT: Record<string, number> = {
  urgent: 1.5,
  high: 1.2,
  medium: 1,
  low: 0.8
}

const READINESS_MULT: Record<string, number> = {
  low: 1.3,    // Low readiness = higher risk
  medium: 1,
  high: 0.7    // High readiness = lower risk
}

// Factor 1: Assignment Pressure (weight: 0.4)
function assignmentPressure(assignments, now): number {
  // Each assignment contributes urgency based on days until due:
  // overdue: 1.0, ≤3 days: 0.7, ≤7 days: 0.4, >7 days: 0
  // Weighted by PRIORITY_MULT[assignment.priority]
  // Normalized by DIV_TASKS = 2
  return Math.min(1, total / DIV_TASKS)
}

// Factor 2: Exam Pressure (weight: 0.35)
function examPressure(exams, now): number {
  // Each exam contributes urgency based on days until exam:
  // ≤3 days: 1.0, ≤7 days: 0.7, ≤14 days: 0.4, >14 days: 0
  // Weighted by READINESS_MULT[exam.readiness_level]
  // Normalized by DIV_EXAMS = 1
  return Math.min(1, total / DIV_EXAMS)
}

// Factor 3: Momentum Gap (weight: 0.25)
function momentumGap(sessions, now): number {
  // Compares 7-day study minutes against target (210 min/week)
  // Gap = 1 - (actual / target)
  // If studied 210+ min → 0 gap, if studied 0 min → 1.0 gap
  return 1 - Math.min(1, studied / MINUTES_TARGET)
}

// Composite Score
function computeRiskScore(assignments, exams, sessions, now) {
  const a = assignmentPressure(assignments, now)
  const e = examPressure(exams, now)
  const m = momentumGap(sessions, now)

  // No risk if workspace is empty
  if (a === 0 && e === 0 && !hasHistory) return 0

  return Math.round(100 * (0.4 * a + 0.35 * e + 0.25 * m))
}

// Risk Levels
function riskLevel(score): "low" | "medium" | "high" {
  if (score < 33) return "low"
  if (score < 66) return "medium"
  return "high"
}
```

**Why this is special:**
- Time-sensitive: overdue tasks score higher than upcoming ones
- Priority-aware: urgent tasks weigh 1.5x more than medium
- Readiness-adjusted: low readiness amplifies exam risk
- Momentum-aware: not studying is itself a risk factor
- Composite: three orthogonal risk dimensions combined

---

### L. Dashboard (Analytics Hub)

The unified view that connects ALL modules.

**Layout structure:**
```
┌─────────────────────────────────────────────────────┐
│  Hero Section: "Good evening, Zhafran"              │
├──────────┬──────────┬──────────┬───────────────────┤
│ Tasks    │ Focus    │ Habits   │ Deadlines          │
│ Active   │ Today    │ Streak   │ Upcoming           │
├──────────┴──────────┴──────────┴───────────────────┤
│  Task Overview    │  Calendar Widget                │
│  (Today/Upcoming/ │  (Monthly grid with tasks       │
│   Completed +     │   + exams + exam countdown)     │
│   Assignments)    │                                  │
├───────────────────┼──────────────────────────────────┤
│  Project Showcase │  Exam Preview                    │
│  (Progress bars)  │  (Upcoming exams + countdown    │
│                   │   badges: red ≤3d, yellow ≤7d)  │
├───────────────────┴──────────────────────────────────┤
│  Weekly Focus Chart │  Today's Insights │ Exam Preview│
│  (7-day bar chart)  │  (8 metrics)      │            │
├─────────────────────┴───────────────────┴────────────┤
│  Activity Feed (cross-feature events)                │
├──────────────────────────────────────────────────────┤
│  AI Command Center (Chat + Quick Actions)            │
└──────────────────────────────────────────────────────┘
```

**Dashboard data flow:**
```typescript
// Single query fetches ALL dashboard data
const [
  tasksResult,           // Active tasks count
  todayTasksResult,      // Tasks due today
  weekTasksResult,       // Tasks due this week
  focusResult,           // Focus sessions this week
  focusTotalResult,      // Total focus minutes
  habitsResult,          // Habits with streaks
  projectsResult,        // Active projects
  completedTodayResult,  // Tasks completed today
  completedResult,       // All completed tasks
  focusHistoryResult,    // Last 5 focus sessions
  weekFocusResult,       // Focus minutes by day
  deadlinesResult,       // Upcoming deadlines count
  assignmentsResult,     // Active assignments
  examsResult,           // All exams
] = await Promise.all([...])  // Parallel execution
```

---

### M. Notification System

Multi-channel notification system with smart reminders.

**Notification types:** task, project, habit, focus, system, ai

**Channels:**
- Desktop notifications (Browser Notification API)
- Realtime updates (Supabase Realtime)
- Mobile notification banner

**Reminder system:**
- Deadline overdue reminders
- Deadline today/tomorrow/this-week reminders
- Daily habit reminders
- Weekly habit reminders
- Deduplication via `reminder_logs` table (one reminder per user/type/reference/date)

---

### N. Settings + Data Export

- Profile editing (display name, avatar upload to Supabase Storage)
- Password change
- Notification preferences (per-type toggles, desktop/email toggles)
- Data export: JSON and CSV for tasks, notes, habits

---

### O. PWA (Progressive Web App)

- Installable on phone home screen
- Feels like native app
- Offline support for core features
- Auto-update via service worker

---

### P. Authentication

- Supabase Auth (email/password)
- Auto-create profile on signup (DB trigger)
- Auto-create notification preferences on signup (DB trigger)
- Auto-calculate level from XP (DB trigger on profile XP change)

---

## 3. What Makes FlowSpace Special

### 3A. All-in-One Architecture

No other app combines ALL of these in a single workspace:

| Feature | Todoist | Notion | Forest | Google Calendar | FlowSpace |
|---------|---------|--------|--------|-----------------|-----------|
| Tasks | ✅ | ✅ | ❌ | ✅ | ✅ |
| Projects | ✅ | ✅ | ❌ | ❌ | ✅ |
| Notes | ❌ | ✅ | ❌ | ❌ | ✅ |
| Habits | ❌ | ❌ | ❌ | ❌ | ✅ |
| Focus Timer | ❌ | ❌ | ✅ | ❌ | ✅ |
| Calendar | ❌ | ❌ | ❌ | ✅ | ✅ |
| Academic | ❌ | ❌ | ❌ | ❌ | ✅ |
| AI Planning | ❌ | ❌ | ❌ | ❌ | ✅ |
| AI Chat | ❌ | ❌ | ❌ | ❌ | ✅ |
| Gamification | ❌ | ❌ | ❌ | ❌ | ✅ |
| Risk Scoring | ❌ | ❌ | ❌ | ❌ | ✅ |
| Study Heatmap | ❌ | ❌ | ❌ | ❌ | ✅ |
| PWA | ❌ | ❌ | ✅ | ❌ | ✅ |
| Data Export | ❌ | ❌ | ❌ | ❌ | ✅ |

**FlowSpace replaces 5+ apps with 1.**

---

### 3B. AI-Native, Not AI-附加

Most apps add AI as a feature. FlowSpace was built around AI from the start:

- **AI Planner** doesn't just generate text — it creates an actionable schedule from your real data
- **AI Chat** doesn't just answer questions — it knows your tasks, deadlines, habits, and focus time
- **Both** use a system prompt dynamically built from the user's actual database state

```typescript
// This is NOT a generic chatbot
// The system prompt is rebuilt with YOUR data on every message
const systemPrompt = buildSystemPrompt({
  activeTasks: ctx.activeTasks,      // Your actual task count
  habitStreak: ctx.habitStreak,      // Your actual streak
  focusMinutesToday: ctx.focusMinutesToday,  // Your actual focus time
  tasks: ctx.tasks,                  // Your actual task list with priorities
})
```

---

### 3C. Academic Module (Unique in Productivity Space)

No productivity app has a dedicated academic management system with:

- **Subject → Assignment → Exam → Study Goal → Study Session** hierarchy
- **Risk scoring** that combines assignment pressure, exam pressure, and study momentum
- **Study heatmap** (GitHub-style) for tracking study consistency
- **Daily mood reviews** with trend visualization
- **Score tracking** (actual vs target) for exam performance
- **Readiness levels** that affect risk calculations

---

### 3D. Gamification with Real Meaning

Not just badges and points. The gamification system rewards actual productive behavior:

```typescript
// Every action has real XP value
HABIT_COMPLETION: 10 XP    // Building consistency
TASK_COMPLETION: 15 XP     // Getting things done
FOCUS_SESSION: 20 XP       // Deep work
STREAK_BONUS: +2 XP/day    // Sustained effort

// Level thresholds are calibrated for real usage
Level 1 (Novice): 100 XP      ≈ 1 week of daily habits
Level 5 (Expert): 1000 XP     ≈ 2 months of consistent use
Level 10 (Transcendent): 4500 XP ≈ 6+ months of dedication
```

---

### 3E. Risk Algorithm (Proprietary)

The Study Risk Score is a novel algorithm that:

1. **Quantifies academic pressure** from three orthogonal dimensions
2. **Weights by real-world factors** (priority, readiness, time until deadline)
3. **Time-sensitivity** — overdue items score higher than upcoming ones
4. **Composite scoring** — 40% assignment + 35% exam + 25% momentum
5. **Predicts burnout BEFORE it happens** — a student can see "HIGH RISK" and adjust

No other student productivity app has this.

---

### 3F. Context-Aware Intelligence

The AI doesn't give generic advice. It operates on YOUR data:

- **Chat knows:** "You have 3 urgent tasks due today, and your habit streak is 7 days"
- **Planner knows:** "Exam in 2 days with low readiness — schedule extra study blocks"
- **Dashboard knows:** "You completed 2/5 tasks today, focused 45 minutes, habit streak at 12"

This is not a chatbot. It's an intelligent assistant powered by your actual data.

---

### 3G. PWA (Installable, Offline-Capable)

- No App Store approval needed
- Install directly from browser
- Works offline for tasks, notes, habits
- AI features require internet (honest limitation)

---

### 3H. Beautiful Dark UI

- Glassmorphism design language
- Smooth Framer Motion animations
- Mobile-first responsive design
- No ads, no tracking, no data selling
- Zero external analytics

---

### 3I. Data Ownership

- Supabase = user's own PostgreSQL database
- No vendor lock-in
- Data export available (JSON/CSV)
- Privacy-first: no third-party tracking

---

## 4. Technical Architecture

### Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Next.js 16 (App Router) | React Server Components, Turbopack, best DX |
| Styling | Tailwind CSS | Utility-first, dark mode native |
| Components | Radix UI | Accessible, unstyled primitives |
| Animations | Framer Motion | Physics-based, performant |
| State | TanStack Query | Server state management, caching, optimistic updates |
| Backend | Supabase | PostgreSQL + Auth + Storage + Realtime |
| AI | Groq API (GPT-OSS-120B) | Fast inference, JSON mode, generous free tier |
| PWA | next-pwa | Service worker, offline support |
| Deployment | Vercel | Edge functions, automatic deploys |

### Database

- **16 migrations** (incremental, version-controlled)
- **20 tables** (profiles, tasks, projects, notes, habits, habit_logs, focus_sessions, daily_reviews, notifications, reminder_logs, notification_preferences, subjects, assignments, exams, study_goals, study_sessions, user_achievements, error_logs, email_logs, daily_plans)
- **8 enum types** (task_priority, task_status, project_status, habit_frequency, notification_type, readiness_level, assignment_status, study_goal_category)
- **3 DB triggers** (auto-create profile on signup, auto-create notification prefs, auto-calculate level from XP)
- **RLS policies** (Row-Level Security for multi-tenant isolation)

### API Architecture

```
Next.js Server Components (RSC)
  ├── Server-side data fetching (Supabase direct)
  └── Server Actions (mutations)
        └── createActionClient() → Supabase service client

Client Components
  ├── TanStack Query hooks (useQuery, useMutation)
  ├── Optimistic updates
  └── Realtime subscriptions (Supabase Realtime)

AI Endpoints
  ├── POST /api/ai/chat → Groq API
  └── POST /api/ai/plan → Groq API (JSON mode)
```

---

## 5. Competitive Analysis

### FlowSpace vs Todoist
| Aspect | Todoist | FlowSpace |
|--------|---------|-----------|
| Tasks | ✅ Excellent | ✅ Excellent |
| Projects | ✅ | ✅ |
| Habits | ❌ | ✅ + Gamification |
| Focus | ❌ | ✅ Pomodoro |
| Academic | ❌ | ✅ Full module |
| AI | ❌ (coming) | ✅ Planner + Chat |
| Calendar | ❌ | ✅ |
| Notes | ❌ | ✅ |
| Risk | ❌ | ✅ Proprietary algorithm |
| Price | $4/month | TBD |

### FlowSpace vs Notion
| Aspect | Notion | FlowSpace |
|--------|--------|-----------|
| Notes | ✅ Best-in-class | ✅ Good |
| Tasks | ✅ | ✅ Better (priority system) |
| Habits | ❌ | ✅ |
| Focus | ❌ | ✅ |
| Academic | ❌ | ✅ Purpose-built |
| AI | ✅ (Notion AI) | ✅ More context-aware |
| Speed | ❌ (can be slow) | ✅ Fast (Next.js) |
| Price | $8/month | TBD |

### FlowSpace vs Forest
| Aspect | Forest | FlowSpace |
|--------|--------|-----------|
| Focus | ✅ Core feature | ✅ Same |
| Gamification | ✅ (virtual trees) | ✅ (XP, levels, achievements) |
| Tasks | ❌ | ✅ |
| Academic | ❌ | ✅ |
| AI | ❌ | ✅ |
| Calendar | ❌ | ✅ |
| Price | $2 one-time | TBD |

---

## 6. Database Schema

### Complete Schema (20 tables)

```
profiles (id, display_name, avatar_url, total_xp, current_level)
  ↓ (trigger: auto-create on signup)
  ↓ (trigger: auto-calculate level from XP)

projects (id, user_id, name, description, color, status, deadline)
tasks (id, user_id, title, description, priority, status, due_date, end_time, color, tags, position, project_id)
notes (id, user_id, title, content, is_archived, project_id)

habits (id, user_id, name, description, color, frequency)
habit_logs (id, habit_id, completed_date) UNIQUE(habit_id, completed_date)

focus_sessions (id, user_id, duration_minutes, started_at, ended_at, actual_minutes, is_completed)

daily_reviews (id, user_id, review_date, mood_score, note, tasks_completed, focus_minutes) UNIQUE(user_id, review_date)

subjects (id, user_id, name, description, color)
assignments (id, user_id, subject_id, title, weight, priority, status, due_date, points)
exams (id, user_id, subject_id, title, exam_date, score, target_score, readiness_level, notes)
study_goals (id, user_id, title, description, target_date, progress, target_minutes, subject_id, category)
study_sessions (id, user_id, subject_id, goal_id, duration_minutes, notes, is_completed, started_at)

daily_plans (id, user_id, plan_date, plan_data JSONB) UNIQUE(user_id, plan_date)

notifications (id, user_id, title, message, type, is_read, action_url)
reminder_logs (id, user_id, reminder_type, reference_id, reminder_date) UNIQUE per user/type/id/date
notification_preferences (id, user_id, ...)

user_achievements (id, user_id, achievement_id) UNIQUE(user_id, achievement_id)

email_logs (id, user_id, email_type) UNIQUE(user_id, email_type)
error_logs (id, message, stack_trace, context, severity, created_at)
```

### Storage

- `avatars` bucket (public, 2MB limit, png/jpeg/webp/gif)

---

## 7. Subscription Model Proposal

### Tier Structure

| Tier | Price | Features | Limits |
|------|-------|----------|--------|
| **Free** | $0 | Tasks, Projects, Notes, Habits, Focus, Calendar, Dashboard, Notifications | 5 habits, 3 focus sessions/day, 20 active tasks |
| **Pro** | $4.99/month | Everything in Free + AI Planner, AI Chat, Academic Module, Gamification, Data Export | Unlimited |

### Why This Split Works

**Free tier hooks users:**
- Core productivity is free (tasks, habits, focus)
- Gamification keeps them engaged
- Dashboard shows them what they're missing

**Pro tier converts:**
- AI features are the #1 reason to upgrade (real Groq API costs)
- Academic module is high-value for students
- "Unlimited" removes friction

### Revenue Projections (Conservative)

| Metric | Month 3 | Month 6 | Month 12 |
|--------|---------|---------|----------|
| Total users | 500 | 2,000 | 10,000 |
| Free users | 450 | 1,700 | 8,500 |
| Pro users | 50 (10%) | 300 (15%) | 1,500 (15%) |
| MRR | $250 | $1,500 | $7,500 |
| ARR | $3,000 | $18,000 | $90,000 |

### Payment Provider Recommendation

- **Start with:** Manual approval (admin updates `plan` column in DB)
- **Scale to:** Lemonsqueezy (easier than Stripe for solo devs, handles VAT/tax)

---

## 8. Code Highlights

### 8A. Dashboard Parallel Data Fetching

```typescript
// All 14 queries execute in parallel — fast load times
const [
  tasksResult, todayTasksResult, weekTasksResult,
  focusResult, focusTotalResult, habitsResult,
  projectsResult, completedTodayResult, completedResult,
  focusHistoryResult, weekFocusResult, deadlinesResult,
  assignmentsResult, examsResult,
] = await Promise.all([
  supabase.from("tasks").select("id", { count: "exact", head: true })
    .eq("user_id", userId).neq("status", "done"),
  // ... 13 more parallel queries
])
```

### 8B. Heatmap with Dynamic Sizing

```typescript
// Responsive heatmap that adapts to screen width
useEffect(() => {
  const el = containerRef.current
  const ro = new ResizeObserver(() => {
    const width = el.clientWidth
    const isSm = width < 640
    const cellWithGap = (isSm ? 10 : 12) + (isSm ? 3 : 4)
    const calculated = Math.floor(width / cellWithGap)
    setWeeks(Math.min(Math.max(calculated, 7), maxWeeks))
  })
  ro.observe(el)
  return () => ro.disconnect()
}, [maxWeeks])
```

### 8C. Focus Timer with Web Audio

```typescript
// Zero-dependency completion sound using Web Audio API
function playCompletionSound() {
  audioCtx = new AudioContext()
  const notes = [523.25, 659.25, 783.99] // C5 → E5 → G5 major chord
  notes.forEach((freq, i) => {
    const osc = audioCtx!.createOscillator()
    const gain = audioCtx!.createGain()
    osc.connect(gain)
    gain.connect(audioCtx!.destination)
    osc.frequency.value = freq
    osc.type = "sine"
    // Staggered fade-in for pleasant arpeggio effect
    gain.gain.setValueAtTime(0.3, audioCtx!.currentTime + i * 0.2)
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx!.currentTime + i * 0.2 + 0.5)
    osc.start(audioCtx!.currentTime + i * 0.2)
    osc.stop(audioCtx!.currentTime + i * 0.2 + 0.5)
  })
}
```

### 8D. AI Index Resolution

```typescript
// Maps AI's numeric indices back to real database IDs
// Supports 4 item types with prefix convention
function resolveScheduleItem(idx: number, tasks, exams, assignments, goals) {
  if (idx < tasks.length)
    return { taskId: tasks[idx].id }                              // Plain ID
  if (idx < tasks.length + exams.length)
    return { taskId: `exam:${exams[idx - tasks.length].id}` }    // Prefixed
  if (idx < tasks.length + exams.length + assignments.length)
    return { taskId: `assignment:${...}` }                        // Prefixed
  return { taskId: `goal:${goals[idx - offset].id}` }            // Prefixed
}
```

### 8E. Reminder Deduplication

```typescript
// Prevents duplicate reminders — one per user/type/reference/date
async function checkDeadlineReminders(userId: string) {
  const today = formatDateKey(new Date())
  // Check if reminder already sent today
  const { data: existing } = await supabase
    .from("reminder_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("reminder_type", "deadline")
    .eq("reference_id", task.id)
    .eq("reminder_date", today)
    .maybeSingle()

  if (existing) return // Already reminded today

  // Create notification + log reminder
  await supabase.from("notifications").insert({ ... })
  await supabase.from("reminder_logs").insert({
    user_id: userId,
    reminder_type: "deadline",
    reference_id: task.id,
    reminder_date: today,
  })
}
```

---

## Summary

FlowSpace is not just another productivity app. It is:

1. **The only all-in-one** student productivity platform (tasks + academic + habits + focus + AI)
2. **AI-native** — context-aware intelligence, not a chatbot bolt-on
3. **Academic-first** — purpose-built for students with risk scoring, study heatmap, mood tracking
4. **Gamified meaningfully** — XP from real actions, levels calibrated for real usage
5. **Beautiful** — dark glassmorphism UI, mobile-first, PWA-installable
6. **Private** — no tracking, no ads, data export, user-owned database
7. **Technical** — modern stack (Next.js 16, Supabase, Groq), 20 tables, 16 migrations

**The moat:** No other app combines all 16 modules. A student using FlowSpace doesn't need Todoist + Notion + Forest + Google Calendar + a study planner. They need FlowSpace.

---

*Document prepared for product expert and investor review.*  
*FlowSpace — Organize your work. Build momentum.*
