# Sweety – Blood Glucose Tracker

A full-stack blood glucose tracking application that allows users to record, manage, and monitor their glucose readings. It provides daily, month-to-date, and monthly reports to help users understand their glucose trends.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **Authentication:** JWT and bcrypt
- **Icons:** Font Awesome
- **Template:** TailAdmin Free React Tailwind Admin Dashboard

## Project Structure

```text
sweety/
├── frontend/
├── backend/
└── README.md
```

## Frontend

The frontend is built using React, TypeScript, and Tailwind CSS. It provides the user interface for authentication, adding readings, viewing reading history, and generating reports.

### Frontend Directory Structure

```text
frontend/
├── public/
│   ├── favicon.png
│   └── images/
│
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   └── ProtectedRoute.tsx
│   │   ├── layout/
│   │   │   └── app-layout/
│   │   │       ├── header/
│   │   │       └── sidebar/
│   │   ├── shared/
│   │   │   └── header/
│   │   └── ui/
│   │
│   ├── contexts/
│   ├── hooks/
│   ├── i18n/
│   ├── icons/
│   ├── messages/
│   │
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── login/
│   │   │   └── signup/
│   │   ├── main/
│   │   │   ├── dashboard/
│   │   │   │   └── ecommerce/
│   │   │   ├── readings/
│   │   │   │   ├── add-reading/
│   │   │   │   └── reading-history/
│   │   │   ├── reports/
│   │   │   ├── profile/
│   │   │   ├── calendar/
│   │   │   ├── forms/
│   │   │   ├── pages/
│   │   │   └── tables/
│   │   └── others/
│   │
│   ├── utils/
│   │   ├── auth.ts
│   │   ├── cn.ts
│   │   ├── get-initials.ts
│   │   └── index.ts
│   │
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── package.json
└── vite.config.ts
```

### Frontend Components and Files

| Component / File | Description |
|---|---|
| `App.tsx` | Configures application routes and page navigation. |
| `main.tsx` | Entry point of the React application. |
| `components/auth/ProtectedRoute.tsx` | Restricts access to authenticated users. |
| `components/layout/app-layout/` | Contains the main application layout, header, and sidebar. |
| `pages/auth/login/` | Handles user login. |
| `pages/auth/signup/` | Handles user registration. |
| `pages/main/dashboard/ecommerce/` | Displays the dashboard and glucose overview. |
| `pages/main/readings/add-reading/` | Allows users to add glucose readings. |
| `pages/main/readings/reading-history/` | Displays, edits, and deletes saved readings. |
| `pages/main/reports/` | Displays daily, month-to-date, and monthly reports. |
| `pages/main/profile/` | Contains profile-related pages. |
| `utils/auth.ts` | Handles authentication data, token storage, and API requests. |
| `contexts/` | Contains application context providers. |
| `hooks/` | Contains reusable React hooks. |
| `icons/` | Contains reusable icon components. |
| `components/ui/` | Contains reusable UI components. |

### Frontend Dependencies

| Dependency | Description |
|---|---|
| `react` | JavaScript library for building user interfaces. |
| `typescript` | Adds static typing to JavaScript. |
| `vite` | Development server and build tool. |
| `tailwindcss` | Utility-first CSS framework. |
| `react-router-dom` | Handles application routing. |
| `react-day-picker` | Provides date selection functionality. |
| `@fortawesome/fontawesome-svg-core` | Core Font Awesome library for managing icons. |
| `@fortawesome/free-solid-svg-icons` | Provides solid icons such as eye, edit, delete, and close. |
| `@fortawesome/react-fontawesome` | Allows Font Awesome icons to be used as React components. |

**Install Font Awesome:**

```bash
npm install @fortawesome/fontawesome-svg-core @fortawesome/free-solid-svg-icons @fortawesome/react-fontawesome
```

### Frontend Template

The frontend uses the **TailAdmin Free React Tailwind Admin Dashboard** template.

GitHub: https://github.com/TailAdmin/free-react-tailwind-admin-dashboard

## Backend

The backend is developed using Node.js and Express.js. It handles authentication, glucose reading management, validation, and report generation. PostgreSQL is used to store application data.

### Backend Directory Structure

```text
backend/
├── config/
│   └── db.js
│
├── controllers/
│   ├── authController.js
│   ├── readingController.js
│   └── reportController.js
│
├── middleware/
│   └── authMiddleware.js
│
├── routes/
│   ├── authRoutes.js
│   ├── readingRoutes.js
│   └── reportRoutes.js
│
├── .env
├── package.json
└── server.js
```

### Backend Components and Files

| Component / File | Description |
|---|---|
| `server.js` | Initializes the Express server and registers API routes. |
| `config/db.js` | Establishes the PostgreSQL database connection. |
| `controllers/authController.js` | Handles user registration and login. |
| `controllers/readingController.js` | Handles creating, retrieving, updating, and deleting glucose readings. |
| `controllers/reportController.js` | Generates daily, month-to-date, and monthly reports. |
| `middleware/authMiddleware.js` | Verifies JWT tokens and protects API routes. |
| `routes/authRoutes.js` | Defines authentication endpoints. |
| `routes/readingRoutes.js` | Defines glucose reading endpoints. |
| `routes/reportRoutes.js` | Defines report endpoints. |
| `.env` | Stores environment variables and database credentials. |

### Backend Dependencies

| Dependency | Description |
|---|---|
| `express` | Web framework for creating REST APIs. |
| `pg` | PostgreSQL client for Node.js. |
| `dotenv` | Loads environment variables from the `.env` file. |
| `cors` | Enables cross-origin requests between frontend and backend. |
| `bcryptjs` | Hashes passwords securely. |
| `jsonwebtoken` | Creates and verifies authentication tokens. |
| `nodemon` | Automatically restarts the server during development. |

## Database

**PostgreSQL** is used as the relational database.

Main tables:

- `users` – Stores user account details.
- `readings` – Stores glucose readings associated with each user.

Each reading belongs to a user, and duplicate readings for the same date and time slot are prevented.

## Features

- User registration and login.
- Password hashing and JWT-based authentication.
- Add, view, update, and delete glucose readings.
- Glucose value validation (40–600 mg/dL).
- Prevention of duplicate readings for the same date and time slot.
- User-specific reading history.
- Daily, month-to-date, and monthly reports.
- Highest, lowest, average, and total reading statistics.
- Date selection for viewing historical reports.

## Installation and Setup

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/12namitha-2003/sweety-blood-glucose-tracker.git
cd sweety-blood-glucose-tracker
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` folder:

```env
PORT=5000
DB_USER=postgres
DB_HOST=127.0.0.1
DB_NAME=sweety_db
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=your_jwt_secret
```

Start the backend development server:

```bash
npm run dev
```

The backend server runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
```

Start the frontend development server:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

## Environment Variables

Do not commit the actual `.env` file or expose database passwords and JWT secrets. Use `.env.example` to document the required environment variable names without including real credentials.

## Repository

GitHub: https://github.com/12namitha-2003/sweety-blood-glucose-tracker
VITE_API_URL=https://sweetybackend-mioaoujib-namitha10.vercel.app