# Library Management System (OpenShelf)

A full-stack library application. Patrons can browse the catalogue, keep a reading list, register and log in, book study spaces and request books. Librarians can manage borrow requests (including overdue fines) and view all space bookings.

- **Backend (`api/`)**: NestJS + Prisma + PostgreSQL, JWT authentication with patron / librarian roles.
- **Frontend (`client/`)**: React + Vite + React Router + Bootstrap.

## Technology stack

| Part | Technology |
|---|---|
| Backend | Node.js, NestJS 11, TypeScript, class-validator |
| Database | PostgreSQL (Neon, Supabase or local), Prisma ORM 6 |
| Auth | JWT (`@nestjs/jwt`, passport-jwt), bcrypt password hashing |
| Tests | Jest (NestJS default setup) |
| Frontend | React 19, Vite, React Router 6, Axios, Bootstrap 5 |

## Project structure

```text
library-management-system/
├── README.md
├── docs/
│   └── postman_collection.json        # all API requests, ready to import into Postman
├── api/
│   ├── .env.example                   # copy to .env (never commit .env)
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts                    # genres, books, study spaces, optional librarian
│   │   └── migrations/                # init + week5 migrations
│   └── src/
│       ├── main.ts                    # ValidationPipe + CORS
│       ├── app.module.ts              # registers every module
│       ├── prisma/                    # global PrismaService
│       ├── auth/                      # login, register, JWT strategy, JwtAuthGuard, RolesGuard, @Roles
│       ├── users/                     # GET /users/profile
│       ├── genres/                    # genre CRUD
│       ├── books/                     # book CRUD, search, genre filter, pagination
│       ├── borrow-requests/           # Week 5: borrow requests, fine calculator
│       │   ├── borrow-requests.controller.ts
│       │   ├── borrow-requests.service.ts
│       │   ├── borrow-requests.module.ts
│       │   ├── fine-calculator.ts
│       │   ├── fine-calculator.spec.ts
│       │   ├── borrow-requests.service.spec.ts
│       │   └── dto/ (create-borrow-request.dto.ts, update-borrow-request.dto.ts)
│       └── bookings/                  # Week 5: spaces and bookings with conflict checking
│           ├── bookings.controller.ts
│           ├── bookings.service.ts
│           ├── bookings.service.spec.ts
│           ├── bookings.module.ts
│           └── dto/create-booking.dto.ts
└── client/
    ├── .env.example
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx                    # routes + providers
        ├── api/                       # axios instance, books, genres, auth, token storage
        ├── context/
        │   ├── ReadingListContext.jsx # useReducer + localStorage
        │   └── AuthContext.jsx        # JWT login state
        ├── components/                # Navbar, BookCard, BookGrid, SearchBar, GenreFilter, ProtectedRoute
        └── pages/                     # HomePage, BookDetail, LoginPage, RegisterPage,
                                       # ReadingListPage, SpaceBookingPage
```

## Installation

You need Node.js 20 or newer and a PostgreSQL database.

```bash
# backend
cd api
npm install

# frontend (in a second terminal)
cd client
npm install
```

## Environment variables

### `api/.env` (copy from `api/.env.example`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string used to sign login tokens |
| `PORT` | API port (optional, default `3000`) |
| `CORS_ORIGIN` | Frontend address(es) allowed to call the API, e.g. `http://localhost:5173` |
| `SEED_LIBRARIAN_EMAIL`, `SEED_LIBRARIAN_PASSWORD` | Optional. Used by the seed script to create a librarian account |

Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### `client/.env` (optional, copy from `client/.env.example`)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API address, default `http://localhost:3000` |

`.env` files are ignored by Git. Only the `.env.example` files are committed, and they contain placeholders only.

## Database setup and Prisma migrations

From the `api` directory, with `DATABASE_URL` set in `api/.env`:

```bash
npx prisma validate          # check schema.prisma
npx prisma migrate dev       # applies every migration in prisma/migrations and generates the Prisma client
npx prisma db seed           # genres, 16 books, 4 study spaces, optional librarian
```

The repository contains two migrations:

1. `20251101000000_init`: User, Genre, Book, Review tables and the `Role` enum.
2. `20251204000000_week5_borrow_requests_and_bookings`: `BorrowStatus` and `BookingStatus` enums, and the BorrowRequest, Space and Booking tables with their foreign keys, indexes and two CHECK constraints.

**If your database already has tables from an earlier `init` migration** (created before the migration files were committed), Prisma will report a history mismatch. For a development database, reset it (this deletes all data) and run the seed again:

```bash
npx prisma migrate reset
```

Other useful commands: `npx prisma generate` (regenerate the client), `npx prisma studio` (browse the data).

## Running the project

```bash
# Terminal 1 - backend, http://localhost:3000
cd api
npm run start:dev

# Terminal 2 - frontend, http://localhost:5173
cd client
npm run dev
```

Production-style builds: `npm run build` in `api` (then `npm run start:prod`) and in `client`.

## Authentication

- `POST /auth/register` with `{ name, email, password }` (password 8–72 characters) creates a **patron** account. It returns `{ message, user }` and no token.
- `POST /auth/login` with `{ email, password }` returns `{ access_token, token_type, expires_in, user }`. The token is valid for 1 day.
- Send the token on protected routes: `Authorization: Bearer <access_token>`.
- Roles are `PATRON` and `LIBRARIAN`. Librarian routes use `JwtAuthGuard`, `RolesGuard` and `@Roles(Role.LIBRARIAN)`. A missing or invalid token gives **401**, a patron on a librarian route gives **403**.
- New accounts are always patrons. To get a librarian, set `SEED_LIBRARIAN_EMAIL` and `SEED_LIBRARIAN_PASSWORD` in `api/.env` before running `npx prisma db seed`.
- The React app stores the token in `localStorage` (key `openshelf_token`) and sends it automatically. Frontend route protection is for user experience only; the API guards are what enforce security.

## API endpoints

### Catalogue (Weeks 1–3)

| Method | Path | Access |
|---|---|---|
| GET | `/books?search=&genreId=&page=&limit=` | public |
| GET | `/books/:id` | public |
| POST / PATCH / DELETE | `/books`, `/books/:id` | librarian |
| GET | `/genres`, `/genres/:id` | public |
| POST / PATCH / DELETE | `/genres`, `/genres/:id` | librarian |
| GET | `/users/profile` | logged in |

### Borrow requests (Week 5)

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/borrow-requests` | patron | Body `{ "bookId": 1 }`. User id comes from the token. Copies the book title and author into the request. Status starts as `REQUESTED`. |
| GET | `/borrow-requests` | patron | Your own requests only |
| GET | `/borrow-requests/:id` | patron | One of your own requests (403 for someone else's) |
| PATCH | `/borrow-requests/:id/cancel` | patron | Cancel your own request (only while `REQUESTED` or `APPROVED`) |

### Bookings (Week 5)

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/spaces` | logged in | List study spaces |
| POST | `/bookings` | logged in | Body `{ "spaceId": 1, "date": "2026-12-20", "startTime": "10:00", "endTime": "11:00" }`. Returns **409** if the space is already booked at an overlapping time |
| GET | `/bookings` | logged in | Your own bookings |

### Librarian / admin endpoints (Week 5)

| Method | Path | Description |
|---|---|---|
| GET | `/admin/borrow-requests` | All borrow requests, with the user's name and email |
| PATCH | `/admin/borrow-requests/:id` | Body `{ "status": "APPROVED" }`. Updates the status |
| GET | `/admin/bookings` | All bookings with user, space, date, times and status |

### Borrow request rules

```text
REQUESTED -> APPROVED -> BORROWED -> RETURNED
REQUESTED / APPROVED -> CANCELLED
BORROWED -> OVERDUE -> RETURNED
```

- Any other change is rejected with **400** and a message listing the allowed next statuses.
- `BORROWED` sets `dueDate` to 14 days from now and takes one available copy of the book (**409** if none is left).
- `OVERDUE` is only accepted after the due date has passed.
- `RETURNED` sets `returnDate` to the server's current time, calculates `fineAmount` from the stored due date (10 per late day, every started day counts) and gives the copy back.
- Clients cannot send `fineAmount` or `userId`: unknown fields are rejected with **400**.
- A patron cannot have two open requests for the same book (**409**).

### Booking rules

- `date` is `YYYY-MM-DD`; `startTime` and `endTime` are 24-hour `HH:mm`. The end must be after the start and the date cannot be in the past (**400**).
- A new booking conflicts with an existing **confirmed** booking in the same space and date when `existing.startTime < new.endTime` **and** `existing.endTime > new.startTime`. Back-to-back bookings (10:00–11:00 then 11:00–12:00) are allowed.
- The conflict check and the insert run in one `SERIALIZABLE` database transaction. If two people submit the same slot at the same instant, the database lets only one succeed and the other receives 409. Remaining limitation: a serializable transaction can still fail under very heavy load for unrelated reasons; the API returns 409 and the user retries. A database-level exclusion constraint (PostgreSQL `btree_gist`) would make this airtight but needs a database extension, so it was left out.

## Database design

- **User** has a `Role` enum (`PATRON` or `LIBRARIAN`).
- **Genre** and **Book**: one genre has many books. The `genreId` field is the foreign key; the `genre` relation field lets Prisma load the genre with `include`.
- **Review** connects a user to a book (one review per user per book).
- **BorrowRequest** links a user and a book. `bookTitle` and `bookAuthor` are snapshots copied when the request is made, so the history stays correct if the book is edited later. The `BorrowStatus` enum is enforced by the database itself.
- **Space** (name, optional description, capacity) and **Booking** (user, space, `date`, `startTime`, `endTime`, `BookingStatus`, `createdAt`). `date` is a PostgreSQL `DATE`; times are `HH:mm` text, which sorts correctly as text.
- Foreign keys use `ON DELETE RESTRICT` for borrow requests and bookings, so users, books and spaces with history cannot be deleted by accident. The database also checks `fineAmount >= 0` and `endTime > startTime`.
- Unlike a document database, which often embeds related data, a relational database keeps related rows in separate tables joined by foreign keys. This keeps data consistent and lets the database refuse invalid references.

## Running the tests

```bash
cd api
npm test -- --runInBand
```

- `fine-calculator.spec.ts`: fine is 0 when returned on time, 30 for three days late, plus early, part-day and custom-rate cases.
- `borrow-requests.service.spec.ts`: snapshots, ownership checks, allowed and blocked status changes, server-side fine.
- `bookings.service.spec.ts`: overlap query, 409 on conflict, input validation.

The service tests use a fake Prisma client, so they run without a database.

## Features implemented

### Week 4 (frontend)

- Reading list with React Context + `useReducer` (`ADD_BOOK`, `REMOVE_BOOK`, `CLEAR_LIST`), no duplicates, saved in `localStorage` and restored on reload.
- Reading list page with remove, clear and an empty state; live count in the navbar.
- Add / remove button on every book card.
- Login and registration pages connected to `POST /auth/login` and `POST /auth/register`, with validation, loading states and API error messages.
- `AuthContext` with login / logout, token kept in sync with `localStorage`, expired tokens treated as logged out.
- `ProtectedRoute` redirects logged-out users to `/login` and returns them to the page they asked for.
- Space booking page (`/space-booking`, login required) with space, date, start and end time, validation and a confirmation. It uses a fixed list of spaces and **does not save the booking** (see below).
- Responsive navbar with catalogue, reading list, login / register or logout.

### Week 5 (backend)

- Prisma enums and the BorrowRequest, Space and Booking models, with migrations.
- Borrow requests module with status tracking, snapshots and librarian management.
- Pure `calculateFine` function with unit tests, used by the backend on return.
- Bookings module with overlap detection (HTTP 409), spaces list and librarian booking overview.
- Existing `JwtAuthGuard`, `RolesGuard` and `@Roles` reused for every librarian route.

### Not implemented / known limitations

- The optional Week 5 librarian dashboard pages in React are **not built**; use Postman (`docs/postman_collection.json`) for the admin endpoints.
- The React space booking page still uses its own fixed list and does not call `POST /bookings`. The backend endpoint is ready for it.
- The reading list does not yet have a "request to borrow" button that calls `POST /borrow-requests`.
