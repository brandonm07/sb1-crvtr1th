/*
  # Add photo and address fields to members

  1. Changes to `members` table
    - `photo_url` (text) - URL to member's profile photo
    - `address_line1` (text) - Street address
    - `address_line2` (text) - Apt/Suite/Unit
    - `city` (text) - City
    - `state` (text) - State/Province
    - `zip_code` (text) - ZIP/Postal code

  2. Notes
    - All new fields are optional with empty string defaults
    - Photo URL will store Supabase Storage URLs
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'members' AND column_name = 'photo_url'
  ) THEN
    ALTER TABLE members ADD COLUMN photo_url text DEFAULT '' NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'members' AND column_name = 'address_line1'
  ) THEN
    ALTER TABLE members ADD COLUMN address_line1 text DEFAULT '' NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'members' AND column_name = 'address_line2'
  ) THEN
    ALTER TABLE members ADD COLUMN address_line2 text DEFAULT '' NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'members' AND column_name = 'city'
  ) THEN
    ALTER TABLE members ADD COLUMN city text DEFAULT '' NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'members' AND column_name = 'state'
  ) THEN
    ALTER TABLE members ADD COLUMN state text DEFAULT '' NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'members' AND column_name = 'zip_code'
  ) THEN
    ALTER TABLE members ADD COLUMN zip_code text DEFAULT '' NOT NULL;
  END IF;
END $$;