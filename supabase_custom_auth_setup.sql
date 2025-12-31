
CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto') THEN
    RAISE EXCEPTION 'pgcrypto extension failed to enable. Please enable it manually.';
  END IF;
END $$;
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile"
  ON users
  FOR SELECT
  USING (auth.uid()::text = id::text);
CREATE OR REPLACE FUNCTION update_users_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_users_updated_at();
DROP FUNCTION IF EXISTS signup_user(TEXT, TEXT);
CREATE FUNCTION signup_user(
  p_user_email TEXT,
  p_user_password TEXT
)
RETURNS TABLE (
  user_id UUID,
  user_email TEXT,
  success BOOLEAN,
  message TEXT
) AS $$
DECLARE
  hashed_password TEXT;
  new_user_id UUID;
BEGIN
  IF EXISTS (SELECT 1 FROM users WHERE email = LOWER(TRIM(p_user_email))) THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, FALSE, 'Email already registered'::TEXT;
    RETURN;
  END IF;
  hashed_password := crypt(p_user_password, gen_salt('bf', 10));
  INSERT INTO users (email, password_hash)
  VALUES (LOWER(TRIM(p_user_email)), hashed_password)
  RETURNING id INTO new_user_id;
  RETURN QUERY SELECT new_user_id, LOWER(TRIM(p_user_email)), TRUE, 'User created successfully'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
DROP FUNCTION IF EXISTS login_user(TEXT, TEXT);
CREATE FUNCTION login_user(
  p_user_email TEXT,
  p_user_password TEXT
)
RETURNS TABLE (
  user_id UUID,
  user_email TEXT,
  success BOOLEAN,
  message TEXT
) AS $$
DECLARE
  stored_hash TEXT;
  found_user_id UUID;
BEGIN
  SELECT id, password_hash INTO found_user_id, stored_hash
  FROM users
  WHERE email = LOWER(TRIM(p_user_email));

  IF found_user_id IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, FALSE, 'Invalid email or password'::TEXT;
    RETURN;
  END IF;

  IF stored_hash = crypt(p_user_password, stored_hash) THEN
    RETURN QUERY SELECT found_user_id, LOWER(TRIM(p_user_email)), TRUE, 'Login successful'::TEXT;
  ELSE
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, FALSE, 'Invalid email or password'::TEXT;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
DROP TABLE IF EXISTS notes CASCADE;

CREATE TABLE notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes(updated_at DESC);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notes" ON notes;
DROP POLICY IF EXISTS "Users can insert own notes" ON notes;
DROP POLICY IF EXISTS "Users can update own notes" ON notes;
DROP POLICY IF EXISTS "Users can delete own notes" ON notes;


CREATE POLICY "Allow all notes operations"
  ON notes
  FOR ALL
  USING (true)
  WITH CHECK (true);


CREATE OR REPLACE FUNCTION update_notes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';


DROP TRIGGER IF EXISTS update_notes_updated_at ON notes;
CREATE TRIGGER update_notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_notes_updated_at();


