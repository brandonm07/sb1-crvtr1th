/*
  # Create Pastor Tools Tables

  1. New Tables
    - `care_message_templates` - Pre-written message templates for quick sends
      - `id` (uuid, primary key)
      - `name` (text) - Template name like "Thinking of You"
      - `subject` (text) - Email subject line
      - `body` (text) - Message body with placeholders like {name}
      - `category` (text) - encouragement, illness, bereavement, birthday, etc.
      - `is_active` (boolean) - Whether template is available for use
      
    - `care_messages_sent` - Log of all care messages sent
      - `id` (uuid, primary key)
      - `member_id` (uuid) - Member who received message
      - `template_id` (uuid) - Template used (nullable if custom)
      - `message_type` (text) - 'email' or 'text'
      - `subject` (text) - Actual subject sent
      - `body` (text) - Actual message sent
      - `sent_at` (timestamptz) - When message was sent
      - `sent_by` (uuid) - Profile id of sender
      
    - `delegation_queue` - Tasks that can be delegated to others
      - `id` (uuid, primary key)
      - `title` (text) - Task description
      - `description` (text) - Detailed notes
      - `priority` (text) - low, medium, high, urgent
      - `status` (text) - pending, assigned, completed
      - `created_by` (uuid) - Who created the task
      - `assigned_to` (text) - Name/role of assignee
      - `due_date` (date) - When task is due
      - `completed_at` (timestamptz) - When completed
      
    - `sabbath_settings` - Pastor's sabbath/rest day configuration
      - `id` (uuid, primary key)
      - `profile_id` (uuid) - Pastor's profile
      - `sabbath_day` (integer) - Day of week (0=Sunday, 6=Saturday)
      - `start_time` (time) - When sabbath starts
      - `end_time` (time) - When sabbath ends
      - `is_active` (boolean) - Whether sabbath mode is enabled
      - `auto_response_message` (text) - Message for non-emergencies
      - `emergency_contact` (text) - Who to contact for emergencies
      
    - `meeting_reports` - Cached meeting prep reports
      - `id` (uuid, primary key)
      - `report_type` (text) - 'elder_meeting', 'board_meeting', etc.
      - `report_date` (date) - Date report was generated
      - `content` (jsonb) - Report data
      - `generated_at` (timestamptz)
      - `generated_by` (uuid)

  2. Security
    - Enable RLS on all tables
    - Only authenticated users can access
    - Leadership roles have full access to pastor tools
*/

-- Care Message Templates
CREATE TABLE IF NOT EXISTS care_message_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  subject text NOT NULL DEFAULT '',
  body text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE care_message_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view active templates"
  ON care_message_templates FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Leadership can manage templates"
  ON care_message_templates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('senior_pastor', 'assistant_pastor', 'staff')
    )
  );

-- Care Messages Sent Log
CREATE TABLE IF NOT EXISTS care_messages_sent (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  template_id uuid REFERENCES care_message_templates(id) ON DELETE SET NULL,
  message_type text NOT NULL DEFAULT 'email' CHECK (message_type IN ('email', 'text')),
  subject text NOT NULL DEFAULT '',
  body text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  sent_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE care_messages_sent ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Leadership can view sent messages"
  ON care_messages_sent FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('senior_pastor', 'assistant_pastor', 'staff')
    )
  );

CREATE POLICY "Leadership can create sent messages"
  ON care_messages_sent FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('senior_pastor', 'assistant_pastor', 'staff')
    )
  );

-- Delegation Queue
CREATE TABLE IF NOT EXISTS delegation_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'completed')),
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_to text NOT NULL DEFAULT '',
  due_date date,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE delegation_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Leadership can manage delegation queue"
  ON delegation_queue FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('senior_pastor', 'assistant_pastor', 'staff')
    )
  );

-- Sabbath Settings
CREATE TABLE IF NOT EXISTS sabbath_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  sabbath_day integer NOT NULL DEFAULT 1 CHECK (sabbath_day >= 0 AND sabbath_day <= 6),
  start_time time NOT NULL DEFAULT '18:00',
  end_time time NOT NULL DEFAULT '18:00',
  is_active boolean NOT NULL DEFAULT false,
  auto_response_message text NOT NULL DEFAULT 'I am currently observing a rest day. For emergencies, please contact the church office.',
  emergency_contact text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(profile_id)
);

ALTER TABLE sabbath_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sabbath settings"
  ON sabbath_settings FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Users can manage own sabbath settings"
  ON sabbath_settings FOR ALL
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- Meeting Reports
CREATE TABLE IF NOT EXISTS meeting_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type text NOT NULL DEFAULT 'general',
  report_date date NOT NULL DEFAULT CURRENT_DATE,
  content jsonb NOT NULL DEFAULT '{}',
  generated_at timestamptz NOT NULL DEFAULT now(),
  generated_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE meeting_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Leadership can view meeting reports"
  ON meeting_reports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('senior_pastor', 'assistant_pastor', 'staff')
    )
  );

CREATE POLICY "Leadership can create meeting reports"
  ON meeting_reports FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('senior_pastor', 'assistant_pastor', 'staff')
    )
  );

-- Insert default care message templates
INSERT INTO care_message_templates (name, subject, body, category) VALUES
  ('Thinking of You', 'Thinking of You', 'Dear {name},

I just wanted you to know that you''ve been on my mind and in my prayers. Our church family cares about you deeply.

If there''s anything you need or if you''d like to talk, please don''t hesitate to reach out.

Grace and peace,
Pastor', 'encouragement'),
  ('Get Well Soon', 'Praying for Your Recovery', 'Dear {name},

I heard you''re not feeling well, and I wanted you to know that you''re in my prayers. May God''s healing hand be upon you and bring you comfort during this time.

Please let us know if there''s anything the church can do to help.

Wishing you a speedy recovery,
Pastor', 'illness'),
  ('Sympathy', 'With Deepest Sympathy', 'Dear {name},

Words cannot express how sorry I am for your loss. Please know that you and your family are in our prayers during this difficult time.

May God''s peace and comfort surround you. Our church family is here for you.

With heartfelt sympathy,
Pastor', 'bereavement'),
  ('Happy Birthday', 'Happy Birthday!', 'Dear {name},

Wishing you a wonderful birthday filled with God''s blessings! May this new year of life bring you joy, peace, and many reasons to celebrate.

Happy Birthday!
Pastor', 'birthday'),
  ('Welcome', 'Welcome to Our Church Family', 'Dear {name},

What a joy it is to welcome you to our church family! We''re so glad you''ve chosen to worship with us.

Please don''t hesitate to reach out if you have any questions or need anything at all. We''re here for you!

Warmly,
Pastor', 'welcome'),
  ('Thank You', 'Thank You for Your Service', 'Dear {name},

I wanted to take a moment to thank you for your faithful service to our church. Your dedication does not go unnoticed, and we are truly blessed to have you.

May God continue to bless you abundantly.

With gratitude,
Pastor', 'appreciation'),
  ('Missing You', 'We Miss You!', 'Dear {name},

We''ve noticed you haven''t been able to join us recently, and we just wanted you to know that you''re missed! Our church isn''t the same without you.

If there''s anything going on that we can help with, or if you just need someone to talk to, please reach out.

Looking forward to seeing you soon,
Pastor', 'reconnection'),
  ('Quick Check-In', 'Just Checking In', 'Hi {name},

Just wanted to check in and see how you''re doing. You''ve been on my mind lately.

Let me know if you need anything!

Pastor', 'general');

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_care_messages_sent_member ON care_messages_sent(member_id);
CREATE INDEX IF NOT EXISTS idx_care_messages_sent_sent_by ON care_messages_sent(sent_by);
CREATE INDEX IF NOT EXISTS idx_delegation_queue_status ON delegation_queue(status);
CREATE INDEX IF NOT EXISTS idx_delegation_queue_created_by ON delegation_queue(created_by);
CREATE INDEX IF NOT EXISTS idx_meeting_reports_type_date ON meeting_reports(report_type, report_date);