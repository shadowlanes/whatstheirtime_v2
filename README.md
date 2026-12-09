# App Skeleton Template

This is a full-stack monorepo skeleton extracted from the Fiery project. It includes:
- **Backend**: Express, Prisma, Better-Auth (Google Provider).
- **Frontend**: Vite, React, Tailwind CSS, Shadcn/UI.
- **Database**: PostgreSQL.

## Getting Started

### Prerequisites
- Node.js (v20+)
- A running PostgreSQL instance
- Google Cloud Console credentials (for Auth)

### Setup
1. Clone this template into your new project directory.
2. Configure `.env` files in `be/` and `fe/` (see their respective READMEs).
3. In `be/`: `npm install`, `npm run migrate`, then `npm run dev` (serves on port 3001).
4. In `fe/`: `npm install`, then `npm run dev` (serves on port 8100).

## Structure
- `be/`: Express backend with authentication.
- `fe/`: Vite/React frontend with dashboard and auth integration.
