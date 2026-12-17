# ShareShelf

**Share More. Own Less.**

ShareShelf is a community resource-sharing platform. Neighbours list items they own, such as calculators, ladders, cameras, and books. Others borrow those items for a set period instead of buying them. Owners approve or decline requests, and everyone tracks what is out and when it is due back.

It is a full-stack MERN application with JWT authentication, image uploads, role-based access control, and a transactional borrowing workflow.

---

## Table of contents

1. [Problem statement](#problem-statement)
2. [Proposed solution](#proposed-solution)
3. [Key features](#key-features)
4. [Technology stack](#technology-stack)
5. [Application architecture](#application-architecture)
6. [Project structure](#project-structure)
7. [Database design](#database-design)
8. [REST API overview](#rest-api-overview)
9. [Installation](#installation)
10. [Environment variables](#environment-variables)
11. [Running the application](#running-the-application)
12. [Testing](#testing)
13. [Demo credentials](#demo-credentials)
14. [Deployment](#deployment)
15. [Screenshots](#screenshots)
16. [Known limitations](#known-limitations)
17. [Future enhancements](#future-enhancements)
18. [Code0 AI development experience](#code0-ai-development-experience)
19. [Licence](#licence)

---

## Problem statement

People buy things they only need for a short time: a drill for one weekend, a ladder for one repair, a projector for one evening. Meanwhile, neighbours who need those same things would rather borrow them than buy. Money is wasted, storage fills up, and the things that could be shared sit idle.

## Proposed solution

ShareShelf connects people in the same local community so they can lend and borrow. A member:

1. Lists an item with photos, condition, location, and a maximum lending period.
2. Lets others find it through search and filters.
3. Requests it for specific dates.
4. Gets an approval or rejection from the owner, with in-app notifications at each step.
5. Marks it returned, which makes the listing available again.

The server enforces the rules that matter: no borrowing your own item, no overlapping bookings, no duplicate requests, and no period longer than the owner allows.

---

## Key features

- **Accounts:** registration with optional profile photo, login, logout, and a protected session cookie.
- **Listings:** create, edit, and delete your own items. Up to five photos each, stored on Cloudinary.
- **Discovery:** server-side search by name, filters for category, condition, availability and city, newest-first sorting, and pagination. Filters live in the URL, so a view can be shared.
- **Borrowing workflow:** request, approve, reject, cancel, mark returned, with automatic `Active` and `Overdue` status tracking.
- **Conflict protection:** approvals run inside a MongoDB transaction, so two requests for overlapping dates cannot both be approved.
- **Dashboard:** statistics, your listings, incoming requests, outgoing requests, approved loans, and history.
- **Notifications:** in-app notifications for requests, approvals, rejections, cancellations, and returns, with an unread count.
- **Admin tools:** platform statistics, recent activity, member suspension and reactivation, listing moderation with an owner notification, and a view of all borrow requests.
- **Security:** bcrypt password hashing, HttpOnly cookies, CSRF header check, Helmet headers, CORS allow-list, auth rate limiting, input validation, and centralised error handling that never leaks stack traces.

---

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite, React Router, Tailwind CSS, Axios, Lucide icons, React Hot Toast |
| Backend | Node.js (ES Modules), Express, Mongoose, JWT, bcryptjs, Multer, express-validator |
| Security | Helmet, CORS, express-rate-limit, HttpOnly cookies, CSRF header guard |
| Database | MongoDB Atlas |
| Images | Cloudinary |
| Testing | Vitest, Supertest, mongodb-memory-server |
| Hosting | Vercel (frontend), Render (backend) |

---

## Application architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[React SPA<br/>Vite · Tailwind · Router]
        AX[Axios client<br/>credentials + CSRF header]
    end

    subgraph Render
        API[Express API]
        MW[Middleware<br/>helmet · cors · cookies<br/>rate limit · csrf · auth · validation]
        CTRL[Controllers]
        SVC[Services<br/>notifications · booking status · cloudinary]
    end

    subgraph Atlas[MongoDB Atlas]
        DB[(Users · Items<br/>BorrowRequests · Notifications)]
    end

    CDN[(Cloudinary<br/>image storage)]

    UI --> AX
    AX -- HTTPS + HttpOnly cookie --> API
    API --> MW --> CTRL --> SVC
    CTRL --> DB
    SVC --> DB
    SVC --> CDN
```

**Request flow.** A request passes through security middleware, then authentication (which loads the user from the database on every request), then validation, then the controller. Controllers hold the business rules and call services for side effects such as notifications and image storage.

**Borrow approval flow.**

```mermaid
sequenceDiagram
    participant O as Owner
    participant API as API
    participant DB as MongoDB (transaction)
    participant B as Borrower

    O->>API: PATCH /borrow/:id/approve
    API->>DB: BEGIN
    API->>DB: Item: $inc lockVersion (conflict point)
    API->>DB: Find overlapping Approved/Active/Overdue request
    alt overlap found
        API->>DB: ABORT
        API-->>O: 409 Conflict
    else free
        API->>DB: Request status = Approved
        API->>DB: COMMIT
        API->>DB: Notification for borrower
        API-->>O: 200 OK
    end
```

---

## Project structure

```
shareshelf/
├── backend/
│   ├── src/
│   │   ├── config/          # env loading, MongoDB connection, Cloudinary client
│   │   ├── controllers/     # auth, user, item, borrow, notification, admin
│   │   ├── middleware/      # auth, admin, CSRF, uploads, validation, errors
│   │   ├── models/          # User, Item, BorrowRequest, Notification
│   │   ├── routes/          # one router per resource
│   │   ├── services/        # booking status, listings, notifications, Cloudinary
│   │   ├── utils/           # ApiError, asyncHandler, response helper, transactions
│   │   ├── validators/      # express-validator rule sets
│   │   ├── app.js           # Express app: security, routes, error handling
│   │   ├── server.js        # starts the HTTP server
│   │   └── seed.js          # demo data
│   ├── tests/               # Vitest + Supertest integration tests
│   ├── API_DOCUMENTATION.md
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client and service functions
│   │   ├── components/      # reusable UI components
│   │   ├── context/         # AuthContext
│   │   ├── hooks/           # request actions with confirmation
│   │   ├── pages/           # 14 routes
│   │   └── utils/           # constants, date formatting
│   ├── vercel.json          # SPA rewrite for deep links
│   └── .env.example
├── DEPLOYMENT.md
├── CODE0_DEVELOPMENT_LOG.md
├── LICENSE
└── README.md
```

---

## Database design

| Collection | Key fields | Notes |
| --- | --- | --- |
| **User** | `name`, `email` (unique, lowercase), `password` (bcrypt, not selected by default), `phone`, `city`, `area`, `profileImage`, `role` (`user`/`admin`), `isActive` | Email has a unique index. |
| **Item** | `title`, `description`, `category`, `condition`, `images[≤5]`, `city`, `area`, `availability`, `maxBorrowDays`, `lendingInstructions`, `owner`, `lockVersion` | Compound index for filtered listing. Text index on title and description. `lockVersion` is the transaction conflict point. |
| **BorrowRequest** | `item`, `borrower`, `owner`, `startDate`, `returnDate`, `message`, `status`, `respondedAt`, `returnedAt` | Partial unique index: one `Pending` request per borrower per item. Indexes on status and date range for overlap checks. |
| **Notification** | `recipient`, `title`, `message`, `relatedRequest`, `isRead` | Index on recipient and read state. |

**Relationships.** `Item.owner → User`. `BorrowRequest.item → Item`, `BorrowRequest.borrower → User`, `BorrowRequest.owner → User`. `Notification.recipient → User`, `Notification.relatedRequest → BorrowRequest`. Related documents are linked by reference and populated only where a view needs them, so user details are not duplicated.

**Status lifecycle.** `Pending → Approved → Active → Overdue → Returned`, with `Pending → Rejected`, and `Pending` or `Approved → Cancelled`. `Approved` becomes `Active` when the start date arrives, and `Active` becomes `Overdue` after the return date. These transitions are applied when data is read, so no background job is needed.

---

## REST API overview

Full details, request bodies, and response examples are in [`backend/API_DOCUMENTATION.md`](backend/API_DOCUMENTATION.md).

| Group | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` |
| Users | `GET /api/users/profile` · `PUT /api/users/profile` · `PUT /api/users/profile-image` · `GET /api/users/dashboard` |
| Items | `GET /api/items` · `GET /api/items/my-listings` · `GET /api/items/:id` · `POST /api/items` · `PUT /api/items/:id` · `DELETE /api/items/:id` |
| Borrowing | `POST /api/borrow` · `GET /api/borrow/sent` · `GET /api/borrow/received` · `GET /api/borrow/:id` · `PATCH /api/borrow/:id/approve` · `…/reject` · `…/cancel` · `…/return` |
| Notifications | `GET /api/notifications` · `PATCH /api/notifications/:id/read` · `PATCH /api/notifications/read-all` |
| Admin | `GET /api/admin/stats` · `GET /api/admin/users` · `PATCH /api/admin/users/:id/status` · `GET /api/admin/items` · `DELETE /api/admin/items/:id` · `GET /api/admin/borrow-requests` |

All responses use the envelope `{ success, message, data }` on success and `{ success: false, message }` on error.

---

## Installation

**Prerequisites:** Node.js 18.17 or newer, npm, a MongoDB Atlas cluster, and a Cloudinary account. See [`DEPLOYMENT.md`](DEPLOYMENT.md) steps 1–3 for setting those up.

```bash
git clone https://github.com/<your-username>/shareshelf.git
cd shareshelf

cd backend && npm install
cd ../frontend && npm install
```

---

## Environment variables

Copy each example file and fill in your values. Real `.env` files are git-ignored.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | no | Defaults to `5000`. Render sets this automatically. |
| `NODE_ENV` | yes | `development` locally, `production` when deployed. Controls cookie security. |
| `MONGODB_URI` | yes | MongoDB Atlas connection string. |
| `JWT_SECRET` | yes | Long random string used to sign session tokens. |
| `JWT_EXPIRES_IN` | no | Token lifetime, for example `7d`. |
| `CLIENT_URL` | yes | Comma-separated frontend origins allowed by CORS, for example `http://localhost:5173`. |
| `CLOUDINARY_CLOUD_NAME` | yes | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | yes | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | yes | Cloudinary API secret. |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | production only | Full API base URL including `/api`, for example `https://shareshelf-api.onrender.com/api`. Leave empty for local development, which uses the Vite proxy. |

Vite embeds `VITE_API_URL` at build time, so changing it requires a rebuild or redeploy.

---

## Running the application

Run the API and the frontend in separate terminals.

```bash
# Terminal 1 – API on http://localhost:5000
cd backend
npm run dev            # nodemon; use `npm start` for plain Node

# Terminal 2 – app on http://localhost:5173
cd frontend
npm run dev
```

The Vite dev server proxies `/api` to the backend, so the session cookie stays same-origin during development.

Optional demo data:

```bash
cd backend
npm run seed           # creates users, 13 listings, and 4 borrow requests
```

The seed script does nothing if an admin account already exists.

To build the frontend for production: `cd frontend && npm run build`. The output is in `frontend/dist`.

---

## Testing

The backend has an integration suite covering authentication, listings, the borrowing workflow (including overlap protection and returns), and admin access control.

```bash
cd backend
npm test
```

The suite starts an in-memory MongoDB replica set. On the first run, `mongodb-memory-server` downloads a MongoDB binary, so it needs internet access. Transactions need a replica set, which is why the suite uses one.

**Manual testing.** See the last section of [`backend/API_DOCUMENTATION.md`](backend/API_DOCUMENTATION.md) for Thunder Client or Postman steps, including the negative checks for authorization and conflicts.

---

## Demo credentials

These accounts come from `npm run seed`. They are fictional, for demonstration only, and must not be used in production.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@shareshelf.demo` | `Admin@12345` |
| Member | `asha@shareshelf.demo` | `Demo@12345` |
| Member | `ravi@shareshelf.demo` | `Demo@12345` |
| Member | `meera@shareshelf.demo` | `Demo@12345` |
| Member | `arjun@shareshelf.demo` | `Demo@12345` |

---

## Deployment

Deployment uses MongoDB Atlas (database), Cloudinary (images), Render (API), and Vercel (frontend). The step-by-step guide, including production cookie and CORS settings and a troubleshooting table, is in **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## Screenshots

### 1. Home Page
![ShareShelf Home Page](https://raw.githubusercontent.com/pavithrasaike/ShareShelf/main/screenshot/Screenshot%20%281710%29.png)

### 2. Explore Items
![Explore Items](https://raw.githubusercontent.com/pavithrasaike/ShareShelf/main/screenshot/Screenshot%20%281703%29.png)

### 3. Lend System
![Borrow Request](https://raw.githubusercontent.com/pavithrasaike/ShareShelf/main/screenshot/Screenshot%20%281704%29.png)

### 4. User Dashboard
![User Dashboard](https://raw.githubusercontent.com/pavithrasaike/ShareShelf/main/screenshot/Screenshot%20%281705%29.png)

### 5. Incoming Requests
![Incoming Requests](https://raw.githubusercontent.com/pavithrasaike/ShareShelf/main/screenshot/Screenshot%20%281706%29.png)

### 6. Admin Dashboard
![Admin Dashboard](https://raw.githubusercontent.com/pavithrasaike/ShareShelf/main/screenshot/Screenshot%20%281713%29.png)
---

## Known limitations

- **Notifications are polled**, not pushed. The bell refreshes once a minute. There are no WebSockets or email notifications.
- **No pickup or handover workflow.** The app tracks dates and status, not the physical exchange. Owners and borrowers arrange collection themselves.
- **Phone numbers are stored but not shown** to the other party in any view yet.
- **Status changes happen on read.** `Active` and `Overdue` are updated when a list or dashboard is loaded, not by a scheduled job. A status can lag until someone next loads a page.
- **Transactions need a replica set.** On a standalone local MongoDB, the approval check still runs, but two simultaneous approvals are not fully serialised. Atlas and the test server both use replica sets.
- **Rate limiting is per process.** The authentication limiter keeps its counters in memory, so it is per running instance. This is adequate for a single free Render instance.
- **Cross-site cookies.** The frontend and API are on different domains. Browsers that block third-party cookies may prevent login. See the note in `DEPLOYMENT.md`.
- **Limited automated coverage.** The backend has an integration suite. The frontend has no automated tests yet.
- **Seed listings have no photos,** so demonstration cards show a placeholder.
- **Deleted accounts are not implemented.** Members can be suspended but not deleted, and admin cannot edit listings, only remove them.

---

## Future enhancements

- Real-time notifications over WebSockets, and email or SMS reminders for upcoming returns.
- A handover workflow with pickup confirmation and a return checklist.
- Ratings and reviews after each completed loan.
- Map-based discovery using the member's area.
- A background job for status transitions, instead of updating them on read.
- Reserve-ahead calendars that show each item's booked periods.
- Frontend component and end-to-end tests with Playwright.
- Moving image uploads to signed direct-to-Cloudinary uploads.

---

## Code0 AI development experience

This project was developed as part of a software developer internship assessment. The developer's own record of Code0-assisted work is in [`CODE0_DEVELOPMENT_LOG.md`](CODE0_DEVELOPMENT_LOG.md). That log is a template and should be completed with real, verified activities only.

Use the log to describe each task, the prompt used, what Code0 suggested, what was changed and why, how it was verified, and the outcome.

---

## Licence

Released under the [MIT Licence](LICENSE).
