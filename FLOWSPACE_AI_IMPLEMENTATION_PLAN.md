# FLOWSPACE AI — IMPLEMENTATION PLAN

> Rencana implementasi lengkap AI Learning Engine berdasarkan FLOWSPACE_AI_SYSTEM_BLUEPRINT.md
> Dibuat untuk penggunaan pribadi — estimasi biaya AI: **gratis (~$0/bulan)**

---

## KONDISI SAAT INI

| Komponen | Status |
|----------|--------|
| AI Chat | ✅ Groq API (gpt-oss-120b), plain fetch |
| AI Planner | ✅ Groq API, structured JSON output |
| Academic (6 tables) | ✅ Subjects, Assignments, Exams, Goals, Sessions, Reviews |
| Notes | ✅ Basic CRUD, no AI integration |
| Risk Scoring | ✅ Assignment + Exam + Momentum |
| Gamification | ✅ XP, Levels, Achievements |
| DB Migrations | 16 files, 20 tables |
| Storage | 1 bucket (avatars) |
| AI SDK | ❌ Tidak ada — raw fetch only |
| Vector/Embedding | ❌ Tidak ada |
| PDF Processing | ❌ Tidak ada |

---

## FASE 1: AI CORE (MVP)

> **Goal:** User bisa upload materi → AI paham → bisa tanya, rangkum, buat quiz
> **Estimasi:** 2-3 minggu
> **Biaya:** Gratis (Groq free tier)

---

### 1.1 AI Infrastructure Setup

**File baru:**
- `src/lib/ai/types.ts` — shared AI types (conversation, message, document)
- `src/lib/ai/client.ts` — reusable Groq API client (retry, timeout, error handling)
- `src/app/api/ai/chat/route.ts` — API route untuk streaming chat

**Apa yang dilakukan:**
- Refactor `chat.ts` dan `generate-plan.ts` pakai shared client
- Tambah streaming support (Vercel AI SDK atau plain ReadableStream)
- Tambah rate limiting in-memory per user

**Complexity:** ⭐⭐ (Low)
**Impact:** 🔥🔥🔥 (High — fondasi semua fitur AI berikutnya)

---

### 1.2 PDF Upload + Document Processing

**File baru:**
- `src/lib/documents/types.ts` — Document types
- `src/lib/documents/actions.ts` — Upload, process, delete
- `src/lib/documents/extract.ts` — Text extraction (pdf-parse atau unpdf)
- `src/lib/documents/chunk.ts` — Chunking strategy
- `src/app/api/documents/upload/route.ts` — Upload endpoint
- `src/components/documents/document-upload.tsx` — Upload UI
- `src/components/documents/document-list.tsx` — List UI

**DB Migration baru:**
```sql
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES subjects(id),
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER,
  status TEXT DEFAULT 'uploaded', -- uploaded, processing, ready, failed
  page_count INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE document_chunks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE NOT NULL,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  page_number INTEGER,
  section TEXT,
  heading TEXT,
  token_count INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Supabase Storage bucket baru:** `documents` (private, 10MB limit)

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥🔥 (High — ini yang bikin AI "paham materi")

---

### 1.3 Embedding + Vector Search (RAG)

**File baru:**
- `src/lib/ai/embedding.ts` — Embedding generation
- `src/lib/ai/vector-search.ts` — Similarity search
- `src/lib/ai/rag.ts` — RAG pipeline (query → embed → search → context → LLM)

**Pilihan embedding:**
| Opsi | Kelebihan | Kekurangan |
|------|-----------|------------|
| OpenAI text-embedding-3-small | Murah ($0.02/1M tokens), akurat | Perlu API key baru |
| Groq (kalau support) | Satu provider | Belum support embedding |
| Local (transformers.js) | Gratis, offline | Lambat, butuh WASM |

**Rekomendasi:** OpenAI embedding — $0.02/1M tokens = ~$0.01/bulan untuk personal

**DB Migration:**
```sql
-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE document_chunks 
ADD COLUMN embedding vector(1536);
```

**Complexity:** ⭐⭐⭐⭐ (High)
**Impact:** 🔥🔥🔥🔥🔥 (Critical — RAG = differentiator utama)

---

### 1.4 AI Tutor (7 Modes)

**File baru:**
- `src/lib/ai/tutor.ts` — Tutor service (explain, summarize, simplify, quiz, recall, deep-dive, example)
- `src/components/ai/tutor-panel.tsx` — Tutor UI dengan mode selector
- `src/app/api/ai/tutor/route.ts` — API route

**Mode:**
1. **Explain** — "Jelaskan konsep ini"
2. **Summarize** — "Rangkum materi ini"
3. **Simplify** — "Jelaskan untuk pemula"
4. **Give Example** — "Berikan contoh soal"
5. **Deep Dive** — "Jelaskan lebih mendalam"
6. **Quiz Me** — "Uji pemahaman saya"
7. **Help Me Recall** — "Bantu saya mengingat"

**Context:** Document chunks (RAG) + subject + topic

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥🔥🔥 (High — langsung terasa manfaatnya)

---

### 1.5 AI Summary Engine

**File baru:**
- `src/lib/ai/summary.ts` — Summary service
- `src/components/ai/summary-panel.tsx` — Summary display

**Output levels:**
```
Document Summary → Chapter Summary → Topic Summary → Key Concepts → Important Terms → Formulas
```

**Complexity:** ⭐⭐ (Low — subset dari tutor)
**Impact:** 🔥🔥🔥 (High)

---

### 1.6 AI Notes Generation

**File baru:**
- `src/lib/ai/notes.ts` — Generate notes dari materi
- Integrasikan dengan `src/lib/notes/` yang sudah ada

**Fitur:**
- Generate structured notes dari document chunks
- Auto-link ke subject
- Source citation (document + page number)
- Simpan ke `notes` table

**Complexity:** ⭐⭐ (Low)
**Impact:** 🔥🔥🔥 (High — produktivitas langsung naik)

---

## FASE 2: LEARNING TOOLS

> **Goal:** User bisa quiz, flashcard, active recall
> **Estimasi:** 2-3 minggu
> **Biaya:** Gratis (Groq free tier)

---

### 2.1 Quiz Engine

**File baru:**
- `src/lib/quiz/types.ts` — Quiz types
- `src/lib/quiz/actions.ts` — CRUD + generate + attempt
- `src/lib/quiz/generate.ts` — AI quiz generation
- `src/components/quiz/quiz-builder.tsx` — Quiz setup UI
- `src/components/quiz/quiz-player.tsx` — Quiz taking UI
- `src/components/quiz/quiz-results.tsx` — Results display
- `src/app/(dashboard)/quiz/page.tsx` — Quiz page

**DB Migration:**
```sql
CREATE TYPE quiz_type AS ENUM ('multiple_choice', 'true_false', 'short_answer', 'fill_blank', 'matching');

CREATE TABLE quizzes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES subjects(id),
  document_id UUID REFERENCES documents(id),
  title TEXT NOT NULL,
  quiz_type quiz_type DEFAULT 'multiple_choice',
  question_count INTEGER DEFAULT 10,
  difficulty TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE quiz_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE NOT NULL,
  question_index INTEGER NOT NULL,
  question TEXT NOT NULL,
  options JSONB,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  source_document_id UUID,
  source_page INTEGER,
  topic TEXT,
  difficulty TEXT DEFAULT 'medium'
);

CREATE TABLE quiz_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE NOT NULL,
  score INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  answers JSONB NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥🔥🔥🔥 (Critical — active learning method paling efektif)

---

### 2.2 Flashcard Engine + Spaced Repetition

**File baru:**
- `src/lib/flashcards/types.ts`
- `src/lib/flashcards/actions.ts`
- `src/lib/flashcards/generate.ts` — AI generate dari materi
- `src/lib/flashcards/repetition.ts` — Spaced repetition algorithm
- `src/components/flashcards/flashcard-player.tsx` — Review UI
- `src/app/(dashboard)/flashcards/page.tsx`

**DB Migration:**
```sql
CREATE TABLE flashcards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES subjects(id),
  document_id UUID REFERENCES documents(id),
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  topic TEXT,
  difficulty TEXT DEFAULT 'medium',
  next_review DATE DEFAULT CURRENT_DATE,
  interval_days INTEGER DEFAULT 1,
  ease_factor REAL DEFAULT 2.5,
  review_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE flashcard_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flashcard_id UUID REFERENCES flashcards(id) ON DELETE CASCADE NOT NULL,
  quality INTEGER NOT NULL CHECK (quality >= 1 AND quality <= 5),
  reviewed_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Spaced Repetition (SM-2 simplified):**
```typescript
function updateAfterReview(card, quality) {
  if (quality < 3) {
    card.interval_days = 1
    card.review_count = 0
  } else {
    card.review_count++
    if (card.review_count === 1) card.interval_days = 1
    else if (card.review_count === 2) card.interval_days = 6
    else card.interval_days = Math.round(card.interval_days * card.ease_factor)
  }
  card.ease_factor = Math.max(1.3, card.ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
  card.next_review = new Date(Date.now() + card.interval_days * 86400000)
}
```

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥🔥🔥 (High — proven learning method)

---

### 2.3 Active Recall Session

**File baru:**
- `src/lib/ai/recall.ts` — Active recall logic
- `src/components/ai/recall-session.tsx` — Recall UI

**Alur:**
```
Question → User Answer → Evaluate → Correct?
  YES → Continue
  NO → Hint 1 → Try Again → Hint 2 → Explanation → Next
```

**Complexity:** ⭐⭐ (Low — reuse quiz infrastructure)
**Impact:** 🔥🔥🔥🔥 (High — learning method paling efektif)

---

### 2.4 AI Hints & Difficulty Adjustment

**File:**
- `src/lib/ai/hints.ts` — Generate hints bertahap

**Fitur:**
- "Give me a hint" → hint pertama (general)
- "Make it simpler" → hint lebih specific
- "Show an example" → contoh konkret
- Auto-difficulty adjustment berdasarkan quiz performance

**Complexity:** ⭐ (Very Low)
**Impact:** 🔥🔥 (Medium)

---

## FASE 3: ADAPTIVE LEARNING

> **Goal:** AI memahami kemampuan user, rekomendasi personal
> **Estimasi:** 2-3 minggu
> **Biaya:** Gratis

---

### 3.1 Learning Progress Tracking

**DB Migration:**
```sql
CREATE TABLE learning_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES subjects(id),
  topic_name TEXT NOT NULL,
  mastery_level REAL DEFAULT 0 CHECK (mastery_level >= 0 AND mastery_level <= 100),
  quiz_accuracy REAL DEFAULT 0,
  recall_accuracy REAL DEFAULT 0,
  study_minutes INTEGER DEFAULT 0,
  last_studied TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, subject_id, topic_name)
);
```

**Auto-update dari quiz results:**
```typescript
// Setelah quiz attempt
for (const question of quiz.questions) {
  const topic = question.topic
  const isCorrect = question.user_answer === question.correct_answer
  
  await supabase.rpc('update_learning_progress', {
    p_user_id: userId,
    p_subject_id: subjectId,
    p_topic: topic,
    p_correct: isCorrect
  })
}
```

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥🔥🔥 (High — fondasi adaptive learning)

---

### 3.2 Learning Profile

**File:**
- `src/lib/learning/types.ts`
- `src/lib/learning/queries.ts`
- `src/components/learning/learning-profile.tsx`

**Output:**
```
Mathematics
├── Algebra              92%  (Strong)
├── Quadratic Equation   71%  (Developing)
├── Functions            45%  (Needs Attention)
└── Statistics           80%  (Strong)
```

**Complexity:** ⭐⭐ (Low — aggregated queries)
**Impact:** 🔥🔥🔥 (High — user bisa lihat progress)

---

### 3.3 Weak/Strong Topic Detection

**File:**
- `src/lib/learning/analysis.ts`

**Logic:**
```typescript
function analyzeTopics(topics: LearningTopic[]) {
  return {
    strong: topics.filter(t => t.mastery_level >= 80),
    developing: topics.filter(t => t.mastery_level >= 50 && t.mastery_level < 80),
    needsAttention: topics.filter(t => t.mastery_level < 50)
  }
}
```

**Complexity:** ⭐ (Very Low)
**Impact:** 🔥🔥🔥 (High — input untuk AI Coach)

---

## FASE 4: AI STUDY COACH

> **Goal:** AI rekomendasi belajar personal berdasarkan semua data
> **Estimasi:** 1-2 minggu
> **Biaya:** Gratis

---

### 4.1 AI Study Coach

**File baru:**
- `src/lib/ai/coach.ts` — Study coach service
- `src/components/ai/coach-panel.tsx` — Coach UI
- `src/app/(dashboard)/coach/page.tsx`

**Context yang dibaca:**
- Upcoming exams + deadlines
- Learning progress (weak/strong topics)
- Quiz performance
- Study session history
- Habit streaks

**Output example:**
```
Good evening!

Your Mathematics exam is in 6 days.
You're strongest in Algebra, but Functions needs work.

Recommended today:
1. Review Functions — 20 min
2. Practice Problems — 15 min
3. Active Recall — 10 min

Estimated total: 45 minutes
```

**Complexity:** ⭐⭐⭐ (Medium — prompt engineering complex)
**Impact:** 🔥🔥🔥🔥🔥 (Critical — killer feature)

---

### 4.2 AI Study Plan (Multi-day)

**File:**
- `src/lib/ai/study-plan.ts`

**Fitur:**
- Generate multi-day study plan menuju exam
- Respect existing schedule + deadlines
- Auto-create study sessions dari rekomendasi
- Progress tracking per hari

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥🔥🔥 (High)

---

### 4.3 Integration: Recommendation → Study Session

**File:**
- `src/lib/ai/recommendation-actions.ts`

**Alur:**
```
AI Recommendation → "Review Functions — 20m" → Create Study Session → User starts timer → Session recorded → Analytics updated
```

**Complexity:** ⭐⭐ (Low — reuse existing session infrastructure)
**Impact:** 🔥🔥🔥🔥 (High — AI menghasilkan tindakan nyata)

---

## FASE 5: ADVANCED AI (Future)

> **Goal:** Mindmap, voice tutor, advanced features
> **Estimasi:** 3-4 minggu
> **Catatan:** Bukan prioritas MVP

---

### 5.1 Mindmap Engine

**File baru:**
- `src/lib/ai/mindmap.ts` — Mindmap generation
- `src/components/ai/mindmap-viewer.tsx` — Graph renderer
- `src/app/(dashboard)/mindmap/page.tsx`

**Output:** JSON hierarchy → render dengan reactflow atau d3

**Complexity:** ⭐⭐⭐⭐ (High — butuh graph library)
**Impact:** 🔥🔥 (Medium — nice to have)

---

### 5.2 Exam Readiness Score

**File:**
- `src/lib/learning/readiness.ts`

**Input:** Quiz accuracy + study time + weak topics
**Output:** Readiness % per subject

```
Mathematics Exam
Readiness: 72%
├── Concepts       80%
├── Practice       65%
├── Recall         70%
└── Consistency    75%
```

**Complexity:** ⭐⭐ (Low)
**Impact:** 🔥🔥🔥 (Medium)

---

### 5.3 AI Chat Memory

**File:**
- `src/lib/ai/memory.ts` — Conversation memory management

**Fitur:**
- Simpan conversation history
- Summarize old messages
- Context window management

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥🔥 (High)

---

### 5.4 Topic Detection dari Document

**File:**
- `src/lib/ai/topic-extraction.ts`

**Fitur:**
- Auto-extract topics dari PDF
- Create `learning_topics` entries
- Link ke subject

**Complexity:** ⭐⭐⭐ (Medium)
**Impact:** 🔥🔥 (Medium)

---

## RINGKASAN EKSEKUSI

| Fase | Fitur | Estimasi | Biaya API | Complexity | Impact |
|------|-------|----------|-----------|------------|--------|
| **1.1** | AI Client refactor | 2 hari | $0 | ⭐⭐ | 🔥🔥🔥 |
| **1.2** | PDF Upload + Processing | 3 hari | $0 | ⭐⭐⭐ | 🔥🔥🔥 |
| **1.3** | Embedding + RAG | 3 hari | ~$0.01/bln | ⭐⭐⭐⭐ | 🔥🔥🔥🔥🔥 |
| **1.4** | AI Tutor (7 modes) | 3 hari | $0 | ⭐⭐⭐ | 🔥🔥🔥🔥 |
| **1.5** | AI Summary | 1 hari | $0 | ⭐⭐ | 🔥🔥🔥 |
| **1.6** | AI Notes generation | 1 hari | $0 | ⭐⭐ | 🔥🔥🔥 |
| **2.1** | Quiz Engine | 4 hari | $0 | ⭐⭐⭐ | 🔥🔥🔥🔥🔥 |
| **2.2** | Flashcards + SRS | 3 hari | $0 | ⭐⭐⭐ | 🔥🔥🔥🔥 |
| **2.3** | Active Recall | 2 hari | $0 | ⭐⭐ | 🔥🔥🔥🔥 |
| **2.4** | AI Hints | 1 hari | $0 | ⭐ | 🔥🔥 |
| **3.1** | Learning Progress | 2 hari | $0 | ⭐⭐⭐ | 🔥🔥🔥🔥 |
| **3.2** | Learning Profile | 1 hari | $0 | ⭐⭐ | 🔥🔥🔥 |
| **3.3** | Weak/Strong Detection | 1 hari | $0 | ⭐ | 🔥🔥🔥 |
| **4.1** | AI Study Coach | 3 hari | $0 | ⭐⭐⭐ | 🔥🔥🔥🔥🔥 |
| **4.2** | AI Study Plan | 2 hari | $0 | ⭐⭐⭐ | 🔥🔥🔥🔥 |
| **4.3** | Recommendation → Session | 1 hari | $0 | ⭐⭐ | 🔥🔥🔥🔥 |

**Total estimasi:** ~33 hari kerja (~6-7 minggu full-time)

---

## REKOMENDASI PRIORITAS

### Untuk personal use, urutan paling impactful:

| Prioritas | Fitur | Alasan |
|-----------|-------|--------|
| 🥇 | **Phase 1.3 (RAG)** | Fondasi: tanpa ini, AI hanya jawab dari pengetahuan umum |
| 🥈 | **Phase 1.4 (AI Tutor)** | Langsung berguna untuk belajar |
| 🥉 | **Phase 2.1 (Quiz Engine)** | Active learning = retention naik |
| 4 | **Phase 4.1 (AI Study Coach)** | Killer feature, semua data terkoneksi |
| 5 | **Phase 2.2 (Flashcards)** | Spaced repetition = jangka panjang |

---

## BIAYA OPERASIONAL

| Komponen | Biaya | Catatan |
|----------|-------|---------|
| Groq API (LLM) | $0 | Free tier: 200K TPD, cukup untuk personal |
| OpenAI Embedding | ~$0.01/bulan | $0.02/1M tokens |
| Supabase | $0 | Free tier: 500MB DB, 1GB storage |
| Vercel | $0 | Free tier: 100GB bandwidth |
| **Total** | **~$0.01/bulan** | Hampir gratis |

---

## TEKNOLOGI YANG DIBUTUHKAN

| Kebutuhan | Pilihan | Alasan |
|-----------|---------|--------|
| PDF extraction | `pdf-parse` atau `unpdf` | Ringan, zero-config |
| Embedding | OpenAI text-embedding-3-small | Murah, akurat, widely used |
| Vector DB | Supabase + pgvector | Sudah pakai Supabase |
| Graph/Mindmap | `reactflow` (nanti) | Modern, flexible |
| Streaming | Plain ReadableStream | Tanpa dependency baru |

---

*Document ini dibuat berdasarkan FLOWSPACE_AI_SYSTEM_BLUEPRINT.md*
*Estimasi biaya dan waktu untuk penggunaan pribadi*
