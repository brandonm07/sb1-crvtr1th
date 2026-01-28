/*
  # Add Foreign Key Indexes

  This migration adds indexes on foreign key columns to improve query performance
  when joining tables or looking up related records.

  1. New Indexes
    - idx_ai_chat_history_sermon_id - for ai_chat_history.sermon_id FK
    - idx_bible_bookmarks_sermon_id - for bible_bookmarks.sermon_id FK
    - idx_donations_member_id - for donations.member_id FK
    - idx_sermon_notes_sermon_id - for sermon_notes.sermon_id FK

  2. Notes
    - Foreign key columns should always be indexed for optimal JOIN performance
    - These indexes support the foreign key constraints on these tables
*/

CREATE INDEX IF NOT EXISTS idx_ai_chat_history_sermon_id ON ai_chat_history(sermon_id);
CREATE INDEX IF NOT EXISTS idx_bible_bookmarks_sermon_id ON bible_bookmarks(sermon_id);
CREATE INDEX IF NOT EXISTS idx_donations_member_id ON donations(member_id);
CREATE INDEX IF NOT EXISTS idx_sermon_notes_sermon_id ON sermon_notes(sermon_id);