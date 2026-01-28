/*
  # Pastor AI Assistant for Sermon Preparation

  1. New Tables
    - `sermon_notes`
      - `id` (uuid, primary key)
      - `sermon_id` (uuid, foreign key to sermons, nullable for general notes)
      - `title` (text) - Note title
      - `content` (text) - Note content
      - `category` (text) - research, outline, illustration, greek, hebrew, commentary, application
      - `scripture_ref` (text) - Associated scripture reference
      - `tags` (text array) - Tags for organization
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `ai_chat_history`
      - `id` (uuid, primary key)
      - `sermon_id` (uuid, foreign key to sermons, nullable)
      - `role` (text) - user or assistant
      - `content` (text) - Message content
      - `context` (text) - Context like scripture reference being discussed
      - `created_at` (timestamptz)
    
    - `bible_bookmarks`
      - `id` (uuid, primary key)
      - `sermon_id` (uuid, foreign key to sermons, nullable)
      - `reference` (text) - e.g., "John 3:16"
      - `note` (text) - Personal note about this verse
      - `highlight_color` (text) - For visual organization
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
*/

-- Sermon notes table
CREATE TABLE IF NOT EXISTS sermon_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sermon_id uuid REFERENCES sermons(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text DEFAULT '',
  category text DEFAULT 'general',
  scripture_ref text DEFAULT '',
  tags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sermon_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view sermon_notes"
  ON sermon_notes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert sermon_notes"
  ON sermon_notes FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update sermon_notes"
  ON sermon_notes FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete sermon_notes"
  ON sermon_notes FOR DELETE
  TO authenticated
  USING (true);

-- AI chat history table
CREATE TABLE IF NOT EXISTS ai_chat_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sermon_id uuid REFERENCES sermons(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL,
  context text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_chat_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view ai_chat_history"
  ON ai_chat_history FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert ai_chat_history"
  ON ai_chat_history FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete ai_chat_history"
  ON ai_chat_history FOR DELETE
  TO authenticated
  USING (true);

-- Bible bookmarks table
CREATE TABLE IF NOT EXISTS bible_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sermon_id uuid REFERENCES sermons(id) ON DELETE CASCADE,
  reference text NOT NULL,
  note text DEFAULT '',
  highlight_color text DEFAULT 'yellow',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bible_bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view bible_bookmarks"
  ON bible_bookmarks FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert bible_bookmarks"
  ON bible_bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update bible_bookmarks"
  ON bible_bookmarks FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete bible_bookmarks"
  ON bible_bookmarks FOR DELETE
  TO authenticated
  USING (true);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_sermon_notes_sermon_id ON sermon_notes(sermon_id);
CREATE INDEX IF NOT EXISTS idx_sermon_notes_category ON sermon_notes(category);
CREATE INDEX IF NOT EXISTS idx_ai_chat_history_sermon_id ON ai_chat_history(sermon_id);
CREATE INDEX IF NOT EXISTS idx_bible_bookmarks_sermon_id ON bible_bookmarks(sermon_id);