# FLOWSPACE AI — SYSTEM BLUEPRINT
## AI-Powered Learning, Knowledge & Study Coach System

> Dokumen ini menjelaskan keseluruhan sistem AI yang akan diadaptasi ke Flowspace. Tujuannya bukan membuat chatbot biasa, tetapi membangun **AI Learning Engine** yang memahami materi belajar, aktivitas akademik, kemampuan pengguna, dan jadwal belajar untuk memberikan pengalaman belajar yang personal.

---

# 1. VISI SISTEM

Flowspace AI adalah lapisan kecerdasan yang menghubungkan:

- Materi belajar
- Notes
- Subjects
- Assignments
- Exams
- Goals
- Study Sessions
- Quiz
- Flashcards
- Learning Progress
- Analytics
- AI Study Coach

Konsep utamanya:

```text
USER
  ↓
MATERI / AKTIVITAS AKADEMIK
  ↓
KNOWLEDGE ENGINE
  ↓
AI LEARNING ENGINE
  ↓
LEARNING EXPERIENCE
  ↓
LEARNING RESULT
  ↓
LEARNING PROFILE
  ↓
AI STUDY COACH
  ↓
RECOMMENDATION / STUDY PLAN
  ↓
STUDY SESSION
  ↓
ANALYTICS
  ↓
AI LEARNING ENGINE
```

Sistem harus membentuk sebuah feedback loop. Semakin sering pengguna belajar dan berinteraksi dengan sistem, semakin banyak data yang dapat digunakan untuk memberikan rekomendasi yang lebih relevan.

---

# 2. PRINSIP UTAMA

## 2.1 AI bukan sekadar chatbot

Flowspace AI tidak boleh hanya menyediakan:

> "Tanya AI"

AI harus dapat:

- memahami materi pengguna
- menjawab berdasarkan sumber
- menjelaskan dengan tingkat kesulitan berbeda
- membuat rangkuman
- membuat notes
- membuat quiz
- membuat flashcards
- melakukan active recall
- memberikan hint
- mengevaluasi jawaban
- mengidentifikasi kelemahan
- membuat rekomendasi belajar
- membuat study plan
- menghubungkan aktivitas belajar dengan subject, assignment, dan exam

---

# 3. ARSITEKTUR BESAR

```text
┌─────────────────────────────────────────────────────┐
│                    FLOWSPACE APP                    │
├─────────────────────────────────────────────────────┤
│ Academic │ Notes │ Tasks │ Projects │ Study │ AI   │
└───────────────────────┬─────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│                 FLOWSPACE AI LAYER                  │
├─────────────────────────────────────────────────────┤
│ AI Tutor │ Quiz │ Flashcards │ Summary │ Coach      │
│ Mindmap  │ Recall │ Recommendations │ Study Plan   │
└───────────────────────┬─────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│              AI / KNOWLEDGE SERVICES                │
├─────────────────────────────────────────────────────┤
│ LLM │ Embeddings │ RAG │ OCR │ Document Processing │
└───────────────────────┬─────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│                    DATA LAYER                       │
├─────────────────────────────────────────────────────┤
│ Supabase PostgreSQL │ Storage │ pgvector            │
└─────────────────────────────────────────────────────┘
```

---

# 4. KNOWLEDGE ENGINE

Knowledge Engine bertanggung jawab membuat AI memahami materi pengguna.

## Input yang dapat didukung

Tahap awal:

- PDF
- TXT
- DOCX
- PPTX

Tahap berikutnya:

- Gambar
- Scan dokumen
- Foto catatan
- Audio
- Video/transcript

---

# 5. DOCUMENT PROCESSING PIPELINE

Ketika pengguna meng-upload PDF:

```text
PDF
 ↓
File validation
 ↓
Text extraction
 ↓
OCR jika diperlukan
 ↓
Document cleaning
 ↓
Document structure detection
 ↓
Chunking
 ↓
Metadata generation
 ↓
Embedding
 ↓
Vector database
 ↓
Knowledge Base
```

Sistem harus mempertahankan metadata penting seperti:

- document_id
- file_name
- page_number
- section
- heading
- chunk_index
- source_text

Tujuannya agar AI dapat memberikan citation/source yang akurat.

---

# 6. RAG — RETRIEVAL AUGMENTED GENERATION

Flowspace AI sebaiknya menggunakan RAG untuk pertanyaan berbasis materi.

Jangan melakukan:

```text
User question
 ↓
Kirim seluruh PDF ke LLM
 ↓
Answer
```

Gunakan:

```text
User question
 ↓
Query embedding
 ↓
Vector search
 ↓
Relevant chunks
 ↓
Context construction
 ↓
LLM
 ↓
Answer + sources
```

Contoh:

User:

> Jelaskan hukum Newton kedua.

Sistem mencari bagian materi yang relevan.

AI kemudian menjawab berdasarkan sumber tersebut dan dapat menampilkan:

```text
Source:
Physics Chapter 3
Page 12
```

Jika jawaban tidak ditemukan dalam sumber, AI harus dapat membedakan antara:

- informasi dari materi
- pengetahuan umum
- informasi yang tidak diketahui

AI tidak boleh berpura-pura bahwa sebuah informasi berasal dari dokumen jika sebenarnya tidak ada di dokumen.

---

# 7. AI TUTOR

AI Tutor adalah antarmuka utama untuk berinteraksi dengan materi.

Mode yang disarankan:

```text
Explain
Summarize
Simplify
Give Example
Deep Dive
Quiz Me
Help Me Recall
```

Contoh:

### Explain

> Jelaskan konsep ini.

### Simplify

> Jelaskan seperti untuk pemula.

### Give Example

> Berikan contoh soal.

### Deep Dive

> Jelaskan lebih mendalam.

### Quiz Me

> Uji pemahaman saya.

AI harus dapat menggunakan konteks:

- Subject
- Document
- Topic
- Note
- Learning progress

---

# 8. AI SUMMARY

Setelah dokumen diproses, sistem dapat membuat:

```text
Document Summary
 ↓
Chapter Summary
 ↓
Topic Summary
 ↓
Key Concepts
 ↓
Important Terms
 ↓
Important Formulas
```

Output harus terstruktur dan mudah dibaca.

Contoh:

```text
# Newton's Laws

## Key Idea
...

## Important Concepts
- Inertia
- Force
- Mass
- Acceleration

## Formula
F = m × a

## Important Notes
...
```

---

# 9. AI NOTES

AI dapat mengubah materi menjadi notes.

Notes harus dapat menyimpan:

- title
- content
- source document
- source page
- related subject
- creation date
- update date

Contoh:

```text
Physics — Newton's Second Law

Newton's second law describes the relationship
between force, mass, and acceleration.

F = m × a

Sources:
Physics Chapter 3 — Page 12
Physics Chapter 3 — Page 14
```

Jika memungkinkan, source harus dapat diklik untuk membuka bagian dokumen terkait.

---

# 10. QUIZ ENGINE

Quiz Engine mengubah materi menjadi pertanyaan.

Jenis soal:

- Multiple Choice
- True / False
- Short Answer
- Fill in the Blank
- Matching
- Calculation / Problem Solving

Contoh:

```text
Question:
What happens when the net force on an object increases?

A. Acceleration decreases
B. Acceleration increases
C. Mass increases
D. Nothing changes
```

AI harus menghasilkan structured output, bukan HTML bebas.

Contoh konsep:

```json
{
  "question": "...",
  "type": "multiple_choice",
  "options": ["A", "B", "C", "D"],
  "correct_answer": "B",
  "explanation": "...",
  "source": {
    "document_id": "...",
    "page": 12
  },
  "difficulty": "medium",
  "topic": "Newton's Second Law"
}
```

---

# 11. ACTIVE RECALL

Active Recall adalah komponen penting dari sistem belajar.

Alurnya:

```text
Question
 ↓
User Answer
 ↓
Evaluate
 ↓
Correct?
 ├── YES → Continue
 └── NO
       ↓
     Hint
       ↓
     Try Again
       ↓
     Explanation
```

AI dapat menyediakan:

```text
Give me a hint
Explain this
Make it simpler
Show an example
Try again
Make it harder
```

AI sebaiknya tidak langsung memberikan jawaban ketika pengguna meminta bantuan. Berikan bantuan bertahap jika mode belajar membutuhkan active recall.

---

# 12. ADAPTIVE LEARNING

Setiap hasil belajar dapat digunakan untuk memperbarui profil kemampuan pengguna.

Contoh:

```text
Mathematics
│
├── Algebra              92%
├── Quadratic Equation   71%
├── Functions            45%
└── Statistics           80%
```

Sistem dapat mengklasifikasikan:

```text
Strong
Developing
Needs Attention
```

Data ini kemudian menjadi input AI Study Coach.

---

# 13. LEARNING PROFILE

Flowspace AI perlu memiliki konsep Learning Profile.

Contoh:

```text
User
│
├── Subjects
│
├── Topics
│
├── Performance
│
├── Study Time
│
├── Quiz Accuracy
│
├── Recall Performance
│
├── Weak Areas
│
├── Strong Areas
│
└── Study Patterns
```

Profil ini tidak harus dibuat sebagai satu tabel besar. Data dapat berasal dari beberapa tabel dan dihitung menjadi profile/analytics.

---

# 14. FLASHCARD ENGINE

AI dapat membuat flashcards dari materi.

Contoh:

```text
FRONT:
Apa fungsi mitokondria?

BACK:
Menghasilkan energi dalam bentuk ATP.
```

Namun flashcard tidak cukup hanya dibuat.

Simpan:

- flashcard
- topic
- difficulty
- review history
- correct/wrong
- confidence
- next review date

---

# 15. SPACED REPETITION

Flashcard dapat menggunakan konsep spaced repetition.

Contoh:

```text
Card A
Easy
→ review in 7 days

Card B
Hard
→ review tomorrow

Card C
Good
→ review in 3 days
```

Tahap awal dapat menggunakan algoritma sederhana.

Tahap berikutnya dapat menggunakan algoritma spaced repetition yang lebih matang.

---

# 16. MINDMAP ENGINE

AI menghasilkan struktur konsep.

Contoh:

```text
Newton's Laws
│
├── First Law
│   ├── Inertia
│   └── Equilibrium
│
├── Second Law
│   ├── Force
│   ├── Mass
│   └── Acceleration
│
└── Third Law
    ├── Action
    └── Reaction
```

LLM sebaiknya menghasilkan JSON terstruktur.

Frontend kemudian merendernya menggunakan graph/mindmap component.

Jangan meminta LLM menghasilkan SVG/HTML secara langsung.

---

# 17. AI STUDY COACH

AI Study Coach adalah lapisan yang membedakan Flowspace AI dari AI PDF reader biasa.

AI Coach membaca:

```text
Upcoming Exams
Assignments
Subjects
Goals
Study Sessions
Learning Progress
Quiz Performance
Weak Topics
Study History
```

Kemudian membuat rekomendasi.

Contoh:

```text
Good evening!

Your Mathematics exam is in 6 days.

You are strongest in Algebra,
but Functions is currently your weakest topic.

Recommended today:

15 min — Review Functions
20 min — Practice Problems
10 min — Active Recall
```

---

# 18. AI STUDY PLAN

AI dapat membuat rencana berdasarkan deadline.

Contoh:

```text
Exam:
Mathematics
September 7

Days remaining:
6
```

AI membuat:

```text
Day 1
Review concepts — 25m

Day 2
Worked examples — 30m

Day 3
Active recall — 20m

Day 4
Practice problems — 40m

Day 5
Weak topic review — 30m

Day 6
Mock quiz — 45m
```

Jika sistem kalender/jadwal sudah tersedia, study plan dapat diubah menjadi Study Sessions.

AI tidak boleh menjadwalkan sesuatu tanpa memperhatikan:

- existing schedule
- available time
- existing study sessions
- deadlines
- user preferences jika tersedia

---

# 19. HUBUNGAN DENGAN ACADEMIC

Flowspace Academic sudah memiliki konsep:

```text
Subjects
Assignments
Exams
Goals
Study Sessions
Analytics
```

AI harus terintegrasi dengan semuanya.

Contoh:

```text
Exam
 ↓
Subject
 ↓
Topics
 ↓
Learning Materials
 ↓
Quiz Performance
 ↓
Weak Topics
 ↓
AI Study Plan
 ↓
Study Session
 ↓
Analytics
```

Dengan demikian AI tidak menjadi fitur terpisah.

---

# 20. SUBJECT-CENTRIC LEARNING

Setiap Subject dapat menjadi pusat pembelajaran.

Contoh:

```text
Mathematics

Overview
Assignments
Exams
Study Sessions
Notes
Materials
AI Tutor
Progress
```

AI dapat menggunakan semua konteks tersebut.

Misalnya:

> Saya punya ujian Matematika 5 hari lagi. Apa yang harus saya pelajari?

AI membaca subject + exam + study history + learning progress.

---

# 21. DATA MODEL

Struktur awal yang disarankan:

```text
users
subjects
notes
documents
document_chunks
assignments
exams
goals
study_sessions

ai_conversations
ai_messages

quizzes
quiz_questions
quiz_attempts

flashcards
flashcard_reviews

learning_topics
learning_progress

ai_recommendations
study_plans
study_plan_items
```

Tidak semua tabel harus dibuat sekaligus.

---

# 22. DATA RELATIONSHIP

Konsep relasi:

```text
User
 │
 ├── Subjects
 │      │
 │      ├── Assignments
 │      ├── Exams
 │      ├── Goals
 │      ├── Study Sessions
 │      ├── Notes
 │      └── Learning Topics
 │
 ├── Documents
 │      └── Document Chunks
 │
 ├── AI Conversations
 │      └── AI Messages
 │
 ├── Quizzes
 │      ├── Questions
 │      └── Attempts
 │
 ├── Flashcards
 │      └── Reviews
 │
 ├── Learning Progress
 │
 └── Study Plans
```

---

# 23. TEKNOLOGI YANG DIBUTUHKAN

## Frontend

- Next.js
- React
- TypeScript
- Existing Flowspace UI system

## Backend

- Next.js server/API
- Server-side AI requests
- Background document processing

## Database

- Supabase PostgreSQL

## Authentication

- Supabase Auth

## Storage

- Supabase Storage

## Vector Search

- PostgreSQL + pgvector / Supabase vector capabilities

## AI

- LLM API
- Embedding model
- OCR capability jika diperlukan

## Visualization

- Existing chart system
- Graph/mindmap library jika dibutuhkan

---

# 24. AI SERVICE LAYER

Jangan menaruh seluruh AI logic langsung di UI component.

Gunakan service layer.

Konsep:

```text
Frontend
 ↓
AI API / Server Action
 ↓
AI Service
 ├── Tutor Service
 ├── Summary Service
 ├── Quiz Service
 ├── Flashcard Service
 ├── Mindmap Service
 ├── Recommendation Service
 └── Study Plan Service
 ↓
LLM / Embedding
```

Hal ini membuat sistem lebih mudah dirawat.

---

# 25. STRUCTURED AI OUTPUT

Untuk fitur seperti:

- Quiz
- Flashcards
- Mindmap
- Study Plan
- Recommendations

AI harus menghasilkan structured JSON.

Jangan bergantung pada free-form text.

Contoh Study Plan:

```json
{
  "title": "Mathematics Exam Preparation",
  "days": [
    {
      "date": "2026-09-02",
      "items": [
        {
          "topic": "Functions",
          "duration_minutes": 20,
          "activity": "review"
        }
      ]
    }
  ]
}
```

Backend kemudian melakukan validation sebelum data disimpan.

---

# 26. AI SAFETY & RELIABILITY

AI harus memiliki beberapa guardrail:

## Source grounding

Untuk pertanyaan tentang dokumen, prioritaskan sumber yang ditemukan melalui RAG.

## No fabricated citations

AI tidak boleh membuat nomor halaman palsu.

## Uncertainty

Jika informasi tidak ditemukan:

> "Saya tidak menemukan informasi tersebut di materi yang kamu berikan."

## Structured validation

JSON dari AI harus divalidasi sebelum masuk database.

## Permission

User hanya boleh mengakses:

- dokumen miliknya
- notes miliknya
- learning data miliknya

Row Level Security harus tetap diterapkan.

---

# 27. COST CONTROL

Jangan mengirim seluruh dokumen ke model setiap kali user bertanya.

Gunakan:

```text
Document
 ↓
Chunk
 ↓
Embedding
 ↓
Vector search
 ↓
Top relevant chunks
 ↓
LLM
```

Gunakan model sesuai kebutuhan.

Contoh:

```text
Embedding
→ model embedding

Simple summary
→ model lebih murah

Complex reasoning
→ model lebih kuat

Quiz generation
→ model yang mendukung structured output
```

Tambahkan batas:

- maximum document size
- maximum tokens
- rate limiting
- per-user usage limits
- caching jika relevan

---

# 28. ASYNCHRONOUS DOCUMENT PROCESSING

Upload PDF besar sebaiknya tidak membuat request web tetap terbuka sampai selesai.

Gunakan konsep:

```text
Upload
 ↓
Create processing job
 ↓
Return status
 ↓
Background processing
 ↓
Extract
 ↓
Chunk
 ↓
Embed
 ↓
Ready
```

Status:

```text
uploaded
processing
ready
failed
```

UI dapat menampilkan:

```text
Processing your document...

████████████░░░░ 72%
```

---

# 29. AI CHAT CONTEXT

AI Chat perlu mengetahui konteks percakapan.

Minimal:

```text
conversation
 ├── user
 ├── subject
 ├── document
 ├── topic
 └── messages
```

Namun jangan memasukkan seluruh history tanpa batas.

Gunakan:

- recent messages
- summarized conversation context
- retrieved document chunks

---

# 30. LEARNING ANALYTICS

Analytics dapat mengukur:

```text
Study Time
Quiz Accuracy
Topics Completed
Recall Accuracy
Flashcard Reviews
Weak Topics
Strong Topics
Consistency
Exam Readiness
```

Contoh:

```text
Mathematics
──────────────

Overall        68%

Strong
Algebra        92%

Developing
Statistics     74%

Needs Attention
Functions      45%
```

---

# 31. EXAM READINESS

Tahap lanjutan dapat membuat:

```text
Exam Readiness
```

Contoh:

```text
Mathematics Exam

Readiness
72%

Concepts       80%
Practice       65%
Recall         70%
Consistency    75%
```

Nilai harus dijelaskan sebagai estimasi berdasarkan data belajar, bukan jaminan nilai ujian.

---

# 32. AI RECOMMENDATION ENGINE

Recommendation Engine dapat mempertimbangkan:

```text
Urgency
+
Weakness
+
Importance
+
Recent performance
+
Study history
+
Available time
```

Contoh prioritas:

```text
1. Exam in 2 days + weak topic
2. Overdue assignment
3. Weak topic with repeated mistakes
4. Upcoming exam topic
5. Routine review
```

---

# 33. FEEDBACK LOOP

Sistem ideal:

```text
User studies
 ↓
Study Session recorded
 ↓
Quiz result
 ↓
Learning progress updated
 ↓
Weak topics detected
 ↓
AI recommendation updated
 ↓
New study plan
 ↓
User studies again
```

Ini adalah inti dari adaptive learning.

---

# 34. MVP ROADMAP

## PHASE 1 — AI CORE

Prioritas:

```text
1. AI infrastructure
2. PDF upload
3. Document processing
4. Embeddings
5. Vector search
6. RAG
7. AI Chat
8. AI Summary
9. AI Notes
10. AI Quiz
11. Active Recall
12. Save quiz results
```

Target:

> User dapat meng-upload materi dan benar-benar belajar berdasarkan materi tersebut.

---

# 35. PHASE 2 — LEARNING TOOLS

Tambahkan:

```text
Flashcards
Flashcard reviews
Spaced repetition
Better quiz modes
AI hints
Difficulty adjustment
Topic detection
Learning progress
```

Target:

> User tidak hanya membaca, tetapi aktif mengingat dan berlatih.

---

# 36. PHASE 3 — ADAPTIVE LEARNING

Tambahkan:

```text
Learning Profile
Weak Topics
Strong Topics
Adaptive Recommendations
Study Plan
Exam Readiness
```

Target:

> AI mulai memahami kemampuan pengguna.

---

# 37. PHASE 4 — AI STUDY COACH

Integrasikan penuh:

```text
Academic
Tasks
Notes
Study Sessions
Goals
Analytics
AI
```

AI mulai memberikan:

```text
Daily recommendations
Exam preparation
Study scheduling
Weak-topic review
Progress insights
```

Target:

> Flowspace AI menjadi personal study coach.

---

# 38. PHASE 5 — ADVANCED AI

Fitur masa depan:

```text
Mindmap
AI-generated practice sets
Voice tutor
Audio learning
AI podcast
Image understanding
Handwritten notes
Video transcript learning
Personalized teaching style
Advanced spaced repetition
```

Fitur-fitur ini bukan prioritas MVP.

---

# 39. CONTOH USER JOURNEY

## Step 1

User membuat Subject:

```text
Physics
```

## Step 2

User upload:

```text
Physics Chapter 3.pdf
```

## Step 3

Flowspace memproses:

```text
PDF
 ↓
Chunks
 ↓
Embeddings
 ↓
Knowledge Base
```

## Step 4

AI membuat:

```text
Summary
Notes
Topics
Quiz
Flashcards
```

## Step 5

User bertanya:

> Jelaskan Newton's Second Law.

AI menjawab berdasarkan materi.

## Step 6

User melakukan quiz.

Hasil:

```text
7/10
```

## Step 7

AI mendeteksi:

```text
Weak topic:
Force vs Acceleration
```

## Step 8

AI merekomendasikan:

```text
Review Force vs Acceleration — 15m
Practice 5 questions — 15m
```

## Step 9

User melakukan Study Session.

## Step 10

Analytics diperbarui.

## Step 11

AI Coach menggunakan data baru untuk rekomendasi berikutnya.

---

# 40. CONTOH AI COACH

```text
Good evening!

You have a Mathematics exam in 6 days.

Your current progress is 68%.

You're strong in:
✓ Algebra

You need more practice in:
⚠ Functions

Recommended today:

20 min
Review Functions

15 min
Practice Problems

10 min
Active Recall

Estimated total:
45 minutes
```

Jika study session selesai:

```text
Session completed ✓

You improved your Functions quiz
accuracy from 45% → 62%.

Keep going.
```

---

# 41. INTEGRASI DENGAN STUDY SESSION

AI recommendation harus dapat menghasilkan Study Session.

Contoh:

```text
AI Recommendation
 ↓
"Review Functions — 20m"
 ↓
Create Study Session
 ↓
User starts timer
 ↓
Session completed
 ↓
Study time recorded
```

Dengan demikian AI menghasilkan tindakan nyata, bukan hanya teks rekomendasi.

---

# 42. INTEGRASI DENGAN ASSIGNMENT

Contoh:

```text
Assignment:
Physics Worksheet

Due:
September 4
```

AI dapat memberikan:

```text
Recommended preparation:

1. Review Newton's Laws — 15m
2. Read examples — 10m
3. Solve practice problems — 20m
```

Jika assignment selesai, AI dapat menggunakan status tersebut untuk memperbarui context.

---

# 43. INTEGRASI DENGAN EXAM

Contoh:

```text
Exam:
Mathematics
September 7
```

AI menghitung:

```text
Days remaining
+
Learning progress
+
Weak topics
+
Study history
```

Kemudian membuat preparation plan.

---

# 44. UI / UX AI

AI sebaiknya tidak hanya memiliki satu halaman chat.

Gunakan beberapa entry point:

```text
AI Tutor
AI Study Coach
Ask about this material
Quiz me
Generate flashcards
Summarize
Explain
```

Contoh di Subject:

```text
Mathematics

[ AI Tutor ]

[ Generate Quiz ]

[ Create Flashcards ]

[ Study Summary ]
```

---

# 45. AI HOME / DASHBOARD

Di masa depan dapat dibuat:

```text
AI Study Coach

Today's Focus

1. Mathematics — Functions
   20 min

2. Physics — Newton's Laws
   15 min

3. English — Vocabulary
   10 min

[ Start Recommended Session ]
```

Tambahkan alasan rekomendasi:

> Recommended because your exam is in 5 days and this topic is currently your weakest area.

---

# 46. DEVELOPMENT RULES

Saat mengimplementasikan sistem:

1. Jangan merusak fitur existing.
2. Jangan mengubah database tanpa alasan.
3. Gunakan existing components.
4. Gunakan existing design tokens.
5. Jangan hardcode data AI.
6. Jangan membuat fake analytics.
7. Semua AI-generated data harus tervalidasi.
8. Semua data user harus terisolasi.
9. Semua API key harus berada di server/environment variable.
10. Jangan expose secret API key di frontend.
11. Gunakan loading/error states.
12. Gunakan streaming untuk chat jika memungkinkan.
13. Gunakan background jobs untuk dokumen besar.
14. Log error tanpa menyimpan data sensitif secara berlebihan.
15. Pastikan sistem tetap dapat digunakan ketika AI service gagal.

---

# 47. ERROR STATES

AI harus memiliki state yang jelas.

Contoh:

```text
Processing document...
```

```text
Unable to process this document.
Try uploading another file.
```

```text
AI is temporarily unavailable.
Your existing data is safe.
```

```text
No relevant information was found
in the uploaded material.
```

Jangan menampilkan error teknis mentah kepada pengguna.

---

# 48. SECURITY

Minimal:

```text
Authentication
Authorization
Row Level Security
Private file storage
Server-side API keys
Rate limiting
Input validation
Output validation
File validation
```

User A tidak boleh dapat mengambil:

- document User B
- notes User B
- quiz User B
- learning progress User B

---

# 49. SCALABILITY

Arsitektur harus dirancang agar dapat berkembang.

Awal:

```text
Next.js
+
Supabase
+
LLM API
```

Kemudian dapat berkembang menjadi:

```text
Next.js
 ↓
API Layer
 ↓
AI Service
 ↓
Job Queue
 ↓
Document Processing Workers
 ↓
Supabase
 ↓
Vector Search
```

Jangan membangun microservices berlebihan di MVP.

Mulai modular secara kode, bukan kompleks secara infrastruktur.

---

# 50. PRIORITAS IMPLEMENTASI

Urutan yang direkomendasikan:

```text
[1] AI infrastructure
        ↓
[2] Document upload
        ↓
[3] Document processing
        ↓
[4] Embedding + vector search
        ↓
[5] RAG
        ↓
[6] AI Tutor
        ↓
[7] Summary
        ↓
[8] AI Notes
        ↓
[9] Quiz
        ↓
[10] Active Recall
        ↓
[11] Learning Progress
        ↓
[12] Flashcards
        ↓
[13] Spaced Repetition
        ↓
[14] AI Recommendations
        ↓
[15] Study Plan
        ↓
[16] AI Study Coach
```

---

# 51. DEFINITION OF DONE — MVP

MVP dianggap berhasil jika pengguna dapat:

- membuat/login account
- membuat Subject
- upload PDF
- sistem memproses PDF
- sistem membuat searchable knowledge base
- bertanya kepada AI berdasarkan PDF
- menerima jawaban dengan source
- membuat summary
- membuat AI Notes
- generate quiz
- mengerjakan quiz
- mendapatkan evaluasi
- menggunakan hint
- melihat hasil belajar
- menyimpan progress

Dan yang paling penting:

```text
Materi
 ↓
AI
 ↓
Belajar
 ↓
Evaluasi
 ↓
Progress
```

harus benar-benar berjalan end-to-end.

---

# 52. END GOAL

Tujuan akhir Flowspace AI:

> **Bukan menjadi chatbot yang bisa menjawab pertanyaan siswa.**

Tetapi:

> **Menjadi personal learning system yang memahami apa yang sedang dipelajari pengguna, apa yang belum mereka pahami, kapan mereka harus belajar, dan aktivitas apa yang paling membantu mereka berkembang.**

Arsitektur akhirnya:

```text
                         FLOWSPACE
                            │
             ┌──────────────┴──────────────┐
             │                             │
         WORKSPACE                     ACADEMIC
             │                             │
      Projects / Tasks          Subjects / Exams / Goals
             │                             │
             └──────────────┬──────────────┘
                            │
                            ▼
                    ┌───────────────┐
                    │ FLOWSPACE AI  │
                    └───────┬───────┘
                            │
             ┌──────────────┼──────────────┐
             │              │              │
          KNOWLEDGE       TUTOR         COACH
           ENGINE           │              │
             │              │              │
          Documents       Quiz          Planning
          RAG             Notes         Recommend
          Sources         Recall        Analyze
             │              │              │
             └──────────────┼──────────────┘
                            │
                            ▼
                    LEARNING PROFILE
                            │
                            ▼
                    PERSONALIZED PLAN
                            │
                            ▼
                     STUDY SESSION
                            │
                            ▼
                         ANALYTICS
                            │
                            └───────────────┐
                                            │
                                            ▼
                                      FLOWSPACE AI
```

---

# 53. RINGKASAN

Flowspace AI membutuhkan **empat lapisan utama**:

### 1. Knowledge Layer
Membuat AI memahami materi.

```text
Upload → Extract → Chunk → Embed → Vector DB → RAG
```

### 2. Learning Layer
Mengubah materi menjadi aktivitas belajar.

```text
Summary
Notes
Quiz
Flashcards
Recall
Mindmap
```

### 3. Intelligence Layer
Memahami kemampuan pengguna.

```text
Quiz Result
Study Time
Recall
Weak Topics
Strong Topics
Learning Progress
```

### 4. Coaching Layer
Mengambil keputusan belajar berikutnya.

```text
Exam
+
Deadline
+
Weakness
+
Progress
+
Available Time
        ↓
AI Recommendation
        ↓
Study Plan
        ↓
Study Session
```

Keempat lapisan tersebut kemudian membentuk feedback loop:

```text
LEARN
 ↓
PRACTICE
 ↓
MEASURE
 ↓
UNDERSTAND
 ↓
RECOMMEND
 ↓
LEARN AGAIN
```

Inilah fondasi **Flowspace AI Learning Engine**.
