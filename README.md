# React Native Notes App

A production-ready React Native Notes application built with React Native CLI and Supabase. Features secure authentication, CRUD operations for notes, and client-side search functionality.

## Tech Stack

- **React Native CLI** (0.82.1) - No Expo
- **Supabase** - Authentication & Database
- **TypeScript** - Type safety
- **React Navigation** - Navigation
- **AsyncStorage** - Session persistence

## Project Overview

This application provides a secure notes management system where:
- Users can sign up and log in with email/password
- Sessions persist across app restarts
- Users can create, read, update, and delete notes
- Each user can only see and manage their own notes (enforced by Row Level Security)
- Client-side search allows filtering notes by title

## Project Structure

```
/src
  /screens
    LoginScreen.tsx          # Email/password login
    SignupScreen.tsx         # User registration
    NotesListScreen.tsx      # List of notes with search
    AddEditNoteScreen.tsx    # Create/edit notes
  /components                # Reusable components (empty for now)
  /services
    supabaseClient.ts       # Supabase client configuration
  /navigation
    AppNavigator.tsx        # Navigation setup with auth flow
  /types
    index.ts                # TypeScript type definitions
  /utils                    # Utility functions (empty for now)
App.tsx                     # Root component
```

## Setup Instructions

### Prerequisites

- Node.js >= 20
- React Native development environment set up
- Android Studio (for Android builds)
- Supabase account

### 1. Install Dependencies

```bash
npm install
```

### 2. Supabase Setup

#### Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be fully provisioned

#### Create the Notes Table

**⚠️ CRITICAL: You MUST run this SQL before using the app!**

**If you see "Could not find the table 'public.notes'" error, this is why!**

**Step-by-step instructions:**

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click **"SQL Editor"** in the left sidebar
   - Click **"New query"** button (top right)

3. **Copy the SQL**
   - Open the `supabase_setup.sql` file from the project root
   - Select ALL the SQL code (Ctrl+A / Cmd+A)
   - Copy it (Ctrl+C / Cmd+C)

4. **Paste and Run**
   - Paste into the SQL Editor
   - Click **"Run"** button (or press Ctrl+Enter / Cmd+Enter)

5. **Verify Success**
   - You should see: **"Success. No rows returned"**
   - If you see errors, read them carefully and fix any issues

6. **Wait for Schema Refresh**
   - After running SQL, **wait 10-30 seconds**
   - Supabase needs time to refresh its schema cache
   - Then try using the app again

**Verify the table was created:**
- Go to **Table Editor** in Supabase Dashboard
- You should see a table named **"notes"**

**Alternative:** You can also copy the SQL directly from below:

```sql
-- Create notes table
CREATE TABLE notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create index for faster queries
CREATE INDEX idx_notes_user_id ON notes(user_id);
CREATE INDEX idx_notes_updated_at ON notes(updated_at DESC);

-- Enable Row Level Security
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only SELECT their own notes
CREATE POLICY "Users can view own notes"
  ON notes
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can only INSERT their own notes
CREATE POLICY "Users can insert own notes"
  ON notes
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can only UPDATE their own notes
CREATE POLICY "Users can update own notes"
  ON notes
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can only DELETE their own notes
CREATE POLICY "Users can delete own notes"
  ON notes
  FOR DELETE
  USING (auth.uid() = user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to update updated_at on note updates
CREATE TRIGGER update_notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

#### Get Supabase Credentials

1. In your Supabase project dashboard, go to **Settings** > **API**
2. Copy your **Project URL** and **anon/public key**
3. Update `src/services/supabaseClient.ts` with these credentials:

```typescript
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
```

#### ⚠️ CRITICAL: Disable Email Confirmation (REQUIRED)

**This app does NOT use email verification.** Users can sign up and login immediately with just email and password.

**You MUST disable email confirmation in Supabase:**

1. In your Supabase dashboard, go to **Authentication** > **Settings**
2. Scroll down to **"Email Auth"** section
3. Find **"Enable email confirmations"** toggle
4. **Toggle it OFF** (disable it) - it should be grayed out/unchecked
5. **Click "Save"** button at the bottom
6. Wait a few seconds for changes to apply

**⚠️ If you see "Email not confirmed" error when logging in:**
- This means email confirmation is still enabled in Supabase
- Follow the steps above to disable it
- For existing accounts created before disabling, you can:
  - **Option 1**: Manually confirm them in Supabase Dashboard > Authentication > Users > Click user > Toggle "Email Confirmed"
  - **Option 2**: Use the "Resend Confirmation" button in the login screen, then check email

**Without disabling email confirmation, users will NOT be able to login after signup!**

The app is configured to work without email verification - users sign up and can immediately login with their email and password. No verification emails are sent.

### 3. Configure Android (if needed)

The Android configuration should already be set up. If you encounter issues:

```bash
cd android
./gradlew clean
cd ..
```

### 4. Run the Application

#### Start Metro Bundler

```bash
npm start
```

#### Run on Android

In a new terminal:

```bash
npm run android
```

## Authentication Approach

- **Email/Password Authentication**: Uses Supabase Auth
- **Session Persistence**: Implemented using AsyncStorage
- **Auto-refresh**: Supabase client automatically refreshes tokens
- **Session Detection**: App checks for existing session on startup
- **Auth State Listener**: Navigation automatically updates based on auth state

### Security Features

- Row Level Security (RLS) ensures users can only access their own notes
- All database operations are validated server-side
- User ID is automatically set from the authenticated session
- No client-side user ID manipulation possible

## Features

### 1. Authentication
- ✅ Email + Password Sign Up
- ✅ Email + Password Login
- ✅ Logout
- ✅ Session persistence across app restarts
- ✅ Automatic session restoration

### 2. Notes CRUD
- ✅ Create new notes
- ✅ View list of notes (sorted by most recent)
- ✅ Edit existing notes
- ✅ Delete notes (with confirmation)
- ✅ Pull-to-refresh

### 3. Search
- ✅ Client-side search by title
- ✅ Real-time filtering as you type
- ✅ Case-insensitive search

## Assumptions & Trade-offs

### Assumptions
1. **Email Verification**: Email verification is optional for faster development. Supabase can be configured to require email verification if needed.
2. **Offline Support**: The app requires an active internet connection. Offline support was not included per requirements.
3. **Search Scope**: Search is limited to title only (as per Option B requirement).
4. **UI Simplicity**: Clean, functional UI without excessive animations or complex layouts.

### Trade-offs
1. **Client-side Search**: Chosen for simplicity and performance. Server-side search would require additional Supabase functions.
2. **No Real-time Updates**: Notes list is refreshed on focus and pull-to-refresh. Real-time subscriptions were not included to keep the implementation simple.
3. **No Pagination**: All notes are loaded at once. For production with many notes, pagination should be added.

## APK Build Steps

### Debug APK

```bash
cd android
./gradlew assembleDebug
```

The APK will be located at:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

### Release APK

1. **Generate a keystore** (if you don't have one):

```bash
cd android/app
keytool -genkeypair -v -storetype PKCS12 -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

2. **Configure signing** in `android/app/build.gradle`:

```gradle
android {
    ...
    signingConfigs {
        release {
            if (project.hasProperty('MYAPP_RELEASE_STORE_FILE')) {
                storeFile file(MYAPP_RELEASE_STORE_FILE)
                storePassword MYAPP_RELEASE_STORE_PASSWORD
                keyAlias MYAPP_RELEASE_KEY_ALIAS
                keyPassword MYAPP_RELEASE_KEY_PASSWORD
            }
        }
    }
    buildTypes {
        release {
            ...
            signingConfig signingConfigs.release
        }
    }
}
```

3. **Create `android/gradle.properties`** (if not exists) and add:

```properties
MYAPP_RELEASE_STORE_FILE=my-release-key.keystore
MYAPP_RELEASE_STORE_PASSWORD=*****
MYAPP_RELEASE_KEY_ALIAS=my-key-alias
MYAPP_RELEASE_KEY_PASSWORD=*****
```

4. **Build release APK**:

```bash
cd android
./gradlew assembleRelease
```

The APK will be located at:
```
android/app/build/outputs/apk/release/app-release.apk
```

## Troubleshooting

### Common Issues

1. **Metro bundler not starting**
   - Clear cache: `npm start -- --reset-cache`
   - Delete `node_modules` and reinstall

2. **Android build fails**
   - Clean build: `cd android && ./gradlew clean && cd ..`
   - Check Java version (should be 17+)

3. **Supabase connection errors**
   - Verify URL and anon key in `supabaseClient.ts`
   - Check Supabase project is active
   - Verify RLS policies are enabled

4. **Session not persisting**
   - Ensure AsyncStorage is properly linked
   - Check Supabase auth settings

## Development Notes

- The app uses TypeScript for type safety
- All screens are functional components with hooks
- Navigation is handled by React Navigation
- Supabase client is configured with AsyncStorage for persistence
- RLS policies ensure data security at the database level

## License

This project is created for educational/demonstration purposes.
