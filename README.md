# Bazar Tracker

Next.js + Prisma expense tracker with:
- User role: `ADMIN`, `USER`
- Workspace role: `OWNER`, `MEMBER`
- Global currency catalog (admin managed)
- Workspace currency selection from active currencies only
- Expense currency inherited from workspace at creation

## Setup

1. Copy `.env.example` to `.env`.
2. Install dependencies:
   - `npm install`
3. Generate Prisma client and migrate:
   - `npm run prisma:generate`
   - `npm run prisma:migrate`
4. Set `SUPER_ADMIN_EMAIL` in `.env` (example: `admin@gmail.com`).
5. Start app:
   - `npm run dev`

Currency bootstrap is automatic on signup/sign-in:
- Ensures `BDT` and `USD` exist and are active.
- Uses `BDT` as default workspace currency.
- If signup/login email matches `SUPER_ADMIN_EMAIL`, user role is `ADMIN`.

## Main Routes

- Auth
  - `/login`
  - `/register`
- Dashboard
  - `/dashboard`
  - `/workspace/expenses?month=YYYY-MM`
  - `/workspace/settings`
- Admin
  - `/admin/currencies`

## APIs

- `POST /api/auth/register`
- `GET /api/currencies?active=true`
- `GET/POST /api/admin/currencies`
- `PATCH/DELETE /api/admin/currencies/:id`
- `GET/PATCH /api/workspaces/current/settings`
- `GET/POST /api/workspaces/current/expenses`
- `GET /api/workspaces/current/categories`
