-- 00028: Kategori habit untuk filter chips & Discipline Distribution.
-- Validasi value ('routine' | 'academic' | 'health') dilakukan di dialog —
-- tanpa CHECK supaya menambah kategori tidak perlu migrasi baru.
ALTER TABLE habits ADD COLUMN category TEXT NOT NULL DEFAULT 'routine';
