# TaskFlow — Team Task Manager

A full-stack team collaboration app with role-based access control, project management, task tracking, and a live dashboard. Built with **React + Vite + Tailwind** on the frontend and **Express + MongoDB Atlas** on the backend.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Admin Setup](#admin-setup)
- [API Reference](#api-reference)
- [Role-Based Access Control](#role-based-access-control)
- [Deployment](#deployment)

---

## Features

### Authentication
- JWT-based signup and login
- Token stored in `localStorage`, sent as `Bearer` header on every request
- Auto-logout on 401 responses
- Profile editing (name + password)

### Role-Based Access Control
| Action | Admin | Project Owner | Member | Non-member |
|---|---|---|---|---|
| Create project | ✅ | ✅ | ✅ | ✅ |
| Edit/delete any project | ✅ | Own only | ✗ | ✗ |
| Add/remove project members | ✅ | Own only | ✗ | ✗ |
| View project & tasks | ✅ | ✅ | ✅ | ✗ |
| Create task in project | ✅ | ✅ | ✅ | ✗ |
| Delete task | ✅ | ✅ | Reporter only | ✗ |
| Manage users (roles/active) | ✅ | ✗ | ✗ | ✗ |

### Projects
- Create, edit, delete projects
- Status: Active / On Hold / Completed / Archived
- Priority: Low / Medium / High / Critical
- Custom color tags and due dates
- Real-time task progress bar per project
- Board view (kanban columns) and list view on the detail page
- Member management (add/remove users from a project)

### Tasks
- Create tasks with title, description, status, priority, assignee, due date, tags, estimated hours
- Inline status change from board cards and task list
- Overdue detection and visual callout
- Comments per task (add/delete)
- Filter by status, priority, project, assignee, overdue flag
- Reporter-only delete protection

### Dashboard
- Greeting + summary stats (projects, tasks, overdue, completion rate)
- Task activity bar chart (last 30 days)
- Task breakdown by status
- Upcoming deadlines panel (next 7 days)
- Recent tasks panel
- Admin-only: total user count

### Admin Panel (Users page)
- View all users with role and active status
- Promote/demote between Admin and Member
- Activate/deactivate accounts
- Admins cannot modify their own account from this page

---

## Tech Stack

### Frontend
| Package | Purpose |
|---|---|
| React 18 | UI framework |
| Vite | Dev server and bundler |
| Tailwind CSS 3 | Utility-first styling |
| React Router 6 | Client-side routing |
| Axios | HTTP client with interceptors |
| Recharts | Dashboard bar chart |
| React Hot Toast | Notifications |
| Lucide React | Icon library |
| date-fns | Date formatting and comparison |

### Backend
| Package | Purpose |
|---|---|
| Express | REST API server |
| Mongoose | MongoDB ODM |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT auth tokens |
| express-validator | Request validation |
| dotenv | Environment config |
| cors | Cross-origin support |
| nodemon | Dev auto-restart |

---

## Project Structure

```
taskflow/
├── backend/
│   ├── models/
│   │   ├── User.js           # User schema + password hashing
│   │   ├── Project.js        # Project schema with members array
│   │   └── Task.js           # Task schema with comments sub-doc
│   ├── routes/
│   │   ├── auth.js           # POST /signup, /login, GET /me, PUT /profile
│   │   ├── users.js          # GET /users, PUT role/toggle-active
│   │   ├── projects.js       # CRUD + member management
│   │   ├── tasks.js          # CRUD + comments
│   │   └── dashboard.js      # Stats and activity aggregations
│   ├── middleware/
│   │   └── auth.js           # protect, adminOnly, projectAccess
│   ├── .env                  # ← fill this in (see below)
│   ├── .env.example
│   └── server.js             # Express app entry point
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── shared/
│   │   │   │   ├── Layout.jsx        # Sidebar + mobile nav
│   │   │   │   └── Modal.jsx         # Reusable modal wrapper
│   │   │   ├── projects/
│   │   │   │   └── ProjectForm.jsx   # Create/edit project form
│   │   │   └── tasks/
│   │   │       ├── TaskForm.jsx      # Create/edit task form
│   │   │       └── TaskCard.jsx      # Kanban card with inline actions
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # Global auth state + helpers
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── SignupPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ProjectsPage.jsx
│   │   │   ├── ProjectDetailPage.jsx # Board + list view, member mgmt
│   │   │   ├── TasksPage.jsx         # Global task list with filters
│   │   │   ├── UsersPage.jsx         # Admin-only
│   │   │   └── ProfilePage.jsx
│   │   ├── utils/
│   │   │   ├── api.js                # Axios instance + interceptors
│   │   │   └── helpers.js            # Formatters, priority/status configs
│   │   ├── App.jsx                   # Route definitions
│   │   ├── main.jsx
│   │   └── index.css                 # Tailwind + custom design tokens
│   ├── tailwind.config.js
│   ├── vite.config.js                # Proxy /api → localhost:5000
│   └── index.html
│
├── package.json                      # Root convenience scripts
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** v18 or higher
- **npm** v9 or higher
- A **MongoDB Atlas** account (free tier works fine)

### Step 1 — Clone and install

```bash
git clone <your-repo-url>
cd taskflow

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

### Step 2 — Configure environment

Copy the example file and fill in your values:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/taskflow?retryWrites=true&w=majority
JWT_SECRET=pick_any_long_random_string_here
PORT=5000
NODE_ENV=development
```

See [Environment Variables](#environment-variables) for details on each value.

### Step 3 — Run the app

Open two terminals:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server starts on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# App opens on http://localhost:5173
```

The Vite dev server proxies all `/api` requests to `localhost:5000`, so no CORS issues during development.

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `MONGO_URI` | Full MongoDB Atlas connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Secret key for signing JWTs — keep this private | `a_long_random_string` |
| `PORT` | Port for the Express server | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |

### How to get your MongoDB Atlas URI

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) and sign in
2. Create a free **M0** cluster
3. Under **Database Access**, add a user with a username and password
4. Under **Network Access**, add your IP (or `0.0.0.0/0` for all)
5. Click **Connect → Drivers**, copy the connection string
6. Replace `<password>` with your database user's password
7. Replace the database name with `taskflow`

---

## Admin Setup

**The very first account to sign up becomes Admin automatically.** No seeding or config needed.

To set up the app fresh:

1. Start both servers
2. Go to `http://localhost:5173/signup`
3. Sign up with `admin@app.com` and password `Admin@123` (or any credentials you prefer)
4. That account is now Admin and has full access to the Users panel
5. All subsequent signups are Members by default
6. Admins can promote Members to Admin from the Users page

---

## API Reference

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/signup` | Public | Register new user |
| POST | `/auth/login` | Public | Login, returns token |
| GET | `/auth/me` | Protected | Get current user |
| PUT | `/auth/profile` | Protected | Update name or password |

### Users (Admin only for mutations)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/users` | Protected | List all users (with search/role filter) |
| GET | `/users/:id` | Protected | Get a single user |
| PUT | `/users/:id/role` | Admin | Change user role |
| PUT | `/users/:id/toggle-active` | Admin | Activate or deactivate user |

### Projects
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/projects` | Protected | List accessible projects |
| POST | `/projects` | Protected | Create project |
| GET | `/projects/:id` | Member+ | Get project detail |
| PUT | `/projects/:id` | Owner/Admin | Update project |
| DELETE | `/projects/:id` | Owner/Admin | Delete project + tasks |
| POST | `/projects/:id/members` | Owner/Admin | Add member |
| DELETE | `/projects/:id/members/:userId` | Owner/Admin | Remove member |

### Tasks
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/tasks` | Protected | List tasks with filters |
| POST | `/tasks` | Member+ | Create task |
| GET | `/tasks/:id` | Member+ | Get task detail |
| PUT | `/tasks/:id` | Member+ | Update task |
| DELETE | `/tasks/:id` | Reporter/Owner/Admin | Delete task |
| POST | `/tasks/:id/comments` | Member+ | Add comment |
| DELETE | `/tasks/:id/comments/:cid` | Author/Admin | Delete comment |

### Dashboard
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/dashboard/stats` | Protected | Summary stats |
| GET | `/dashboard/activity` | Protected | 30-day task activity |

---

## Role-Based Access Control

### How it works

**Auth middleware** (`middleware/auth.js`) runs on every protected route and attaches `req.user` from the JWT.

Three guard functions:

```
protect         — verifies JWT, blocks unauthenticated requests
adminOnly       — blocks non-admin users
projectAccess() — checks if user is project owner or member
```

### Data scoping

- **Admins** see all projects and all tasks globally
- **Members** only see projects they own or belong to; tasks are filtered to those projects
- Dashboard stats are scoped the same way

---

## Deployment

### Backend — Railway / Render / Fly.io

1. Push the `backend/` folder to a repo or connect your monorepo
2. Set environment variables (`MONGO_URI`, `JWT_SECRET`, `PORT`, `NODE_ENV=production`)
3. Set the start command to `node server.js`
4. Deploy — the server starts on whatever `PORT` the platform assigns

### Frontend — Vercel / Netlify

1. Set the build command to `npm run build` inside `frontend/`
2. Set the output directory to `frontend/dist`
3. Add an environment variable if you're not using the proxy anymore:
   - Create `frontend/.env.production` with `VITE_API_URL=https://your-backend.com/api`
   - Update `frontend/src/utils/api.js` to use `import.meta.env.VITE_API_URL` as the `baseURL`
4. Configure a redirect rule so all routes serve `index.html` (SPA routing)

### CORS in production

Update `backend/server.js` to allow your frontend domain:

```js
app.use(cors({
  origin: 'https://your-frontend.vercel.app',
  credentials: true,
}));
```

---

## Design Notes

The UI uses a dark ink palette with a vivid violet accent. Typography is set in **Sora** (sans) and **JetBrains Mono** (code). All interactive states have explicit hover, focus, and active styles. Modals trap scroll and close on `Escape`. The sidebar collapses to a slide-over on mobile. No design system or component library was used — all components are hand-built with Tailwind utility classes.
