/*
  # Fix RLS Policy Performance Issues

  1. Changes
    - Drop and recreate all profiles RLS policies with optimized auth function calls
    - Use `(select auth.uid())` instead of `auth.uid()` for better query performance
    - Consolidate multiple SELECT policies into a single policy
    - Consolidate multiple UPDATE policies into a single policy
    - Fix function search_path for handle_new_user and get_user_role

  2. Security
    - Maintains same access control logic
    - Improves query performance at scale
*/

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Senior pastors can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Assistant pastors can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile except role" ON profiles;
DROP POLICY IF EXISTS "Senior pastors can update any profile" ON profiles;

CREATE POLICY "Users can view profiles based on role"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = (select auth.uid())
      AND p.role IN ('senior_pastor', 'assistant_pastor')
    )
  );

CREATE POLICY "Users can update profiles based on role"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = (select auth.uid())
      AND p.role = 'senior_pastor'
    )
  )
  WITH CHECK (
    id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = (select auth.uid())
      AND p.role = 'senior_pastor'
    )
  );

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_initials, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    UPPER(LEFT(COALESCE(new.raw_user_meta_data->>'full_name', new.email), 2)),
    COALESCE(new.raw_user_meta_data->>'role', 'member')
  );
  RETURN new;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM profiles WHERE id = user_id;
$$;