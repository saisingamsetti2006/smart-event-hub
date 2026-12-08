# Smart Event Hub 🚀
### Full-Stack MERN College Event Management & QR Attendance Platform

**Smart Event Hub** is a collegiate event discovery, management, ticketing, and verification system engineered for students, campus club organizers, and academic administrators. It combines rich visual aesthetics (deep navy/electric violet foundation, glassmorphism, responsive cards) with robust backend capabilities: atomic seat reservations, real-time Cloudinary image processing, cryptographically signed digital passes, webcam QR scanner check-in, and verified-attendance attendee feedback.

---

## 🌟 Key Features

### 1. Exactly Three User Roles
- 👑 **Administrator**:
  - Review pending event submissions with poster previews.
  - Approve or reject events with **mandatory administrative feedback reasons**.
  - Verify and audit club organizer accounts.
  - Platform-wide analytics (user counts, category distributions, registration stats).
  - Account suspension and reactivation controls.
  - Ability to remove non-compliant published events.
- 🎪 **Organizer (Club / Society Host)**:
  - Create and manage drafts, submit for admin approval.
  - Multipart poster image uploads with auto Cloudinary integration and local fallback.
  - Modifying approved event dates/venues triggers automatic re-approval safeguards.
  - Live **in-browser webcam QR Scanner** (`html5-qrcode`) for fast ticket verification at venue doors.
  - Attendee roster management with real-time check-in status and **CSV export**.
  - Rejection explanation viewer with one-click "Edit & Resubmit".
- 🎓 **Student**:
  - Discover approved campus events with full-text search, category chips, and time filters.
  - Atomic seat reservation preventing overbooking under high concurrency.
  - Access **Digital QR Ticket Passes** with unique unguessable tokens (`SEH-...`).
  - Print / download digital event passes.
  - Free cancellation option prior to event start.
  - Verified-attendance restricted reviews (students can only review events they actually attended).

---

## 🛠 Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Axios, Lucide React, HTML5-QRCode
- **Backend**: Node.js, Express.js, JWT in secure `httpOnly` cookies, bcryptjs, Multer, Helmet, Rate Limiter
- **Database**: MongoDB (Local or MongoDB Atlas) via Mongoose schemas, compound unique indexes, atomic counters
- **Image Cloud Storage**: Cloudinary SDK (with automatic fallback to local uploads directory if API keys are omitted)
- **Ticketing & Attendance**: Unguessable UUID/crypto ticket tokens + `qrcode` Data URL generation

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher (Tested with Node v26)
- **MongoDB**: Local MongoDB service running on `mongodb://127.0.0.1:27017` OR a MongoDB Atlas connection URI

### 2. Installation
Install all dependencies for both backend and frontend:
```bash
# From the project root
npm run install:all
```
*(Or navigate to `/backend` and run `npm install`, then `/frontend` and run `npm install`)*

### 3. Environment Configuration
Both backend and frontend come pre-configured with development defaults.

- **Backend** (`backend/.env`):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/smart_event_hub
JWT_SECRET=smart_event_hub_super_secret_jwt_key_2026_dev_college_platform
JWT_EXPIRES_IN=7d

# Cloudinary (Optional - leaves local disk uploads active if empty)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

- **Frontend** (`frontend/.env.example`):
```env
VITE_API_BASE_URL=/api
```

---

## 📦 Demo Accounts & Database Seeding

Populate the database with realistic campus hackathons, cultural festivals, workshops, sports championships, existing tickets, and demo users:

```bash
# From project root
npm run seed
```
*(Or `npm run seed` inside `/backend`)*

### Default Demo Credentials:
| Role | Email | Password | Status | Permissions |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin@college.edu` | `Admin@123` | Active | Full Administrative Rights |
| **Organizer (Verified)** | `acm@college.edu` | `Organizer@123` | Verified | Create events, scan passes, view roster |
| **Organizer (Cultural)** | `cultural@college.edu` | `Organizer@123` | Verified | Create events, manage drafts |
| **Organizer (Pending)** | `robotics@college.edu` | `Organizer@123` | Pending Verification | Requires admin verification |
| **Student** | `student@college.edu` | `Student@123` | Active | Register, view QR pass, submit reviews |

> 💡 **Tip**: The login page features **One-Click Demo Account Quick Pickers** to switch between Admin, Organizer, and Student without typing.

---

## 🏃 Running the Application

### Option A: Run Backend and Frontend Concurrently

In **Terminal 1** (Backend):
```bash
npm run dev:backend
```
*API Server will start on `http://localhost:5000/api`*

In **Terminal 2** (Frontend):
```bash
npm run dev:frontend
```
*Vite Frontend dev server will start on `http://localhost:5173`*

---

## 🧪 Running Automated Tests

Run the backend integration test suite covering bcrypt hashing, role authorization, event state transitions, atomic capacity checks, and QR attendance check-ins:

```bash
npm test
```
*(Or inside `/backend` run `npm test`)*

**Test Suite Coverage:**
- ✔ 1. Authentication: verifies bcrypt password hashing and token generation
- ✔ 2. Authorization: verifies strict role barriers (Admin, Organizer, Student)
- ✔ 3. Event Lifecycle: verifies `draft` -> `pending` -> `approved` -> `rejected`
- ✔ 4. Registration & Capacity: verifies atomic seat limit enforcement and duplicate registration rejection
- ✔ 5. QR Attendance: verifies ticket validation, single check-in enforcement, and duplicate check-in prevention
- ✔ 6. Verified Attendance Feedback: verifies only checked-in attendees can leave reviews

---

## 📡 REST API Reference Summary

### Authentication (`/api/auth`)
- `POST /register`: Register as student or club organizer
- `POST /login`: Log in and receive secure `httpOnly` JWT cookie
- `GET /me`: Get current session and unread notifications
- `PUT /profile`: Update profile info
- `POST /logout`: Clear session cookie

### Events (`/api/events`)
- `GET /`: Discover approved events (with `search`, `category`, `timeFilter`, `sort`, `page`)
- `GET /:id`: View event details and user registration state
- `GET /organizer/my-events`: Organizer's event roster and statistics
- `POST /`: Create draft or submit event (Multer poster upload)
- `PUT /:id`: Edit event (triggers re-approval if date/capacity changes on approved event)
- `POST /:id/submit`: Submit draft or rejected event for review
- `POST /:id/cancel`: Cancel event and alert registered attendees
- `DELETE /:id`: Delete draft (organizer) or delete event (admin)

### Admin Console (`/api/admin`)
- `GET /dashboard`: Platform KPI statistics
- `GET /pending-events`: Submissions awaiting approval
- `POST /events/:id/review`: Approve or reject submission (mandatory reason)
- `GET /users`: User roster with search and role filters
- `PUT /users/:id/status`: Suspend or reactivate user
- `PUT /users/:id/verify-organizer`: Approve or reject organizer application
- `DELETE /events/:id`: Remove inappropriate published event with reason

### Registrations & Tickets (`/api/registrations`)
- `POST /register`: Student atomic event registration (issues ticket + QR code)
- `GET /my-registrations`: Student active and past registrations
- `POST /:id/cancel`: Cancel registration before start time and release seat
- `GET /event/:eventId/attendees`: Organizer attendee roster and CSV export

### Attendance Check-In (`/api/attendance`)
- `POST /check-in`: Organizer scans QR code / enters ticket ID (verifies registration, single check-in, records timestamp)
- `GET /event/:eventId`: Attendance records and live check-in percentage

### Feedback & Reviews (`/api/feedback`)
- `POST /`: Submit 1-5 star review (strictly validates attendee check-in)
- `GET /event/:eventId`: View public reviews and average rating

### Notifications (`/api/notifications`)
- `GET /`: Get user notification feed
- `PUT /:id/read`: Mark notification as read
- `PUT /read-all`: Mark all notifications as read

---

## 🔒 Security & Data Integrity Highlights
- **Atomic Capacity Enforcement**: MongoDB `$expr: { $lt: ['$registeredCount', '$capacity'] }` ensures zero overbooking under race conditions.
- **Role Isolation**: Strict middleware guards ensure students cannot access organizer or admin actions.
- **Unguessable Tickets**: Cryptographically random alphanumeric identifiers prevent ticket guessing.
- **Single Check-In Constraint**: Compound unique index `{ registrationId: 1 }` prevents double ticket check-ins.
- **Verified Reviews**: Attendee validation check guarantees only genuine participants can review events.
