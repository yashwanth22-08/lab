# PACKET HUNTER — SUPABASE SETUP & DEPLOYMENT GUIDE

This guide details how to configure Supabase for **PACKET HUNTER**, including database schema initialization, authentication settings, Row Level Security (RLS) policies, anti-cheat triggers, and environment configuration.

---

## 1. Quick Start

### Step 1: Create a Supabase Project
1. Log in to [Supabase Console](https://supabase.com/dashboard).
2. Create a new project (e.g. `packet-hunter-lab`).
3. Note your database password and choose your region.

### Step 2: Run the Database Migration
1. In your Supabase dashboard, navigate to the **SQL Editor**.
2. Click **New Query**.
3. Copy the full contents of `supabase/schema.sql`.
4. Click **Run**.

This script automatically sets up:
* `profiles` table linked 1:1 with `auth.users(id)`.
* Unique constraint and indexes on `roll_number`.
* `missions` table seeded with all 5 canonical Packet Hunter missions.
* `mission_progress` tracking attempts, status, and scores.
* `badges` & `player_badges` tables seeded with tactical badges.
* Automatic trigger `on_auth_user_created` to create profiles upon registration.
* Anti-cheat trigger `tr_protect_profile_progression` preventing frontend manipulation of XP or mission level.
* Server-side `submit_mission_challenge` RPC function for answer validation and XP calculation.
* Row Level Security (RLS) policies ensuring students can only access permitted data.
* Server-side `leaderboard` view ordered strictly by `total_xp DESC`.

---

## 2. Supabase Auth Configuration

1. In the Supabase Dashboard, go to **Authentication** -> **Providers** -> **Email**.
2. Ensure **Email** is **Enabled**.
3. **Confirm Email Setting:**
   * **For Lab / Fast Student Onboarding (Recommended for Labs):**
     Toggle **Confirm email** to `OFF`. Students can register and immediately enter the Mission Hub.
   * **For Institutional Verification:**
     Leave **Confirm email** `ON`. The registration form automatically detects this state and instructs the operative:
     `REGISTRATION INITIALIZED: Check your email to verify your operative credentials.`

---

## 3. Environment Variables

Create `.env.local` in the project root:

```env
# Supabase Project URL
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co

# Supabase Publishable / Anon Key (Safe for browser)
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Supabase Service Role Key (SERVER-ONLY — Never expose to browser)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

To find your keys:
1. In Supabase Dashboard, go to **Project Settings** -> **API**.
2. Copy `Project URL` to `NEXT_PUBLIC_SUPABASE_URL`.
3. Copy `anon` / `public` key to `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Copy `service_role` key to `SUPABASE_SERVICE_ROLE_KEY`.

---

## 4. Security Architecture & Anti-Cheat

### 4.1 RLS Enforcement
* **`profiles`**:
  * Any authenticated user can view profiles for the leaderboard and teammate lookup.
  * Students can only update their own display name.
  * **Students cannot modify `total_xp` or `current_mission` from the client.**
* **`missions`**:
  * Read access granted to authenticated users. Expected answers are never sent to the client.
* **`mission_progress`**:
  * Students can only view their own progress records (`auth.uid() = player_id`).

### 4.2 Database Anti-Cheat Trigger
The trigger `tr_protect_profile_progression` intercepts any `UPDATE` on `profiles`:
If `total_xp` or `current_mission` is modified by a standard client query, the change is reverted to `OLD.total_xp` and `OLD.current_mission`. Only trusted server execution via security-definer RPC functions or `service_role` can update student score or rank.

### 4.3 Answer Submission Flow
```text
POST /api/missions/submit
{
  "mission_id": 1,
  "answer": "dns"
}
         ↓
Authenticated user extracted from session cookie
         ↓
Verified on server against expected challenge answer
         ↓
XP and Badges awarded via trusted server logic
         ↓
Response returned to operative
```

---

## 5. Running the Application

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Production build
npm run build
npm run start
```

Default local address: `http://localhost:3000`
