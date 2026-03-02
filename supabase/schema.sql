-- FiberJobs.gr Database Schema
-- Run this in Supabase SQL Editor

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  assessment_completed BOOLEAN DEFAULT FALSE,
  profile_completion_pct INTEGER DEFAULT 10,
  consent_given BOOLEAN DEFAULT FALSE,
  consent_date TIMESTAMPTZ,
  referral_code TEXT UNIQUE
);

-- Assessments table
CREATE TABLE IF NOT EXISTS assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  age TEXT,
  region TEXT,
  has_license BOOLEAN,
  vehicle TEXT,
  can_relocate TEXT,
  employment_status TEXT,
  company_name TEXT,
  company_size TEXT,
  role TEXT,
  years_experience TEXT,
  specializations TEXT[],
  certifications TEXT[],
  equipment TEXT[],
  splices_per_day TEXT,
  splice_success_rate TEXT,
  ftth_per_day TEXT,
  team_size TEXT,
  current_salary TEXT,
  satisfaction TEXT,
  desired_salary INTEGER,
  availability TEXT,
  priorities TEXT[],
  estimated_salary_low INTEGER,
  estimated_salary_high INTEGER,
  current_step INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Articles table
CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  excerpt TEXT,
  image_url TEXT,
  category TEXT CHECK (category IN ('Νέα', 'Εκπαίδευση', 'Αγορά Εργασίας', 'Μετεκπαίδευση')),
  published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Polls table
CREATE TABLE IF NOT EXISTS polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Poll votes table
CREATE TABLE IF NOT EXISTS poll_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID REFERENCES polls(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  selected_option INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(poll_id, user_id)
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('article', 'poll', 'opportunity', 'system')),
  title TEXT NOT NULL,
  message TEXT,
  link TEXT,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Referrals table
CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  referred_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Users: read/write own data
CREATE POLICY "Users read own" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users insert own" ON users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users delete own" ON users FOR DELETE USING (auth.uid() = id);

-- Assessments: read/write own data
CREATE POLICY "Assessments read own" ON assessments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Assessments insert own" ON assessments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Assessments update own" ON assessments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Assessments delete own" ON assessments FOR DELETE USING (auth.uid() = user_id);

-- Articles: readable by all authenticated
CREATE POLICY "Articles read all" ON articles FOR SELECT USING (auth.role() = 'authenticated');

-- Polls: readable by all authenticated
CREATE POLICY "Polls read all" ON polls FOR SELECT USING (auth.role() = 'authenticated');

-- Poll votes: insert own, read all (for results)
CREATE POLICY "Poll votes insert own" ON poll_votes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Poll votes read all" ON poll_votes FOR SELECT USING (auth.role() = 'authenticated');

-- Notifications: read own + broadcast (null user_id)
CREATE POLICY "Notifications read own" ON notifications FOR SELECT
  USING (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "Notifications update own" ON notifications FOR UPDATE
  USING (user_id = auth.uid());

-- Referrals: read/insert own
CREATE POLICY "Referrals read own" ON referrals FOR SELECT
  USING (referrer_user_id = auth.uid() OR referred_user_id = auth.uid());
CREATE POLICY "Referrals insert" ON referrals FOR INSERT
  WITH CHECK (referred_user_id = auth.uid());

-- Also allow reading users table for referral code lookup
CREATE POLICY "Users read referral codes" ON users FOR SELECT
  USING (true);
