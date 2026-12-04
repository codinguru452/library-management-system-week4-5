# OpenShelf client (React + Vite)

React frontend for the NestJS Library Management System. See the [root README](../README.md) for the full project, API and setup instructions.

## Pages and routes

| Route | Page | Access |
|---|---|---|
| `/` | Catalogue with search, genre filter and sort | public |
| `/books/:id` | Book details | public |
| `/reading-list` | Saved reading list | public |
| `/login` | Log in | public |
| `/register` | Create an account | public |
| `/space-booking` | Space booking form | logged in (otherwise redirected to `/login`) |

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

The API address comes from `VITE_API_URL` (default `http://localhost:3000`). Copy `.env.example` to `.env` to change it. The API must allow this site's address in its `CORS_ORIGIN` setting.

## Where things are

- `src/context/ReadingListContext.jsx`: reading list state (`useReducer`) saved in `localStorage` under `openshelf_reading_list`.
- `src/context/AuthContext.jsx`: login state; the token is stored under `openshelf_token`.
- `src/api/api.js`: Axios instance that adds the `Authorization: Bearer` header and reports expired tokens.
- `src/components/ProtectedRoute.jsx`: wraps pages that need a login.
