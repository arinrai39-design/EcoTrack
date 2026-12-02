# 🌱 EcoTrack – AI-Powered Smart Campus Waste Management System

### Innovation Carnival 2027

**Making Campus Cleaner, Smarter & Greener with AI Technology.**

EcoTrack is an AI-powered Smart Campus Waste Management System designed to make college campuses cleaner, more sustainable, and environmentally responsible.

It provides a digital platform where students can report waste using photographs, AI can assist in identifying waste categories, cleaning staff can manage cleanup tasks, and administrators can monitor campus cleanliness through an interactive dashboard.

---
Project Vercel Deployment Link : https://eco-track-i2ruteooe-arinrai39-designs-projects.vercel.app/

## 🌍 Problem Statement

Traditional campus waste management systems often face several challenges:

* Improper waste disposal across campus.
* Delayed identification and cleaning of garbage.
* Lack of communication between students and cleaning staff.
* No centralized waste reporting and tracking system.
* Limited awareness about waste segregation.
* Lack of student participation in campus cleanliness.

## 💡 Our Solution – EcoTrack

EcoTrack provides a centralized digital solution to improve campus waste management.

Students can report waste by uploading photographs and selecting campus locations. The system assists with AI-based waste classification, stores reports in a centralized database, and enables cleaning staff and administrators to manage the complete cleanup process.

### Main Objectives

* Encourage responsible waste disposal.
* Make waste reporting simple and accessible.
* Improve communication between students and cleaning staff.
* Enable faster waste identification and resolution.
* Promote campus cleanliness through Eco Points and leaderboards.
* Provide administrators with useful waste management analytics.

---

## ✨ Key Features

### 1. AI-Powered Waste Classification

* Upload waste photographs.
* Analyze images using Gemini Vision API when configured.
* Identify waste categories and severity.
* Display classification confidence and handling suggestions.
* Includes an in-browser visual analyzer fallback when Gemini is not configured.

### 2. Student Dashboard

* Report waste incidents with photographs.
* Select campus zones.
* Track submitted reports.
* View report status and history.
* Earn Eco Points for verified resolved reports.
* View Eco Champions leaderboard.

### 3. Cleaning Staff Dashboard

* View assigned cleaning tasks.
* Claim and start tasks.
* Update cleanup progress.
* Upload after-cleanup verification photographs.
* Track task completion.

### 4. Admin Dashboard

* Monitor campus waste reports.
* View campus cleanliness statistics.
* Analyze waste categories and severity.
* Monitor campus zone hotspots.
* Assign cleaning staff.
* Manage report statuses.
* Export report data as CSV.

### 5. Campus Zone Management

* Manage physical campus locations.
* Track waste incidents by location.
* Identify frequently reported waste hotspots.

### 6. Eco Points & Leaderboard

* Reward students for responsible participation.
* Automatically award Eco Points after verified report resolution.
* Encourage healthy environmental competition.

### 7. Authentication & Security

* Supabase Authentication.
* Student, Cleaning Staff, and Admin roles.
* PostgreSQL Row Level Security (RLS).
* Role-based data access.
* Protected application routes.

### 8. Interactive Analytics

* Waste category charts.
* Campus zone statistics.
* Report trends.
* Resolution tracking.
* Interactive dashboard visualizations.

---

## 🛠️ Technology Stack

### Frontend

* HTML5
* CSS3
* JavaScript ES6+
* React.js
* Vite
* Tailwind CSS
* React Router DOM
* Lucide React
* Recharts

### Backend

* Supabase Authentication
* PostgreSQL Database
* Supabase Storage
* Supabase Realtime
* Supabase Edge Functions
* Deno

### Artificial Intelligence

* Google Gemini Vision API
* Gemini 2.5 Flash
* In-browser visual analyzer fallback

### Deployment & Version Control

* Git
* GitHub
* Vercel

---

## 🏗️ System Architecture

```text
              STUDENTS
                  |
                  v
          React + Vite Frontend
                  |
                  v
          Supabase Authentication
                  |
                  v
          Waste Reporting System
                  |
          +-------+-------+
          |               |
          v               v
      AI Analysis      Image Storage
          |               |
          +-------+-------+
                  |
                  v
           PostgreSQL DB
                  |
          +-------+-------+
          |               |
          v               v
       ADMIN          CLEANING STAFF
          |               |
          v               v
    Assign Tasks      Clean Waste
          |               |
          +-------+-------+
                  |
                  v
          Verified Resolution
                  |
                  v
             ECO POINTS
```

---

## 📁 Project Structure

```text
EcoTrack/
│
├── public/
│
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── layouts/
│   ├── lib/
│   ├── pages/
│   ├── services/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
│
├── supabase/
│   ├── schema.sql
│   └── functions/
│       └── classify-waste/
│           └── index.ts
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Install the following:

* Node.js (LTS recommended)
* npm
* Git
* A Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/arinrai39-design/EcoTrack.git
```

Navigate into the project:

```bash
cd EcoTrack
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root directory.

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY

VITE_GEMINI_API_KEY=
```

Replace the placeholders with your actual credentials.

**Important:** Never upload your `.env` file to GitHub.

The `.env.example` file should contain placeholders only.

### 4. Start Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

### 5. Production Build

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

---

## 🗄️ Supabase Backend Setup

EcoTrack uses Supabase for authentication, database operations, image storage, and realtime functionality.

### Step 1: Create Supabase Project

Visit:

https://supabase.com

Create a new project.

### Step 2: Configure Database

1. Open Supabase Dashboard.
2. Navigate to SQL Editor.
3. Open `supabase/schema.sql` from the repository.
4. Copy the complete SQL script.
5. Paste it into the SQL Editor.
6. Execute the script.

The database schema includes:

| Table         | Purpose                           |
| ------------- | --------------------------------- |
| profiles      | User profiles and roles           |
| campus_zones  | Campus location information       |
| waste_reports | Waste incident records            |
| report_logs   | Report activity and audit history |

The schema also configures database triggers, RLS policies, storage, and campus zone seed data.

### Step 3: Authentication

Navigate to:

Authentication → Sign In / Providers → Email

Configure email confirmation according to your testing and production requirements.

For public production use, enable appropriate email verification.

### Step 4: Storage

The database setup creates the `waste-images` storage bucket and associated policies.

This bucket is used for waste photographs and cleanup verification images.

### Step 5: API Configuration

Navigate to:

Project Settings → API Keys

Copy:

* Project URL
* Publishable Key

Add these values to your `.env` file.

**Security:** Never expose Supabase Secret Keys or service role keys in frontend code.

---

## 🤖 AI Waste Classification Setup

EcoTrack supports Gemini Vision through a Supabase Edge Function.

### AI Configuration

The Edge Function is located at:

```text
supabase/functions/classify-waste/index.ts
```

It uses Gemini Vision to provide structured waste analysis.

Expected analysis includes:

* Waste category.
* Severity.
* Confidence.
* Short description.
* Handling recommendations.

### Optional Gemini Deployment

Install Supabase CLI and authenticate:

```bash
supabase login
```

Link your project:

```bash
supabase link --project-ref YOUR_PROJECT_ID
```

Configure the Gemini API key as a Supabase Function Secret:

```bash
supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Deploy the function:

```bash
supabase functions deploy classify-waste
```

If Gemini is not configured, EcoTrack can use its built-in in-browser visual analyzer fallback.

---

## 🌐 Deployment – GitHub + Vercel

EcoTrack can be deployed using Vercel.

### Step 1: Push to GitHub

```bash
git add .
git commit -m "Update EcoTrack project"
git push origin main
```

GitHub Repository:

https://github.com/arinrai39-design/EcoTrack

### Step 2: Import into Vercel

1. Visit https://vercel.com
2. Sign in using GitHub.
3. Select Add New Project.
4. Import the EcoTrack repository.

### Step 3: Configure Build Settings

| Configuration    | Value         |
| ---------------- | ------------- |
| Framework Preset | Vite          |
| Build Command    | npm run build |
| Output Directory | dist          |
| Install Command  | npm install   |

### Step 4: Configure Environment Variables

Add these variables in Vercel Project Settings → Environment Variables:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Use your actual Supabase Project URL and Publishable Key.

Do not add secret keys to frontend environment variables.

### Step 5: Deploy

Click Deploy.

Vercel will build and publish the application with a public HTTPS URL.

The included `vercel.json` handles React Router SPA routing.

After deployment, configure the production website URL in:

Supabase → Authentication → URL Configuration

Add the Vercel domain to the allowed redirect URLs.

---

## 🔐 Security Considerations

* Keep `.env` out of GitHub.
* Never expose Supabase Secret Keys.
* Keep Row Level Security enabled.
* Use role-based database policies.
* Do not allow users to grant themselves Admin privileges.
* Configure production authentication redirects.
* Store Gemini API secrets in Supabase Edge Function secrets.
* Validate image uploads and report data.

---

## 🌱 Expected Impact

EcoTrack aims to:

* Improve campus cleanliness.
* Encourage proper waste segregation.
* Increase student environmental awareness.
* Improve cleaning task coordination.
* Make campus waste management measurable.
* Encourage sustainable habits through Eco Points.

---

## 🔮 Future Enhancements

* Smart dustbin IoT integration.
* QR-based campus waste reporting.
* Advanced AI waste classification.
* Automated cleaning task assignment.
* Campus cleanliness heatmaps.
* Mobile application.
* Sustainability impact analytics.
* Multi-campus support.

---

## 🏆 Project Information

**Project Name:** EcoTrack

**Category:** Artificial Intelligence / Sustainability / Smart Campus

**Event:** Innovation Carnival 2027

**Development Approach:** 4-Day Rapid Project Development

**Frontend:** React + Vite

**Backend:** Supabase

**AI:** Gemini Vision

**Deployment:** GitHub + Vercel

---

## 👨‍💻 Developer

**GitHub:** https://github.com/arinrai39-design

**Repository:** https://github.com/arinrai39-design/EcoTrack

---

### 🌍 EcoTrack – A Cleaner Campus Starts With Us!

**Report Smart. Clean Smart. Live Green.** 🌱

*Built with ❤️ for a cleaner and more sustainable campus.*
