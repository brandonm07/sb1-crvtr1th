/*
  # Update Donation Fund Types

  1. Changes
    - Updates the donation_type check constraint to include new fund types
    - New fund types: mission, boy_scouts, daughters_of_antioch
    - Removed fund types: missions, special, other

  2. Notes
    - This migration updates any existing data that used old fund types
    - mission replaces missions
    - boy_scouts and daughters_of_antioch are new categories
*/

DO $$
BEGIN
  UPDATE donations SET donation_type = 'mission' WHERE donation_type = 'missions';
  UPDATE donations SET donation_type = 'tithe' WHERE donation_type IN ('special', 'other');
END $$;

ALTER TABLE donations DROP CONSTRAINT IF EXISTS donations_donation_type_check;

ALTER TABLE donations ADD CONSTRAINT donations_donation_type_check 
  CHECK (donation_type IN ('tithe', 'offering', 'building_fund', 'mission', 'boy_scouts', 'daughters_of_antioch'));
