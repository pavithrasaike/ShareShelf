# ShareShelf REST API

Base URL (local): `http://localhost:5000/api`
Base URL (production): `https://<your-render-service>.onrender.com/api`

## Conventions

### Response envelope

Every response is JSON in one of two shapes.

Success:

```json
{ "success": true, "message": "Listing created", "data": { } }
```

Error:

```json
{ "success": false, "message": "Item name must be 3–120 characters" }
```

Validation errors return the first failing message in `message`. Stack traces are never returned. Unexpected server errors return a generic message.

### Authentication

- Login sets an **HttpOnly cookie** named `shareshelf_token` (a signed JWT). Browsers send it automatically when requests use `credentials: 'include'` (Axios: `withCredentials: true`).
- The cookie lasts 7 days by default. `JWT_EXPIRES_IN` controls the token lifetime.
- Each request reloads the user from the database. Suspending an account takes effect on the next request.

### CSRF protection

Every **state-changing** request (`POST`, `PUT`, `PATCH`, `DELETE`) must include the header:

```
X-Requested-With: ShareShelf
```

Requests without it receive `403 Invalid request origin`. Browsers cannot add custom headers to cross-site form posts, so this blocks cross-site request forgery.

### Roles

| Role | Description |
| --- | --- |
| Public | No cookie needed |
| User | Any logged-in, active member |
| Owner | The user who created a listing or is the owner of a request |
| Borrower | The user who created a borrow request |
| Admin | `role: "admin"` in the database. Never settable through the API |

### Pagination

List endpoints that paginate accept `page` (default `1`) and `limit`. The response includes:

```json
"pagination": { "page": 1, "limit": 12, "total": 27, "pages": 3 }
```

### Common status codes

| Code | Meaning |
| --- | --- |
| 200 | Success |
| 201 | Resource created |
| 400 | Validation failed or the request breaks a business rule |
| 401 | Not logged in, or the session has expired |
| 403 | Logged in, but not allowed (wrong owner, not an admin, suspended account, or missing CSRF header) |
| 404 | Resource not found |
| 409 | Conflict (duplicate email, overlapping booking, duplicate pending request, active loan blocks deletion) |
| 429 | Too many authentication attempts (20 per 15 minutes per IP) |
| 502 | Image upload to Cloudinary failed |
| 500 | Unexpected server error |

### Data shapes

**User** (never includes `password`):

```json
{
  "_id": "665f1c2e9b1d4a0012ab34cd",
  "name": "Asha Menon",
  "email": "asha@shareshelf.demo",
  "phone": "",
  "city": "Coimbatore",
  "area": "Saibaba Colony",
  "profileImage": { "url": "", "publicId": "" },
  "role": "user",
  "isActive": true,
  "createdAt": "2026-12-01T09:12:44.120Z",
  "updatedAt": "2026-12-01T09:12:44.120Z"
}
```

**Item** (`owner` is populated with `name`, `city`, `area`, `profileImage.url`):

```json
{
  "_id": "665f1d0a9b1d4a0012ab3510",
  "title": "Casio fx-991EX Scientific Calculator",
  "description": "Classic engineering calculator, works perfectly.",
  "category": "Electronics",
  "condition": "Like New",
  "images": [{ "url": "https://res.cloudinary.com/…/calc.jpg", "publicId": "shareshelf/items/calc_abc" }],
  "city": "Coimbatore",
  "area": "Saibaba Colony",
  "availability": "Available",
  "maxBorrowDays": 30,
  "lendingInstructions": "Pick up after 6 pm.",
  "owner": { "_id": "665f1c2e…", "name": "Asha Menon", "city": "Coimbatore", "area": "Saibaba Colony", "profileImage": { "url": "" } },
  "createdAt": "2026-12-02T10:00:00.000Z",
  "updatedAt": "2026-12-02T10:00:00.000Z"
}
```

**Borrow request** (`item`, `borrower`, `owner` are populated):

```json
{
  "_id": "665f2a11…",
  "item": { "_id": "665f1d0a…", "title": "Cordless Power Drill", "images": [], "city": "Coimbatore", "area": "RS Puram", "availability": "Available" },
  "borrower": { "_id": "665f1c2e…", "name": "Arjun Nair", "city": "Erode", "area": "", "profileImage": { "url": "" } },
  "owner": { "_id": "665f1c3f…", "name": "Ravi Kumar", "city": "Coimbatore", "area": "RS Puram", "profileImage": { "url": "" } },
  "startDate": "2027-01-02T00:00:00.000Z",
  "returnDate": "2027-01-04T00:00:00.000Z",
  "message": "Mounting shelves this weekend.",
  "status": "Pending",
  "respondedAt": null,
  "returnedAt": null,
  "createdAt": "2026-12-17T06:10:00.000Z",
  "updatedAt": "2026-12-17T06:10:00.000Z"
}
```

**Notification:**

```json
{
  "_id": "665f3b…",
  "recipient": "665f1c2e…",
  "title": "New borrow request",
  "message": "Arjun Nair asked to borrow “Cordless Power Drill”.",
  "relatedRequest": "665f2a11…",
  "isRead": false,
  "createdAt": "2026-12-17T06:10:00.000Z"
}
```

### Enumerations

| Field | Values |
| --- | --- |
| `category` | Books & Education, Electronics, Tools & Equipment, Sports & Fitness, Home & Kitchen, Gardening, Musical Instruments, Other |
| `condition` | Brand New, Like New, Good, Fair |
| `availability` | Available, Currently Borrowed, Unavailable |
| Borrow `status` | Pending, Approved, Rejected, Cancelled, Active, Returned, Overdue |

Members can set availability only to `Available` or `Unavailable`. `Currently Borrowed` is maintained by the system.

---

## Health

### `GET /api/health`

- **Auth:** none

```json
{ "success": true, "message": "ShareShelf API is healthy", "data": { "uptime": 3642, "database": "connected" } }
```

---

## Auth

### `POST /api/auth/register`

- **Auth:** none · **Rate limited:** 20 requests per 15 minutes per IP
- **Body:** `multipart/form-data` or JSON.

| Field | Required | Rules |
| --- | --- | --- |
| `name` | yes | 2–80 characters |
| `email` | yes | Valid email, stored lowercase, unique |
| `password` | yes | 8–128 characters |
| `confirmPassword` | yes | Must equal `password` |
| `city` | yes | Up to 100 characters |
| `area` | no | Up to 100 characters |
| `phone` | no | Digits, spaces, `+ ( )`, 6–20 characters |
| `profileImage` | no | Single file, JPG/PNG/WEBP, 5 MB max (multipart only) |

**201**

```json
{ "success": true, "message": "Registration successful", "data": { "user": { "_id": "…", "name": "Test Member", "role": "user" } } }
```

Sets `shareshelf_token` cookie.

**Errors:** 400 (validation), 409 (`An account with this email already exists`), 429 (rate limit), 502 (image upload failed).

### `POST /api/auth/login`

- **Auth:** none · **Rate limited**
- **Body:** `{ "email": "asha@shareshelf.demo", "password": "Demo@12345" }`
- **200:** `{ "success": true, "message": "Login successful", "data": { "user": { … } } }` and sets the cookie.
- **Errors:** 400 (missing fields), 401 `Invalid email or password` (same message for unknown email and wrong password), 403 (suspended account).

### `POST /api/auth/logout`

- **Auth:** none (clears the cookie if present)
- **200:** `{ "success": true, "message": "Logged out successfully" }`

### `GET /api/auth/me`

- **Auth:** logged in
- **200:** `{ "data": { "user": { … } } }`
- **Errors:** 401 if no valid session, 403 if suspended.

---

## Users

All user endpoints require login.

### `GET /api/users/profile`

- **200:** `{ "data": { "user": { … } } }`

### `PUT /api/users/profile`

- **Body (JSON, all optional):** `name`, `phone`, `city`, `area`. Email, password, and role cannot be changed here.
- **200:** `{ "message": "Profile updated", "data": { "user": { … } } }`
- **Errors:** 400 (validation).

### `PUT /api/users/profile-image`

- **Body:** `multipart/form-data`, field `profileImage` (one file, JPG/PNG/WEBP, 5 MB max).
- The previous image is deleted from Cloudinary after the new one is saved.
- **200:** `{ "message": "Profile photo updated", "data": { "user": { … } } }`
- **Errors:** 400 (no file, wrong type, too large), 502 (upload failed).

### `GET /api/users/dashboard` *(additional endpoint)*

- **200:**

```json
{ "data": { "stats": { "myListedItems": 4, "currentlyBorrowed": 1, "incomingRequests": 2, "outgoingRequests": 1 } } }
```

---

## Items (listings)

### `GET /api/items`

- **Auth:** none
- **Query parameters:**

| Parameter | Description |
| --- | --- |
| `q` | Case-insensitive partial match on the title (max 100 characters) |
| `category` | Must be one of the category values |
| `condition` | Must be one of the condition values |
| `availability` | Must be one of the availability values |
| `city` | Case-insensitive partial match |
| `page` | Default 1 |
| `limit` | Default 12, maximum 48 |

Results are sorted newest first. All filtering runs as MongoDB queries.

- **200:** `{ "data": { "items": [ { … } ], "pagination": { "page": 1, "limit": 12, "total": 13, "pages": 2 } } }`
- **Errors:** 400 `Invalid category filter` (and the same for `condition` or `availability`).

### `GET /api/items/my-listings`

- **Auth:** logged in
- **200:** `{ "data": { "items": [ { … } ] } }` (the caller's own listings, newest first)

### `GET /api/items/:id`

- **Auth:** none
- **200:** `{ "data": { "item": { … } } }`
- **Errors:** 404 `Listing not found`, 400 for an invalid id.

### `POST /api/items`

- **Auth:** logged in
- **Body:** `multipart/form-data`

| Field | Required | Rules |
| --- | --- | --- |
| `title` | yes | 3–120 characters |
| `description` | yes | 10–2000 characters |
| `category` | yes | Enum (see above) |
| `condition` | yes | Enum (see above) |
| `city` | yes | Up to 100 characters |
| `area` | no | Up to 100 characters |
| `maxBorrowDays` | yes | Integer 1–90 |
| `lendingInstructions` | no | Up to 1000 characters |
| `images` | yes | 1–5 files, JPG/PNG/WEBP, 5 MB each |

The owner is always the logged-in user. Any `owner` value in the body is ignored.

- **201:** `{ "message": "Listing created", "data": { "item": { … } } }`
- **Errors:** 400 (validation, no photo, wrong type, too large, more than 5 photos), 502 (upload failed).

### `PUT /api/items/:id`

- **Auth:** logged in, must be the owner (admins cannot edit other members' listings; they can only remove them)
- **Body:** `multipart/form-data`. Every field from the create endpoint is optional, plus:

| Field | Description |
| --- | --- |
| `availability` | `Available` or `Unavailable`. Rejected with 409 while the item is `Currently Borrowed` |
| `removeImages` | JSON array of Cloudinary `publicId` strings to remove, for example `["shareshelf/items/calc_abc"]` |
| `images` | New files to add. The total after the change must be 1–5 |

- **200:** `{ "message": "Listing updated", "data": { "item": { … } } }`
- **Errors:** 400 (validation, too many or zero photos, malformed `removeImages`), 403 (not the owner), 404, 409 (availability locked while on loan).

### `DELETE /api/items/:id`

- **Auth:** logged in, must be the owner
- Pending requests are set to `Cancelled` and their borrowers notified. Photos are deleted from Cloudinary.
- **200:** `{ "message": "Listing deleted" }`
- **Errors:** 403 (not the owner), 404, 409 `This listing has approved or active borrowing requests and cannot be deleted`.

---

## Borrow requests

All borrow endpoints require login.

### `POST /api/borrow`

- **Body (JSON):**

```json
{
  "itemId": "665f1d0a9b1d4a0012ab3510",
  "startDate": "2027-01-02T00:00:00.000Z",
  "returnDate": "2027-01-04T00:00:00.000Z",
  "message": "Mounting shelves this weekend."
}
```

- **Business rules checked, in order:**
  1. The item exists (404).
  2. The borrower is not the owner (400 `You cannot borrow your own item`).
  3. The item is not `Unavailable` (400).
  4. `startDate` is not before yesterday (400). A one-day grace window covers time zones.
  5. `returnDate` is after `startDate` (400).
  6. The period is no longer than the item's `maxBorrowDays` (400).
  7. The borrower has no other pending request for this item (409). A database index enforces this too.
  8. The period does not overlap an approved, active, or overdue booking (409).
- **201:** `{ "message": "Borrow request sent", "data": { "request": { … } } }`. The owner is notified.

### `GET /api/borrow/sent`

- **200:** `{ "data": { "requests": [ { … } ] } }`, the caller's requests as borrower, newest first.

### `GET /api/borrow/received`

- **200:** `{ "data": { "requests": [ { … } ] } }`, requests for the caller's items, newest first.

### `GET /api/borrow/:id`

- **Auth:** borrower, owner, or admin
- **200:** `{ "data": { "request": { … } } }`
- **Errors:** 403 (not a party to the request), 404.

### `PATCH /api/borrow/:id/approve`

- **Auth:** owner
- Only `Pending` requests can be approved. The overlap check and status change run in a MongoDB transaction. Concurrent approvals for the same item conflict, and the second one is rejected with 409.
- Requests that have reached their start date become `Active` on the next read.
- **200:** `{ "message": "Request approved", "data": { "request": { … } } }`. The borrower is notified.
- **Errors:** 400 (not pending), 403 (not the owner), 409 (overlap, or no longer pending).

### `PATCH /api/borrow/:id/reject`

- **Auth:** owner
- Only `Pending` requests can be rejected.
- **200:** `{ "message": "Request rejected", "data": { "request": { … } } }`. The borrower is notified.
- **Errors:** 400 (not pending), 403.

### `PATCH /api/borrow/:id/cancel`

- **Auth:** borrower
- Allowed while the status is `Pending` or `Approved`.
- **200:** `{ "message": "Request cancelled", "data": { "request": { … } } }`. The owner is notified.
- **Errors:** 400 (already active, returned, or closed), 403 (not the borrower).

### `PATCH /api/borrow/:id/return`

- **Auth:** owner
- Allowed while the status is `Active` or `Overdue`. The item becomes `Available` again unless another loan is active.
- **200:** `{ "message": "Item marked as returned", "data": { "request": { … } } }`. The borrower is notified.
- **Errors:** 400 (not on loan), 403 (not the owner).

---

## Notifications

All notification endpoints require login. Users can only read and change their own notifications.

### `GET /api/notifications`

- **200:** `{ "data": { "notifications": [ { … } ], "unreadCount": 3 } }`, the 50 most recent, newest first.

### `PATCH /api/notifications/:id/read`

- **200:** `{ "message": "Notification marked as read", "data": { "notification": { … } } }`
- **Errors:** 404 (not found, or not owned by the caller).

### `PATCH /api/notifications/read-all`

- **200:** `{ "message": "All notifications marked as read", "data": { "updated": 3 } }`

---

## Admin

Every admin endpoint requires login **and** `role: "admin"`, checked on the server. Non-admins receive 403.

### `GET /api/admin/stats`

- **200:**

```json
{
  "data": {
    "totals": { "users": 5, "listings": 13, "borrowRequests": 4 },
    "active": 1,
    "overdue": 0,
    "recentActivity": [
      { "type": "borrow_request", "at": "2026-12-17T06:10:00.000Z", "text": "Arjun Nair requested “Cordless Power Drill”", "status": "Pending" },
      { "type": "signup", "at": "2026-12-16T09:00:00.000Z", "text": "Meera Iyer joined ShareShelf", "status": null }
    ]
  }
}
```

### `GET /api/admin/users`

- **Query:** `q` (name or email, partial match), `page`, `limit` (default 20, max 100)
- **200:** `{ "data": { "users": [ { … } ], "pagination": { … } } }`

### `PATCH /api/admin/users/:id/status`

- **Body:** `{ "isActive": false }`
- Suspends (`false`) or reactivates (`true`) a member. Suspended members are signed out on their next request.
- **200:** `{ "message": "User suspended", "data": { "user": { … } } }`
- **Errors:** 400 (`isActive` not boolean, changing your own status, or the target is an admin), 404.

### `GET /api/admin/items`

- **Query:** `q` (title or city, partial match), `page`, `limit`
- **200:** `{ "data": { "items": [ { … } ], "pagination": { … } } }` (owner includes `name` and `email`)

### `DELETE /api/admin/items/:id`

- **Body (JSON, optional):** `{ "reason": "Inappropriate photos" }`. Defaults to a generic reason.
- Removes the listing and its photos, cancels pending requests, and notifies the owner with the reason.
- **200:** `{ "message": "Listing removed by moderator" }`
- **Errors:** 404, 409 (approved or active loans exist).

### `GET /api/admin/borrow-requests`

- **Query:** `status` (one of the borrow statuses), `page`, `limit`
- **200:** `{ "data": { "requests": [ { … } ], "pagination": { … } } }`
- **Errors:** 400 (invalid status).

---

## Manual testing with Thunder Client or Postman

1. **Create a session.** `POST {{base}}/auth/login` with the demo admin credentials. Postman and Thunder Client store the returned cookie automatically for later requests to the same host.
2. **Send the CSRF header** on every `POST`, `PUT`, `PATCH`, and `DELETE`: `X-Requested-With: ShareShelf`.
3. **Multipart requests.** For listing create and update, choose the *Body → multipart form* option. Add each field as text, and add photos as *File* fields named `images`.
4. **Negative checks to try:**
   - Call `PUT /items/:id` with a different user's cookie → expect 403.
   - Call `PATCH /borrow/:id/approve` with the borrower's cookie → expect 403.
   - Call `GET /admin/stats` with a normal user's cookie → expect 403.
   - Send a `POST` without the header → expect 403.
   - Request an item you own → expect 400.
   - Approve two overlapping requests for the same item → the second should return 409.
