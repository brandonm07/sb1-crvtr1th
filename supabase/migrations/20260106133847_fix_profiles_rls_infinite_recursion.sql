/*
  # Fix Infinite Recursion in Profiles RLS Policies

  1. Problem
    - Current RLS policies on profiles table query the profiles table itself
    - This causes infinite recursion when the policy is evaluated
    - Error: "infinite recursion detected in policy for relation profiles"

  2. Solution
    - Drop existing problematic policies
    - Use the SECURITY DEFINER function get_user_role() to check roles
    - This function bypasses RLS, preventing the recursion

  3. Security
    - Same access control logic is maintained
    - Users can view their own profile
    - Senior pastors and assistant pastors can view all profiles
    - Users can update their own profile
    - Senior pastors can update any profile
*/

DROP POLICY IF EXISTS "Users can view profiles based on role" ON profiles;
DROP POLICY IF EXISTS "Users can update profiles based on role" ON profiles;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = (select auth.uid()));

CREATE POLICY "Pastors can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    public.get_user_role((select auth.uid())) IN ('senior_pastor', 'assistant_pastor')
  );

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

CREATE POLICY "Senior pastors can update any profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    public.get_user_role((select auth.uid())) = 'senior_pastor'
  )
  WITH CHECK (
    public.get_user_role((select auth.uid())) = 'senior_pastor'
  );
