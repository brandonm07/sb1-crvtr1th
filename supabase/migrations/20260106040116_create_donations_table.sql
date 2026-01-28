/*
  # Create donations tracking table for accurate financial records

  1. New Tables
    - `donations`
      - `id` (uuid, primary key) - Unique donation ID
      - `member_id` (uuid, foreign key) - Reference to member who gave
      - `amount` (numeric) - Donation amount in dollars/cents (precise decimal)
      - `donation_date` (date) - Date the donation was received
      - `donation_type` (text) - Type: tithe, offering, building_fund, missions, special, other
      - `payment_method` (text) - Method: cash, check, credit_card, debit_card, ach, online
      - `check_number` (text) - Check number if paid by check
      - `fund_designation` (text) - Specific fund if designated (e.g., "Youth Mission Trip")
      - `tax_deductible` (boolean) - Whether donation is tax deductible (default true)
      - `notes` (text) - Any additional notes
      - `receipt_sent` (boolean) - Whether a receipt was sent
      - `receipt_sent_date` (date) - When receipt was sent
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

  2. Security
    - Enable RLS on `donations` table
    - Add policies for authenticated users to manage donations

  3. Notes
    - Using numeric type for amount ensures precise decimal calculations (critical for financials)
    - All donation types and payment methods are tracked for accurate reporting
    - Check numbers stored for reconciliation
    - Receipt tracking for compliance
*/

CREATE TABLE IF NOT EXISTS donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  amount numeric(10, 2) NOT NULL CHECK (amount > 0),
  donation_date date NOT NULL DEFAULT CURRENT_DATE,
  donation_type text NOT NULL DEFAULT 'tithe' CHECK (donation_type IN ('tithe', 'offering', 'building_fund', 'missions', 'special', 'other')),
  payment_method text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'check', 'credit_card', 'debit_card', 'ach', 'online', 'other')),
  check_number text DEFAULT '',
  fund_designation text DEFAULT '',
  tax_deductible boolean NOT NULL DEFAULT true,
  notes text DEFAULT '',
  receipt_sent boolean NOT NULL DEFAULT false,
  receipt_sent_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_donations_member_id ON donations(member_id);
CREATE INDEX IF NOT EXISTS idx_donations_date ON donations(donation_date);
CREATE INDEX IF NOT EXISTS idx_donations_type ON donations(donation_type);
CREATE INDEX IF NOT EXISTS idx_donations_year ON donations(EXTRACT(YEAR FROM donation_date));

ALTER TABLE donations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view all donations"
  ON donations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert donations"
  ON donations FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update donations"
  ON donations FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete donations"
  ON donations FOR DELETE
  TO authenticated
  USING (true);