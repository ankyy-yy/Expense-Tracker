# FinFlow — Premium Expense Management System

FinFlow is a modern, full-stack personal finance and expense management system designed to offer rich analytical dashboards, budget tracking, recurring income/bill schedules, and detailed ledger statements. 

To enable immediate evaluation without database setup friction, the backend incorporates a **smart DB fallback mode**: if `MONGODB_URI` is missing or if MongoDB is unavailable, it automatically switches to storing data in a local JSON database directory (`backend/.data/`).

## Key Features

1. **Dashboard & Analytics**: Track monthly incomes, expenses, all-time balance, historical savings pacing (area charts), and category distributions (pie charts) dynamically.
2. **Auth & Protection**: Registration and login secured by `bcrypt` password hashing and stateless `JWT` tokens.
3. **Ledger Management**: CRUD capabilities for expenses and incomes with advanced sorting, keyword searching, and date-range filters.
4. **Interactive Budgeting**: Monthly limits set category-wise with color-coded gauge pacing bars (Green for safe, Yellow for >80% spent, Red for exceeded limits) and automated budget alerts.
5. **Recurring Scheduler**: Support for daily, weekly, and monthly bill/income templates that auto-process in the background.
6. **Custom categories & settings**: User profiles with custom currencies and customizable spending tags.
7. **Report Exports**: Download ledger logs directly to CSV spreadsheet format.
8. **Premium Themes**: Responsive sidebar layout with smooth transitions and glassmorphism-inspired dark/light theme switching.

---

## Technology Stack

- **Frontend**: React (v18), Vite, Recharts (Visualizations), Lucide React (Icons), Axios, Custom HSL Hued Glassmorphism Styling
- **Backend**: Node.js, Express, JWT, BcryptJS, Morgan Logger
- **Database**: MongoDB (Mongoose) with an automatic local JSON database engine fallback

---

## Directory Structure

```
expense-management-system/
├── package.json               # Root tasks to run concurrently
├── README.md                  # Comprehensive setup instructions
├── .gitignore                 # Repo-wide ignores (env, node_modules, builds)
├── render.yaml                # Render deploy template (backend)
├── backend/
│   ├── src/
│   │   ├── config/            # DB settings
│   │   ├── controllers/       # Route controllers (Auth, Expenses, Income, Budgets, Reports, Notifications)
│   │   ├── models/            # Mongoose Schemas (User, Expense, Income, Budget, Recurring, Notification)
│   │   ├── middleware/        # JWT auth verification
│   │   ├── routes/            # Express endpoint mappings
│   │   └── services/          # Recurring Scheduler & Local JSON Database engine
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── .env.example           # Frontend env template (VITE_API_URL)
    ├── src/
    │   ├── components/        # Reusable UI (Sidebar, Navbar, Modal, BudgetProgress)
    │   ├── context/           # React Context (Auth, Theme, Expenses)
    │   ├── pages/             # Layout screens (Login, Register, Dashboard, Expenses, Income, Budgets, Reports, Settings)
    │   ├── utils/             # Axios API client
    │   ├── index.css          # Design system & Glassmorphic variables
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    └── package.json
```

---

## Installation & Setup

### Prerequisites
Make sure you have **Node.js** (v16 or higher) and **npm** installed on your machine.

### 1. Clone / open the project
Open the project folder in your editor/terminal.

### 2. Configure Environment Variables
Inside the `backend/` directory, create a `.env` file (copied from `.env.example`):
```bash
# Example configurations inside backend/.env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/expense-manager
JWT_SECRET=supersecretjwtkey123!@#
NODE_ENV=development
```

**Notes**
- `backend/.env` should **never** be committed (it’s ignored by `.gitignore`).
- If you leave `MONGODB_URI` blank (or MongoDB is down), the app falls back to `backend/.data/`.
- For deployment (Render), **local MongoDB won’t work**. Use MongoDB Atlas and set `MONGODB_URI` to the Atlas connection string.

### 3. Configure Frontend API URL (optional for local)
The frontend uses:
- `VITE_API_URL` (defaults to `http://localhost:5000/api`)

You can create `frontend/.env` from `frontend/.env.example` if you want to override locally.

### 3. Install All Dependencies
From the root folder, run:
```bash
npm run install:all
```
This single command installs the required modules for the root task runner, the backend server, and the frontend client.

---

## Running the Application

### Development Mode
To start both the backend server and Vite frontend concurrently in development mode (with hot-reloading), run from the root folder:
```bash
npm run dev
```
- **Backend API**: Running on [http://localhost:5000](http://localhost:5000)
- **Frontend Client**: Running on [http://localhost:5173](http://localhost:5173)

### Production Mode
To build the frontend client and run the production server, execute:
```bash
npm run start
```
This runs backend + builds and previews the frontend (useful locally). For real hosting, deploy via Render/Vercel.

---

## Deployment (Render + Vercel)

### Backend on Render
1. Push the repo to GitHub.
2. Render → **New** → **Web Service** → connect repo.
3. **Root Directory**: `backend`
4. **Build Command**: `npm install`
5. **Start Command**: `npm start`
6. Set environment variables:
   - `MONGODB_URI` = MongoDB Atlas connection string
   - `JWT_SECRET` = random secret
   - `NODE_ENV` = `production`
7. Deploy and copy your backend API URL:
   - `https://<render-service>.onrender.com/api`

### Frontend on Vercel
1. Vercel → **New Project** → import repo.
2. **Root Directory**: `frontend`
3. Add env var:
   - `VITE_API_URL` = `https://<render-service>.onrender.com/api`
4. Deploy.

---

## API Documentation Reference

All protected endpoints require authorization header: `Authorization: Bearer <JWT_TOKEN>`.

### Authentication
- `POST /api/auth/register` - Create an account.
- `POST /api/auth/login` - Sign in.
- `GET /api/auth/me` - Fetch profile metadata.
- `PUT /api/auth/profile` - Update name, currency, or categories.

### Expenses
- `GET /api/expenses` - Retrieve and search expenses.
- `POST /api/expenses` - Create a new expense (triggers budget pacing check).
- `PUT /api/expenses/:id` - Edit an expense item.
- `DELETE /api/expenses/:id` - Delete an item.

### Income
- `GET /api/income` - Retrieve and search income items.
- `POST /api/income` - Create an income deposit.
- `PUT /api/income/:id` - Edit an income item.
- `DELETE /api/income/:id` - Delete an income item.

### Budgets
- `GET /api/budgets` - Fetch categories spending pacing for month.
- `POST /api/budgets` - Set or adjust a category budget limit.
- `DELETE /api/budgets/:id` - Delete a limit setting.

### Recurring Schedules
- `GET /api/recurring` - Fetch recurring templates.
- `POST /api/recurring` - Setup recurring schedule (daily/weekly/monthly).
- `PUT /api/recurring/:id/toggle` - Deactivate/reactivate template.
- `DELETE /api/recurring/:id` - Delete recurring template.

### Notifications
- `GET /api/notifications` - Retrieve alerts list.
- `PUT /api/notifications/:id` - Mark an alert as read.
- `DELETE /api/notifications` - Clear notifications.

### Reports
- `GET /api/reports/dashboard` - Get dashboard visual chart data.
- `GET /api/reports/timeline` - Get period savings breakdowns and ledger statements.
