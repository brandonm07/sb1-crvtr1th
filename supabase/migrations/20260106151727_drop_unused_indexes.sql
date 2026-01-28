/*
  # Drop Unused Indexes

  This migration removes indexes that are not currently being used.
  These can be re-added later if query performance requires them.

  1. Dropped Indexes
    - idx_members_status (members table)
    - idx_members_email (members table)
    - idx_sermons_status (sermons table)
    - idx_tasks_completed (tasks table)
    - idx_tasks_category (tasks table)
    - idx_prayer_requests_answered (prayer_requests table)
    - idx_donations_member_id (donations table)
    - idx_donations_type (donations table)
    - idx_donations_year (donations table)
    - idx_sermon_notes_sermon_id (sermon_notes table)
    - idx_sermon_notes_category (sermon_notes table)
    - idx_ai_chat_history_sermon_id (ai_chat_history table)
    - idx_bible_bookmarks_sermon_id (bible_bookmarks table)

  2. Notes
    - These indexes may need to be re-added as the application scales
    - Primary key and foreign key indexes are preserved
*/

DROP INDEX IF EXISTS idx_members_status;
DROP INDEX IF EXISTS idx_members_email;
DROP INDEX IF EXISTS idx_sermons_status;
DROP INDEX IF EXISTS idx_tasks_completed;
DROP INDEX IF EXISTS idx_tasks_category;
DROP INDEX IF EXISTS idx_prayer_requests_answered;
DROP INDEX IF EXISTS idx_donations_member_id;
DROP INDEX IF EXISTS idx_donations_type;
DROP INDEX IF EXISTS idx_donations_year;
DROP INDEX IF EXISTS idx_sermon_notes_sermon_id;
DROP INDEX IF EXISTS idx_sermon_notes_category;
DROP INDEX IF EXISTS idx_ai_chat_history_sermon_id;
DROP INDEX IF EXISTS idx_bible_bookmarks_sermon_id;