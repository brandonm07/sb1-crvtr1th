/*
  # Add Mobile Phone to Members

  1. Changes
    - Add `mobile_phone` column to members table for texting
    - Rename existing `phone` to be home/office phone
    - Mobile phone is the preferred contact for text messages

  2. Notes
    - Allows one-click care messages to text the correct number
*/

ALTER TABLE members 
ADD COLUMN IF NOT EXISTS mobile_phone text DEFAULT '' NOT NULL;