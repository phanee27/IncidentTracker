# Incident Tracker

A web-based IT incident management application built with the MERN stack (MongoDB, Express, React, Node.js). Users report technical issues, support agents work on them, and admins oversee everything, with **role-based access control enforced on the backend**.

**Live demo:** https://incidenttracker-4znt.onrender.com

> Hosted on Render's free tier: after about 15 minutes without visitors the app sleeps, so the first page load can take 30–60 seconds.

### Demo accounts

Use these accounts to try each role on the live demo:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@gmail.com` | `admin123` |
| Support Agent | `agent1@gmail.com` | `agent1@123` |
| Reporter | `phanee@gmail.com` | `phanee123` |

New accounts created on the **Register** page are always Reporters. These are shared demo accounts, so please don't delete other people's incidents or change user roles.

![Admin dashboard](screenshots/03-admin-dashboard.png)

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Role-Based Permission Matrix](#role-based-permission-matrix)
6. [MongoDB Database Structure](#mongodb-database-structure)
7. [API Endpoint Documentation](#api-endpoint-documentation)
8. [Installation](#installation)
9. [Environment Variables](#environment-variables)
10. [Running the Application](#running-the-application)
11. [Admin Account Initialization](#admin-account-initialization)
12. [Screenshots](#screenshots)
13. [Testing](#testing)
14. [Security Implementation](#security-implementation)
15. [Known Limitations](#known-limitations)
16. [AI Development Experience – Code0](#ai-development-experience--code0)

---

## Problem Statement

In many teams, IT issues are reported through chat messages, emails or in person. Requests get lost, nobody knows who is working on what, and reporters cannot see progress. **Incident Tracker** gives every issue a single record with a clear owner and status, so that:

- **Reporters** can log an issue in seconds and follow its progress.
- **Support agents** can see the queue, pick up work and record how each issue was fixed.
- **Admins** can assign work, manage roles and see the overall picture.

## Features

**Authentication**
- Registration with name, email, password and password confirmation (all validated)
- Login with JWT stored in an **HttpOnly cookie**; logout clears the cookie
- Every new account is a Reporter; there is no public Admin registration
- Session restored automatically on page reload (`GET /api/auth/me`)

**Incident management**
- Create, view, edit and delete incidents, with permissions per role
- Status workflow: **Open → In Progress → Resolved → Closed** (one step at a time)
- Resolution notes are required to mark an incident as Resolved, and cannot be removed once it is Resolved or Closed
- Admins assign incidents to registered Support Agents
- Search by title; filter by status, priority and category; pagination
- Filters are stored in the URL, so dashboard cards link straight to filtered lists

**Dashboards** (one per role)
- Admin: total, open, in progress, resolved, closed incidents, total users, recent incidents
- Agent: total, assigned to me, open, in progress, resolved, recently updated incidents
- Reporter: my total, open, in progress, resolved, recently reported incidents
- Simple status and priority breakdown bars built with plain CSS (no chart library)

**User management (Admin)**
- List all users with search and role filter
- Switch users between Reporter and Support Agent

**UI/UX**
- Responsive SaaS-style layout with a sidebar (collapses into a menu on mobile)
- Status badges, priority indicators, toast notifications, loading states, empty states
- Confirmation dialog before deleting

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, JavaScript, Tailwind CSS v4, React Router DOM, Axios, Lucide React |
| Backend | Node.js, Express 5, REST APIs |
| Database | MongoDB Atlas, Mongoose 8 |
| Auth & Security | JSON Web Tokens (`jsonwebtoken`), bcryptjs, cookie-parser, CORS, dotenv, express-validator |
| Testing | Jest, Supertest, mongodb-memory-server (tests only), Postman |

## System Architecture

### Overview

```mermaid
flowchart LR
    subgraph Browser["User's browser"]
        UI["React app<br/>React Router · Tailwind CSS"]
        AX["Axios<br/>withCredentials: true"]
    end

    subgraph Server["Node.js + Express (one Render web service)"]
        STATIC["Static files<br/>client/dist + SPA fallback"]
        ROUTES["REST API routes<br/>/api/auth · /api/incidents · /api/users"]
        MW["Middleware<br/>protect (JWT) · authorize (role) · validate"]
        CTRL["Controllers<br/>auth · incident · user"]
        MODELS["Mongoose models<br/>User · Incident"]
        ERR["Central error handler"]
    end

    DB[("MongoDB Atlas<br/>incident_tracker<br/>users · incidents")]

    UI -- "page requests" --> STATIC
    UI --> AX
    AX -- "HTTPS /api/* + HttpOnly JWT cookie" --> ROUTES
    ROUTES --> MW --> CTRL --> MODELS --> DB
    CTRL -. "thrown errors" .-> ERR
```

- **Frontend:** a React single-page app. All API calls go through one Axios instance in `services/api.js`, which sends the auth cookie automatically.
- **Backend:** in production one Express server serves both the built React app and the REST API, so they share one URL and the login cookie is first-party.
- **Database:** MongoDB Atlas, accessed only by the backend through Mongoose. Credentials stay in server environment variables.
- **Local development:** Vite serves the React app on port 5173 and the API runs separately (port 5000, or 5001 on macOS). CORS allows the frontend's origin.

### Request lifecycle

Logging in, then updating an incident:

```mermaid
sequenceDiagram
    actor User
    participant React as React app
    participant API as Express API
    participant MW as Middleware
    participant Ctrl as Controller
    participant DB as MongoDB Atlas

    User->>React: Enter email and password
    React->>API: POST /api/auth/login
    API->>DB: Find user by email
    DB-->>API: User with bcrypt hash
    API->>API: bcrypt.compare, then sign JWT
    API-->>React: 200 + Set-Cookie token (HttpOnly)

    User->>React: Change an incident's status
    React->>API: PUT /api/incidents/:id (cookie sent automatically)
    API->>MW: protect: verify JWT, load user from DB
    MW->>MW: express-validator rules
    MW->>Ctrl: updateIncident
    Ctrl->>DB: Find incident
    Ctrl->>Ctrl: Check role, ownership, allowed fields, workflow
    Ctrl->>DB: Save changes
    Ctrl-->>React: 200 updated incident (or 400 / 403 / 404)
```

The frontend hides buttons a user is not allowed to use, but **every rule is enforced again on the backend**. The UI checks only keep the interface tidy.

### Folder structure

```
incident-tracker/
├── client/                     React + Vite frontend
│   └── src/
│       ├── assets/             Logo
│       ├── components/         Reusable UI (table, form, badges, dialogs, route guards, sidebar)
│       ├── context/            AuthContext (logged-in user), ToastContext (notifications)
│       ├── hooks/              useAuth, useToast, useDebounce
│       ├── layouts/            AppLayout (sidebar + page), AuthLayout (login/register)
│       ├── pages/              One file per page, plus pages/dashboards/ for each role
│       ├── services/           Axios instance and API calls (auth, incidents, users)
│       ├── utils/              Constants, formatters, UI permission helpers
│       ├── App.jsx             Routes
│       └── main.jsx            Entry point
├── server/                     Express REST API
│   ├── config/db.js            MongoDB Atlas connection
│   ├── models/                 User and Incident Mongoose schemas
│   ├── controllers/            Business logic (auth, incidents, users)
│   ├── middleware/             protect (JWT), authorize (roles), validate, error handling
│   ├── routes/                 Endpoint definitions + express-validator rules
│   ├── utils/generateToken.js  Signs the JWT and sets/clears the cookie
│   ├── scripts/seedAdmin.js    Creates the first Admin account
│   ├── tests/                  Jest + Supertest API tests
│   └── server.js               App setup and server start
├── postman/                    Postman collection for manual API testing
├── screenshots/
└── package.json                Root scripts: build the client and start the server as one service
```

## Role-Based Permission Matrix

| Action | Admin | Support Agent | Reporter |
|---|:---:|:---:|:---:|
| View all incidents | ✅ | ✅ | ❌ (own only) |
| View incidents assigned to me | — | ✅ | — |
| View incident details | ✅ | ✅ | Own only |
| Create incident | ✅ | ✅ | ✅ |
| Edit title / description / category | ✅ | ❌ | Own, while **Open** |
| Change priority | ✅ | ✅ | ❌ |
| Change status | ✅ | ✅ | ❌ |
| Add resolution notes / resolve | ✅ | ✅ | ❌ |
| Assign incident to an agent | ✅ | ❌ | ❌ |
| Delete incident | ✅ | ❌ | Own, while **Open** |
| View all users | ✅ | ❌ | ❌ |
| Change user role (Reporter ↔ Agent) | ✅ | ❌ | ❌ |
| Dashboard statistics | All incidents + users | All incidents + assigned | Own incidents |

Additional rules:
- Status can only move one step forward: Open → In Progress → Resolved → Closed.
- Resolved and Closed incidents must have resolution notes: they are required when resolving and cannot be cleared afterwards (they can still be edited).
- Incidents can only be assigned to users with the `agent` role.
- Admins cannot change their own role or another admin's role, and the Admin role can never be granted through the API.
- When an agent is demoted to reporter, their Open/In Progress incidents become unassigned.

## MongoDB Database Structure

Database: `incident_tracker` (existing MongoDB Atlas cluster). Collections are created automatically by Mongoose when the first document is inserted.

### `users`

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `name` | String | required, max 50 |
| `email` | String | required, **unique**, lowercase |
| `password` | String | required, **bcrypt hash**, `select: false`, never returned by the API |
| `role` | String | enum `admin`, `agent`, `reporter`; default `reporter` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### `incidents`

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Displayed in the UI as `INC-XXXXXX` (last 6 characters) |
| `title` | String | required, max 120 |
| `description` | String | required, max 2000 |
| `category` | String | enum `Hardware`, `Software`, `Network`, `Access`, `Email`, `Other` |
| `priority` | String | enum `Low`, `Medium`, `High`, `Critical`; default `Medium` |
| `status` | String | enum `Open`, `In Progress`, `Resolved`, `Closed`; default `Open` |
| `createdBy` | ObjectId → `User` | required; populated with name and email |
| `assignedTo` | ObjectId → `User` | optional; populated with name and email |
| `resolutionNotes` | String | optional, max 2000 |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

## API Endpoint Documentation

Base URL: `http://localhost:5000/api` (or `http://localhost:5001/api` on macOS, see [Ports on macOS](#ports-on-macos)). All responses are JSON. Errors have the shape `{ "message": "..." }`; validation errors also include `errors: [{ field, message }]`.

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Body: `name`, `email`, `password`, `confirmPassword`. Creates a **reporter**, sets the auth cookie. `201`, or `400` (validation) / `409` (email exists) |
| POST | `/auth/login` | Public | Body: `email`, `password`. Sets the auth cookie. `200` or `401` |
| POST | `/auth/logout` | Public | Clears the auth cookie |
| GET | `/auth/me` | Logged in | Returns the current user. `401` if not logged in or the token is invalid/expired |

### Incidents

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/incidents` | All roles | Body: `title`, `description`, `category?`, `priority?`. Creator is the logged-in user, status is always `Open` |
| GET | `/incidents` | All roles | Reporters receive only their own. Query: `search`, `status`, `priority`, `category`, `assigned=me` (agents), `page`, `limit` (max 50). Returns `{ incidents, pagination: { page, limit, total, totalPages } }` |
| GET | `/incidents/stats` | All roles | Role-specific dashboard numbers: `total`, `byStatus`, `byPriority`, `recent`, plus `totalUsers` (admin) or `assignedToMe` (agent) |
| GET | `/incidents/:id` | All roles | Reporters: own incidents only (`403` otherwise) |
| PUT | `/incidents/:id` | All roles (field rules) | Admin: any field incl. `assignedTo`. Agent: `status`, `priority`, `resolutionNotes`. Reporter: `title`, `description`, `category` on own Open incidents. Sending a field your role may not change returns `403` |
| DELETE | `/incidents/:id` | Admin, Reporter | Admin: any. Reporter: own incidents while Open. Agents get `403` |

### Users

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/users` | Admin | All users (no password hashes). Optional `?role=agent` |
| PUT | `/users/:id/role` | Admin | Body: `{ "role": "reporter" \| "agent" }` |

### Status codes used

`200` OK · `201` Created · `400` Validation error / invalid id / invalid status change · `401` Not logged in or invalid token · `403` Logged in but not allowed · `404` Not found · `409` Duplicate email · `413` Request body over 10 KB · `500` Server error

A ready-made Postman collection is in [`postman/Incident-Tracker.postman_collection.json`](postman/Incident-Tracker.postman_collection.json).

## Installation

**Prerequisites**
- Node.js 18 or newer (developed with Node 26) and npm
- Access to the MongoDB Atlas cluster, with your IP address added to the Atlas **Network Access** list

```bash
git clone https://github.com/phanee27/IncidentTracker.git
cd IncidentTracker

cd server
npm install

cd ../client
npm install
```

## Environment Variables

### Backend: `server/.env`

Copy the example file and fill in the values:

```bash
cd server
cp .env.example .env
```

| Variable | Example | Description |
|---|---|---|
| `PORT` | `5000` (`5001` on macOS) | Port of the Express API |
| `MONGO_URI` | `mongodb+srv://<DB_USER>:<DB_PASSWORD>@<CLUSTER_HOST>/incident_tracker?retryWrites=true&w=majority` | Atlas connection string (Atlas → Connect → Drivers). Special characters in the password must be URL-encoded, e.g. `@` → `%40`, otherwise the driver reads part of the password as the host name |
| `JWT_SECRET` | long random string | Secret used to sign tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `1d` | Token (and cookie) lifetime |
| `NODE_ENV` | `development` | `production` makes the cookie `Secure` (HTTPS only), hides error details and makes Express serve the built React app |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin (the React app) |
| `ADMIN_NAME` | `Admin` | Used by the seed script |
| `ADMIN_EMAIL` | `admin@example.com` | Used by the seed script |
| `ADMIN_PASSWORD` | 8–72 characters | Used by the seed script (stored only as a bcrypt hash) |

### Frontend: `client/.env` (optional)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | URL of the API during development. Required when the backend does not run on port 5000 (e.g. `http://localhost:5001/api` on macOS). Ignored in production builds, which always call `/api` on the same domain |

```bash
cd client
cp .env.example .env
```

`.env` files are listed in `.gitignore` and must never be committed. Only `.env.example` files are tracked.

## Running the Application

Open two terminals. Run `npm run seed:admin` once beforehand (see [Admin Account Initialization](#admin-account-initialization)).

**Backend**

```bash
cd server
npm run dev
```

**Frontend**

```bash
cd client
npm run dev
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000, or http://localhost:5001 on macOS (health check: `/api/health`) |
| Database | Existing MongoDB Atlas cluster |

**Available scripts**

| Folder | Script | What it does |
|---|---|---|
| server | `npm run dev` | Starts the API with `node --watch` (restarts on file changes) |
| server | `npm start` | Starts the API |
| server | `npm run seed:admin` | Creates the first Admin account |
| server | `npm test` | Runs the Jest + Supertest test suite |
| client | `npm run dev` | Starts the Vite dev server |
| client | `npm run build` | Production build into `client/dist` |
| client | `npm run lint` | Lints the frontend (oxlint) |

### Ports on macOS

On macOS 12+, the *AirPlay Receiver* already listens on port 5000. The API then cannot start on that port, and the browser shows failed requests (often reported as CORS errors). This project was developed on macOS with the API on **port 5001**:

| File | Setting |
|---|---|
| `server/.env` | `PORT=5001` |
| `client/.env` | `VITE_API_URL=http://localhost:5001/api` |

Alternatively, turn the receiver off (System Settings → General → AirDrop & Handoff → AirPlay Receiver) and keep port 5000.

> A `401` response from `GET /api/auth/me` in the browser console before you log in is expected: the app checks for an existing session when it loads.

## Admin Account Initialization

Public registration always creates Reporters, so the first Admin is created with a seed script:

1. Set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`.
2. Run:

   ```bash
   cd server
   npm run seed:admin
   ```

The script:
- connects to MongoDB using `MONGO_URI`
- does nothing if an admin account already exists (safe to run again)
- refuses to run if `ADMIN_EMAIL` already belongs to a non-admin user
- creates the admin through the `User` model, whose `pre('save')` hook hashes the password with bcrypt, so no plain-text password is ever stored

After logging in as Admin, promote users to Support Agent on the **User Management** page.

## Screenshots

The screenshots were taken from the app running locally with demo data.

| | |
|---|---|
| **Login**<br>![Login](screenshots/01-login.png) | **Register**<br>![Register](screenshots/02-register.png) |
| **Admin dashboard**<br>![Admin dashboard](screenshots/03-admin-dashboard.png) | **Incidents list (search, filters, pagination)**<br>![Incidents list](screenshots/04-incidents-list.png) |
| **Incident details**<br>![Incident details](screenshots/05-incident-details.png) | **Admin edit / assign**<br>![Admin edit](screenshots/06-admin-edit-incident.png) |
| **User management**<br>![User management](screenshots/07-user-management.png) | **Agent dashboard**<br>![Agent dashboard](screenshots/08-agent-dashboard.png) |
| **Agent update (status, priority, notes)**<br>![Agent update](screenshots/09-agent-update-incident.png) | **Reporter dashboard**<br>![Reporter dashboard](screenshots/10-reporter-dashboard.png) |
| **Report an incident**<br>![Create incident](screenshots/11-create-incident.png) | |

## Testing

### Automated API tests (Jest + Supertest)

```bash
cd server
npm test
```

The tests run against a temporary **in-memory MongoDB** (`mongodb-memory-server`, a dev dependency) started in `tests/globalSetup.js`, so they never read or write the Atlas database. The first run downloads a MongoDB binary (about 100 MB), which is then cached.

41 tests in 3 suites cover:

| Area | What is checked |
|---|---|
| Registration | Success, bcrypt hashing, HttpOnly cookie, role in body ignored, duplicate email (`409`), invalid email, short / too long password, password mismatch |
| Login & JWT | Valid login, wrong password and unknown email give the same `401`, NoSQL-injection payload rejected, `/me` with a valid / missing / invalid token, logout clears the cookie |
| Incidents | Creation defaults, validation, reporter sees only own incidents, admin/agent see all, invalid id `400`, missing `404`, empty update `400`, body over 10 KB `413` |
| Search & filters | Title search (case-insensitive, regex characters escaped), status/priority/category filters, pagination |
| Reporter rules | Edit/delete own Open incident; blocked for others' incidents, after leaving Open, and for status/priority/assignment |
| Agent rules | Status workflow, resolution notes required and cannot be cleared on Resolved/Closed incidents, no skipping steps, cannot delete/assign/edit title, `assigned=me` |
| Admin rules | Assign to agent only, unassign, edit everything, delete |
| Dashboard stats | Correct numbers per role |
| User management | Admin only (`401`/`403` for others), promote, admin role never grantable, cannot change own or other admin's role, demoted agent's incidents unassigned |

### Manual API testing (Postman)

Import `postman/Incident-Tracker.postman_collection.json` and set the collection variable `baseUrl` to your API URL (default `http://localhost:5000/api`, `http://localhost:5001/api` on macOS). Postman stores the auth cookie after **Login** and sends it with later requests. The **Create incident** request saves the new id into `{{incidentId}}`. Set `{{userId}}` from the **List users** response to test role changes and assignment.

### Manual UI checks performed

All three roles were tested in the browser: registration (including duplicate email), invalid and valid login, logout, redirects for protected/admin-only routes, dashboards, search and filters, create/edit/delete with the confirmation dialog, assignment, the agent resolving with notes, reporter ownership restrictions, the 404 page and the mobile layout.

## Security Implementation

| Concern | Implementation |
|---|---|
| Password storage | bcryptjs hash (10 salt rounds) in a Mongoose `pre('save')` hook. Passwords limited to 8–72 bytes, because bcrypt ignores bytes after 72 |
| Password exposure | `select: false` on the schema and a `toJSON` transform that removes it from every response |
| Authentication | Signed JWT (`JWT_SECRET`, `JWT_EXPIRES_IN`) in an **HttpOnly** cookie, so JavaScript in the page cannot read it |
| Cookie settings | `HttpOnly`; `SameSite=Lax` (not sent on cross-site requests, which helps against CSRF); `Secure` when `NODE_ENV=production`; expiry matches the token. In production the React app and API share one domain, so the cookie is first-party in every browser |
| Token checks | `protect` middleware verifies the token, rejects invalid/expired tokens and loads the user from the database on every request, so role changes take effect immediately |
| Authorization | Reusable `authorize(...roles)` middleware for route-level rules; ownership and field-level rules in controllers |
| Mass assignment | Create/register pick fields explicitly; updates reject any field the role may not change; the `role` field is never read from register requests |
| Input validation | express-validator on all bodies and ids; enum whitelists for query filters; user search text is regex-escaped |
| NoSQL injection | Non-string values (e.g. `{"$gt": ""}`) fail validation; query filters only accept known enum values |
| CORS | Only `CLIENT_URL` is allowed, with `credentials: true` |
| Secrets | All secrets in `server/.env` (git-ignored); the frontend never sees database credentials |
| Errors | Centralized error handler (invalid ObjectId, validation, duplicate key, bad JSON, oversized body `413`); stack traces only in development |
| Request size | JSON body limited to 10 KB |

## Known Limitations

- **No rate limiting or Helmet** (deliberately out of scope for this assessment), so login is not protected against brute-force attempts.
- **No email verification or password reset**; users cannot edit their profile or change their password.
- **No token revocation**: logout clears the cookie, but a copied token stays valid until it expires.
- **Strict forward-only workflow**: a Closed incident cannot be reopened, and an incorrect status change cannot be undone through the UI.
- **No activity history**: only the current state of an incident is stored, not who changed what and when.
- **Short incident ids** (`INC-` + last 6 characters of the ObjectId) are for display; they are not guaranteed to be sequential.
- Title search uses a case-insensitive regular expression, which is fine for this scale but would need a text index for large datasets.
- **`NODE_ENV` must be `production` when deployed**: otherwise the React app is not served, cookies are sent without `Secure`, and `500` responses include stack traces.
- **Render free tier sleeps** after about 15 minutes without traffic, so the first request afterwards takes 30–60 seconds.
- Mongoose 8 is used instead of 9: the MongoDB driver bundled with Mongoose 9 cannot connect inside Jest's test sandbox.

## AI Development Experience – Code0

| # | Activity / task | How Code0 was used | Result & what I changed or verified myself |
|---|---|---|---|
| 1 | Setting up and running the project | Asked Code0 to check and run the project. It found the local checkout, read the README and `package.json` files, and listed the setup steps (env files, `npm install`, `seed:admin`, two dev servers) | Followed the steps myself and ran the backend and frontend locally |
| 2 | Debugging a login failure | Code0 read the auth code (controller, routes, token utility, Axios instance) and found no bug in it. From the browser console errors I pasted, it found that macOS AirPlay Receiver was using port 5000, so API calls failed with a CORS error | Moved the API to port 5001 (`PORT` in `server/.env`, `VITE_API_URL` in `client/.env`) and confirmed requests reached the server |
| 3 | Understanding a `401` on `/api/auth/me` | Code0 explained that the app checks for an existing session on load, so a `401` before login is expected | Registered and logged in successfully. Created an Admin (seed script) and a Reporter |
| 4 | Testing the three roles | Code0 explained that Support Agents are created by an Admin promoting a Reporter in User Management, and gave a checklist for each role | Tested the role flows in the browser |
| 5 | Project review and README check | Code0 checked the README against the code (39 tests in 3 suites, API routes, permission rules) and ran a code review and a security review | Found no critical issues. Fixes to make: resolution notes can be cleared after resolving, an oversized request returns 500 instead of 413, and the Atlas host and username should be placeholders in the docs. Made `postman/` and `screenshots/` git-ignored |

**Reflection:** Code0 was most useful for debugging. It ruled out the code first, then used the exact console errors to find an environment problem (macOS port 5000) that I would not have suspected. It also explained that a `401` on page load was normal rather than a bug. The reviews found real edge cases in the status workflow and error handling, plus a deployment risk around `NODE_ENV`. What needed correcting: in the first session no project folder was open, so Code0 could read the code but not edit files or run commands. I learned to open the repository folder first so it can make and test changes directly.
