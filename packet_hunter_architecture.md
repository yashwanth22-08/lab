# PACKET HUNTER — Wireshark Gamified Cybersecurity Lab
## System Architecture & Technical Specification

**Project Type:** College beginner cybersecurity training platform  
**Primary Topic:** Wireshark fundamentals  
**Core Experience:** Game-like missions, XP, badges, progress tracking, and leaderboard  
**Target Users:** College juniors / cybersecurity beginners

---

# 1. Project Overview

**PACKET HUNTER** is a gamified, beginner-friendly Wireshark training website. Students register using their **Name** and **Roll Number**, enter a mission-based learning environment, complete five guided Wireshark activities, earn XP, unlock missions and badges, and appear on a global leaderboard.

The website should feel like a **cybersecurity investigation game / SOC command center**, rather than a conventional educational portal.

The five missions are:

1. **Packet Radar** — Wireshark interface and basic packet identification
2. **Protocol Hunt** — Protocols and display filters
3. **DNS Detective** — DNS queries and responses
4. **TCP Tracker** — TCP three-way handshake
5. **Suspicious Packet** — Final investigation combining the skills learned

The PCAP files used by the activities should be pre-created, controlled training captures containing synthetic/lab traffic.

---

# 2. High-Level Architecture

```text
                         ┌─────────────────────────┐
                         │        STUDENT          │
                         │       Web Browser       │
                         └────────────┬────────────┘
                                      │
                                      ▼
                         ┌─────────────────────────┐
                         │       NEXT.JS           │
                         │      React Frontend     │
                         │                         │
                         │ • Landing Page          │
                         │ • Registration          │
                         │ • Mission Hub           │
                         │ • Mission Interface     │
                         │ • Profile               │
                         │ • Leaderboard           │
                         └────────────┬────────────┘
                                      │
                              REST API / JSON
                                      │
                                      ▼
                         ┌─────────────────────────┐
                         │        FASTAPI          │
                         │       Backend API       │
                         │                         │
                         │ • Registration          │
                         │ • Mission Logic         │
                         │ • Answer Validation     │
                         │ • XP Calculation        │
                         │ • Badge Logic            │
                         │ • Progress Tracking     │
                         │ • Leaderboard           │
                         └────────────┬────────────┘
                                      │
                         ┌────────────┴────────────┐
                         │                         │
                         ▼                         ▼
               ┌──────────────────┐     ┌──────────────────┐
               │   PostgreSQL     │     │  PCAP Storage    │
               │                  │     │                  │
               │ Players          │     │ Mission 01       │
               │ Missions         │     │ Mission 02       │
               │ Progress         │     │ Mission 03       │
               │ Badges           │     │ Mission 04       │
               │ Scores           │     │ Mission 05       │
               └──────────────────┘     └──────────────────┘
```

---

# 3. Technology Stack

## Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide React / suitable icon library

## Backend

- Python
- FastAPI
- Pydantic
- SQLAlchemy
- Uvicorn

## Database

- PostgreSQL

## Infrastructure

- Docker
- Docker Compose

## Training Data

- Wireshark `.pcap` / `.pcapng` files
- Synthetic / controlled lab traffic only

---

# 4. User Flow

```text
Landing Page
     │
     ▼
Registration
(Name + Roll Number)
     │
     ▼
Player Created
     │
     ▼
Mission Hub
     │
     ▼
Mission 01
     │
     ▼
Complete Challenge
     │
     ▼
XP + Badge + Progress
     │
     ▼
Mission 02 Unlocked
     │
     ▼
Mission 03
     │
     ▼
Mission 04
     │
     ▼
Mission 05 — FINAL BOSS
     │
     ▼
Final Score
     │
     ▼
Leaderboard
```

---

# 5. Website Pages

## 5.1 Landing Page

Route:

```text
/
```

Purpose:

Introduce the Packet Hunter experience.

Elements:

- PACKET HUNTER logo
- Cybersecurity-themed hero section
- Short explanation
- `START LAB` button
- `LEADERBOARD` button
- Mission count
- Game statistics
- Animated packet/network background

Example:

```text
┌───────────────────────────────────────────────┐
│              PACKET HUNTER                    │
│                                               │
│       TRACE. ANALYZE. INVESTIGATE.            │
│                                               │
│       [ START THE LAB ]                       │
│                                               │
│       5 MISSIONS   •   2500+ XP               │
│                                               │
│              [ LEADERBOARD ]                  │
└───────────────────────────────────────────────┘
```

---

# 6. Registration System

Route:

```text
/register
```

The registration page must contain:

- Name
- Roll Number

Both fields are required.

Example:

```text
┌──────────────────────────────────────┐
│          IDENTIFY YOURSELF            │
│                                      │
│ Name                                 │
│ [____________________________]       │
│                                      │
│ Roll Number                          │
│ [____________________________]       │
│                                      │
│       [ ENTER THE LAB → ]            │
└──────────────────────────────────────┘
```

## Registration Rules

- Name cannot be empty.
- Roll number cannot be empty.
- Roll number should be unique.
- Backend must validate the roll number.
- Frontend must never be trusted for leaderboard scores.
- The backend creates or retrieves the player record.
- A player session should be created after successful registration.

---

# 7. Mission Hub

Route:

```text
/missions
```

The Mission Hub is the central game dashboard.

Display:

- Student name
- Current level
- Current XP
- XP progress bar
- Completed missions
- Locked missions
- Unlocked missions
- Badges
- Leaderboard shortcut

Example:

```text
WELCOME, STUDENT

LEVEL 02 — TRAFFIC SCOUT

XP
██████████████░░░░ 650 / 1000

MISSIONS

┌────────────────────┐
│ 🛰️ PACKET RADAR   │
│ COMPLETED ✓        │
│ +250 XP            │
└────────────────────┘

┌────────────────────┐
│ 🔍 PROTOCOL HUNT   │
│ UNLOCKED 🔓        │
└────────────────────┘

┌────────────────────┐
│ 🌐 DNS DETECTIVE   │
│ LOCKED 🔒          │
└────────────────────┘
```

Mission 2 should unlock after Mission 1 is completed, Mission 3 after Mission 2, and so on.

---

# 8. Mission Architecture

Every mission should follow the same learning/game loop:

```text
MISSION BRIEFING
       ↓
LEARN
       ↓
WIRESHARK GUIDE
       ↓
DOWNLOAD / OPEN PCAP
       ↓
INVESTIGATE
       ↓
CHALLENGE
       ↓
SUBMIT ANSWER
       ↓
VALIDATE
       ↓
XP / BADGE / PROGRESS
       ↓
UNLOCK NEXT MISSION
```

Each mission should contain:

- Story/briefing
- Learning objective
- Beginner explanation
- Step-by-step Wireshark guide
- Relevant filter examples
- PCAP download/open instruction
- Challenge
- Answer field
- Hint system
- Attempts counter
- XP reward
- Completion screen

---

# 9. Mission 01 — Packet Radar

## Objective

Teach the absolute basics of Wireshark.

Topics:

- Opening a PCAP
- Packet List
- Packet Details
- Packet Bytes
- Source IP
- Destination IP
- Protocol
- Info column

## Challenge

The student receives a training PCAP and must identify a specific packet.

Example:

```text
Find the packet sent from:

192.168.1.10

to:

8.8.8.8

Question:

What protocol is being used?
```

## Reward

- Base XP
- First-attempt bonus
- Packet Radar badge

---

# 10. Mission 02 — Protocol Hunt

## Objective

Teach basic protocols and display filters.

Protocols:

- ICMP
- TCP
- UDP
- DNS
- HTTP

Example filter:

```text
icmp
```

Challenge:

```text
Find an ICMP packet.

What is the source IP address?
```

The challenge should require the student to actually investigate the supplied PCAP.

---

# 11. Mission 03 — DNS Detective

## Objective

Teach DNS query/response analysis.

Topics:

- DNS
- DNS query
- DNS response
- Domain names
- Returned IP addresses

Useful filter:

```text
dns
```

Potential field:

```text
dns.qry.name
```

Challenge:

```text
What domain was requested?

What IP address was returned?
```

Reward:

- DNS Detective badge
- XP

---

# 12. Mission 04 — TCP Tracker

## Objective

Teach the TCP three-way handshake.

Students learn:

```text
SYN
SYN-ACK
ACK
```

Visual explanation:

```text
CLIENT                         SERVER

   SYN ───────────────────────►

       ◄──────────────── SYN-ACK

   ACK ───────────────────────►
```

Challenge:

Students identify the three packets belonging to one connection.

Example:

```text
SYN packet:     ______
SYN-ACK packet: ______
ACK packet:     ______
```

Reward:

- TCP Tracker badge
- XP

---

# 13. Mission 05 — Suspicious Packet

This is the final mission / final boss.

## Objective

Combine everything learned.

Story:

```text
NETWORK ALERT

Unusual traffic has been detected.

Your mission:

Identify the suspicious communication,
trace the source and destination,
and determine the protocol involved.
```

The student must investigate the final PCAP.

Required findings:

```text
Source IP
Destination IP
Protocol
Relevant packet
```

The final mission should provide clues progressively rather than immediately giving the answer.

Completion unlocks:

```text
PACKET HUNTER
FINAL MISSION COMPLETE
```

---

# 14. Game / XP System

Suggested scoring:

```text
Mission Completion       +250 XP
Correct Challenge        +100 XP
First Attempt Bonus       +50 XP
Hint Used                 -25 XP
Wrong Answer              -10 XP
Final Mission Bonus      +500 XP
```

The scoring system must be implemented on the backend.

The frontend must never be allowed to submit an arbitrary score.

---

# 15. Player Levels

Suggested levels:

```text
Level 1 — Packet Rookie
Level 2 — Traffic Scout
Level 3 — Protocol Hunter
Level 4 — Network Detective
Level 5 — Packet Hunter
```

Level progression should be based on total XP.

---

# 16. Badge System

Suggested badges:

```text
🎯 FIRST BLOOD
Complete your first mission.

🔎 FILTER MASTER
Successfully complete a filter-based challenge.

🌐 DNS DETECTIVE
Complete the DNS mission.

📡 TCP TRACKER
Complete the TCP handshake mission.

🚨 PACKET HUNTER
Complete all five missions.

⚡ SPEED RUNNER
Complete a mission within the target time.
```

Badges should be stored in the database and associated with the player.

---

# 17. Leaderboard

Route:

```text
/leaderboard
```

Leaderboard fields:

```text
Rank
Name
Roll Number
Missions Completed
XP
```

Example:

```text
🏆 PACKET HUNTER LEADERBOARD

┌────┬────────────────┬──────────┬────────┐
│ #  │ NAME           │ MISSIONS │ XP     │
├────┼────────────────┼──────────┼────────┤
│ 🥇 │ Student A      │ 5/5      │ 2450   │
│ 🥈 │ Student B      │ 5/5      │ 2325   │
│ 🥉 │ Student C      │ 4/5      │ 2100   │
│ 4  │ Student D      │ 4/5      │ 1950   │
└────┴────────────────┴──────────┴────────┘
```

## Ranking Logic

Primary:

```text
Total XP DESC
```

Secondary:

```text
Missions Completed DESC
```

Tertiary:

```text
Completion Time ASC
```

The leaderboard must be calculated by the backend/database.

---

# 18. Player Profile

Route:

```text
/profile
```

Display:

```text
PLAYER NAME
ROLL NUMBER

LEVEL
XP

MISSIONS
5 / 5

BADGES
🎯 🔎 🌐 📡 🚨

MISSION HISTORY
Mission 01 ✓
Mission 02 ✓
Mission 03 ✓
Mission 04 ✓
Mission 05 ✓
```

---

# 19. Database Architecture

## Players

```text
players
├── id
├── name
├── roll_number
├── total_xp
├── current_mission
├── created_at
└── updated_at
```

Constraints:

```text
roll_number UNIQUE
name NOT NULL
roll_number NOT NULL
```

## Missions

```text
missions
├── id
├── title
├── description
├── difficulty
├── xp_reward
├── order_number
├── pcap_file
└── created_at
```

## Mission Progress

```text
mission_progress
├── id
├── player_id
├── mission_id
├── status
├── attempts
├── hints_used
├── score
├── started_at
└── completed_at
```

## Badges

```text
badges
├── id
├── name
├── description
└── icon
```

## Player Badges

```text
player_badges
├── player_id
├── badge_id
└── earned_at
```

---

# 20. Backend API Architecture

Base path:

```text
/api
```

## Players

```text
POST /api/players/register
GET  /api/players/{id}
```

## Missions

```text
GET /api/missions
GET /api/missions/{id}
GET /api/missions/{id}/challenge
```

## Progress

```text
GET  /api/progress/{player_id}
POST /api/progress/start
POST /api/progress/submit
POST /api/progress/complete
```

## Leaderboard

```text
GET /api/leaderboard
```

## Badges

```text
GET /api/badges
GET /api/players/{id}/badges
```

---

# 21. Example Registration Request

```http
POST /api/players/register
Content-Type: application/json
```

```json
{
  "name": "Yashwanth",
  "roll_number": "23CYS001"
}
```

Response:

```json
{
  "player_id": "player_123",
  "name": "Yashwanth",
  "roll_number": "23CYS001",
  "current_mission": 1,
  "total_xp": 0
}
```

---

# 22. Answer Validation

Challenge answers must be validated on the backend.

Example:

```text
Student submits:

ICMP

        ↓

FastAPI

        ↓

Normalize answer

        ↓

Compare against expected answer

        ↓

Correct?
   /          \
 YES          NO
  ↓            ↓
XP awarded   Attempt recorded
  ↓
Mission progress updated
```

Do not expose expected answers in the frontend JavaScript.

---

# 23. PCAP Storage

Use controlled, pre-created PCAP files.

```text
data/
└── pcaps/
    ├── mission-01/
    │   └── packet-radar.pcapng
    │
    ├── mission-02/
    │   └── protocol-hunt.pcapng
    │
    ├── mission-03/
    │   └── dns-detective.pcapng
    │
    ├── mission-04/
    │   └── tcp-tracker.pcapng
    │
    └── mission-05/
        └── suspicious-packet.pcapng
```

PCAP files should contain synthetic or intentionally generated training traffic.

Do not use captures containing real users' private traffic.

---

# 24. Frontend Project Structure

```text
frontend/
│
├── app/
│   ├── page.tsx
│   │
│   ├── register/
│   │   └── page.tsx
│   │
│   ├── missions/
│   │   ├── page.tsx
│   │   ├── [id]/
│   │   │   └── page.tsx
│   │   └── complete/
│   │       └── page.tsx
│   │
│   ├── leaderboard/
│   │   └── page.tsx
│   │
│   └── profile/
│       └── page.tsx
│
├── components/
│   ├── Navbar.tsx
│   ├── MissionCard.tsx
│   ├── MissionBriefing.tsx
│   ├── MissionGuide.tsx
│   ├── ChallengePanel.tsx
│   ├── AnswerInput.tsx
│   ├── HintButton.tsx
│   ├── XPBar.tsx
│   ├── LevelBadge.tsx
│   ├── BadgeCard.tsx
│   ├── Leaderboard.tsx
│   ├── PlayerStats.tsx
│   ├── Terminal.tsx
│   ├── PacketAnimation.tsx
│   └── MissionProgress.tsx
│
├── lib/
│   ├── api.ts
│   └── utils.ts
│
└── public/
    ├── badges/
    ├── sounds/
    └── images/
```

---

# 25. Backend Project Structure

```text
backend/
│
├── app/
│   ├── main.py
│   ├── database.py
│   │
│   ├── models/
│   │   ├── player.py
│   │   ├── mission.py
│   │   ├── progress.py
│   │   └── badge.py
│   │
│   ├── schemas/
│   │   ├── player.py
│   │   ├── mission.py
│   │   ├── progress.py
│   │   └── leaderboard.py
│   │
│   ├── routes/
│   │   ├── players.py
│   │   ├── missions.py
│   │   ├── progress.py
│   │   ├── leaderboard.py
│   │   └── badges.py
│   │
│   └── services/
│       ├── scoring.py
│       ├── badges.py
│       └── validation.py
│
└── requirements.txt
```

---

# 26. Docker Architecture

Use Docker Compose for easy college-lab deployment.

```text
docker-compose.yml

┌──────────────────────────────────────────┐
│                  Docker                  │
│                                          │
│  ┌──────────────┐                        │
│  │   Frontend   │                        │
│  │   Next.js    │                        │
│  └──────┬───────┘                        │
│         │                                │
│         ▼                                │
│  ┌──────────────┐                        │
│  │   Backend    │                        │
│  │   FastAPI    │                        │
│  └──────┬───────┘                        │
│         │                                │
│         ▼                                │
│  ┌──────────────┐                        │
│  │ PostgreSQL   │                        │
│  └──────────────┘                        │
│                                          │
└──────────────────────────────────────────┘
```

---

# 27. UI / UX Design Direction

The visual identity should feel like:

**Cybersecurity SOC + Hacker Terminal + Game Dashboard**

## Visual Style

- Dark background
- Black / deep navy base
- Cyan / electric blue accents
- Green success states
- Red alert states
- Subtle purple secondary accents
- Glowing borders
- Glassmorphism used sparingly
- Grid backgrounds
- Scanline effects
- Packet animations
- Terminal-inspired elements

Avoid making the interface visually noisy. The game effects should support the learning experience.

---

# 28. Core UI Components

## Top Navigation

```text
PACKET HUNTER

MISSIONS     LEADERBOARD     PROFILE

XP ████████████░░
LVL 03
```

## Mission Card

```text
┌─────────────────────────────┐
│ 🛰️                         │
│ PACKET RADAR                │
│                             │
│ NETWORK BASICS              │
│                             │
│ ✓ COMPLETED                 │
│ +250 XP                     │
└─────────────────────────────┘
```

## Challenge Panel

```text
┌─────────────────────────────┐
│ 🎯 CHALLENGE                │
│                             │
│ Find the source IP of the   │
│ requested DNS packet.       │
│                             │
│ Answer                      │
│ [_______________________]   │
│                             │
│ [ SUBMIT ANSWER ]           │
│                             │
│ 💡 NEED A HINT?             │
└─────────────────────────────┘
```

---

# 29. Game Feedback

Correct answer:

```text
✓ CORRECT

PACKET IDENTIFIED

+100 XP
+50 FIRST ATTEMPT BONUS

MISSION PROGRESS UPDATED
```

Wrong answer:

```text
✕ INCORRECT

The packet does not match
the required criteria.

Try investigating the
source and destination fields.

-10 XP
```

Mission complete:

```text
╔══════════════════════════════╗
       MISSION COMPLETE
╠══════════════════════════════╣

          +250 XP

       BADGE UNLOCKED

      🔎 FILTER MASTER

   NEXT MISSION UNLOCKED
╚══════════════════════════════╝
```

---

# 30. Security Requirements

Even though this is a college educational application:

- Validate all input on the backend.
- Sanitize Name and Roll Number.
- Use parameterized database queries through SQLAlchemy.
- Never trust frontend XP values.
- Never expose challenge answers in client-side code.
- Prevent duplicate roll-number registrations.
- Restrict PCAP uploads to administrators if uploads are ever added.
- Do not process arbitrary PCAP files supplied by students.
- Store only necessary student information.
- Do not collect passwords unless authentication is added later.
- Use HTTPS when deployed publicly.
- Add rate limiting to registration and challenge endpoints if publicly accessible.

---

# 31. Recommended Deployment

For a local college lab:

```text
Student Laptop
      │
      │ Wi-Fi / LAN
      ▼
College Server
      │
      ├── Next.js
      ├── FastAPI
      └── PostgreSQL
```

For cloud deployment:

```text
Internet
   │
   ▼
Reverse Proxy
   │
   ├── Next.js
   │
   └── FastAPI
          │
          ▼
      PostgreSQL
```

---

# 32. Final Student Experience

The intended experience should be:

```text
REGISTER
   ↓
"Welcome, Recruit."
   ↓
MISSION BRIEFING
   ↓
LEARN WIRESHARK
   ↓
OPEN PCAP
   ↓
INVESTIGATE
   ↓
SOLVE CHALLENGE
   ↓
EARN XP
   ↓
UNLOCK BADGE
   ↓
UNLOCK NEXT MISSION
   ↓
FINAL BOSS
   ↓
BECOME PACKET HUNTER
   ↓
LEADERBOARD
```

The website should prioritize **learning through investigation** rather than simply asking multiple-choice questions.

---

# 33. Complete Architecture Summary

```text
                         PACKET HUNTER
                              │
                 ┌────────────┴────────────┐
                 │                         │
            Registration               Leaderboard
           Name + Roll No.                  ▲
                 │                          │
                 ▼                          │
            Player Profile                 │
                 │                          │
                 ▼                          │
             Mission Hub                   │
                 │                          │
        ┌────────┼────────┐                │
        ▼        ▼        ▼                │
       M01      M02      M03               │
        │        │        │                │
        └────────┼────────┘                │
                 ▼                         │
                M04                        │
                 │                         │
                 ▼                         │
          M05 — FINAL BOSS                │
                 │                         │
                 ▼                         │
          XP / Badges / Score ────────────┘
                 │
                 ▼
             PostgreSQL
```

---

# 34. Primary Goal

The finished platform should make a beginner feel like they are **solving a real network investigation**, while the underlying architecture remains simple, reliable, and easy to deploy for a college lab.

The five missions should teach the progression:

```text
See packets
    ↓
Identify protocols
    ↓
Filter traffic
    ↓
Understand DNS
    ↓
Understand TCP
    ↓
Investigate suspicious traffic
```

This architecture is designed so additional missions can be added later without changing the core system.
