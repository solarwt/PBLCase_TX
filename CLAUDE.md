# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

PBL Case System (pblcase_tx) — a Next.js 16 application for managing medical PBL (Problem-Based Learning) cases. It handles user authentication, case management, document storage via Tencent Cloud COS, and role-based access control for SECRETARY, TUTOR, and STUDENT roles.

## Tech Stack

- **Framework**: Next.js 16.2.3 (App Router, React 19)
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: NextAuth.js v4 (credentials provider, JWT sessions)
- **File Storage**: Tencent Cloud COS (cos-nodejs-sdk-v5)
- **Styling**: Tailwind CSS v4
- **Excel Processing**: xlsx library (server-side)

## Common Commands

```bash
npm run dev      # Start development server (http://localhost:3000)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
npx prisma studio        # Open Prisma GUI (database browser)
npx prisma db push       # Sync Prisma schema to database
npx prisma migrate dev   # Run migrations (creates tables)
npx prisma generate      # Regenerate Prisma client types
```

## Database

PostgreSQL connection is configured via `DATABASE_URL` in `.env`. The Prisma schema defines four models:

- **User** — `username`, `password` (bcrypt), `role` (SECRETARY|TUTOR|STUDENT), `name`, `groupNo`, `className`
- **PblCase** — `title`, `description`, has many `Documents` and `PushRecords`
- **Document** — belongs to a `PblCase`, has `DocType` (TEACHER|SCENE_1-4), `fileUrl`, `fileName`
- **PushRecord** — tracks when a Tutor pushes a case scenario to a group; unique constraint on `[caseId, groupNo, type]`

## Architecture

### Routing & Middleware

`src/middleware.ts` intercepts all requests to `/`, `/secretary/:path*`, `/tutor/:path*`, `/student/:path*`. It enforces role-based access and redirects root `/` to the appropriate role homepage. Login page is at `/login`, unauthorized access goes to `/unauthorized`.

### Server Actions (src/app/actions/)

- `user.ts` — `getUsersAction`, `uploadExcelAction`, `importUsersAction` for user management
- `cases.ts` — `createCaseAction` (uploads files to COS and creates case), `getCasesAction` for case CRUD

### Server Components

Pages like `src/app/secretary/page.tsx` are React Server Components that `await prisma.*` directly — no API layer needed.

### Client Components

Interactive forms (login, file upload) are `"use client"` components that call Server Actions or NextAuth's `signIn`.

### Auth Flow

`src/lib/auth.ts` exports `authOptions` with credentials provider. Passwords are hashed with bcrypt. JWT tokens carry `id`, `username`, `role`, `groupNo`. The session is extended on the server with these custom user fields.

## Environment Variables

Required in `.env`:
- `DATABASE_URL` — PostgreSQL connection string
- `NEXTAUTH_SECRET` — session encryption key
- `NEXTAUTH_URL` — base URL (http://localhost:3000 for dev)
- `TENCENT_COS_SECRET_ID`, `TENCENT_COS_SECRET_KEY`, `TENCENT_COS_BUCKET`, `TENCENT_COS_REGION`, `TENCENT_COS_DOMAIN`

## Role-Based Page Structure

- `/login` — public login page
- `/secretary` — dashboard, user management, case library
- `/tutor` — (stub, not fully implemented yet)
- `/student` — (stub, not fully implemented yet)
- `/unauthorized` — shown when role access is denied

## Key Files

- `src/middleware.ts` — role routing and auth enforcement
- `src/lib/auth.ts` — NextAuth configuration
- `src/lib/prisma.ts` — Prisma client singleton
- `src/lib/cos.ts` — Tencent Cloud COS upload utility
- `src/types/next-auth.d.ts` — TypeScript module augmentation for extended session user
- `prisma/schema.prisma` — database schema
