/*
  # Consolidate Profiles RLS Policies

  This migration consolidates multiple permissive policies into single policies
  to avoid the "multiple permissive policies" warning and make access rules clearer.

  1. Changes
    - Drops separate SELECT policies and creates one combined policy
    - Drops separate UPDATE policies and creates one combined policy

  2. New Policies
    - SELECT: Users can view their own profile OR pastors can view all profiles
    - UPDATE: Users can update their own profile OR senior pastor can update any profile

  3. Security
    - Same access rules as before, just consolidated into single policies
    - Uses OR logic within a single policy instead of multiple permissive policies
*/

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Pastors can view all profiles" ON profiles;

CREATE POLICY "View profiles policy"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR get_user_role((SELECT auth.uid())) IN ('senior_pastor', 'assistant_pastor')
  );

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Senior pastors can update any profile" ON profiles;

CREATE POLICY "Update profiles policy"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR get_user_role((SELECT auth.uid())) = 'senior_pastor'
  )
  WITH CHECK (
    id = (SELECT auth.uid())
    OR get_user_role((SELECT auth.uid())) = 'senior_pastor'
  );