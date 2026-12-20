# Kunuuzul-Jannaa-Markaz-Management-System
A modern, responsive, and comprehensive web-based School Management System designed to streamline academic, administrative, and financial operations.

## Documentation

- `docs/developer_manual.md` — General Developer Manual (business rules and API agreement)
- `docs/frontend_manual.md` — Frontend Manual (calendars, languages, API agreement)
- `docs/design/modern-ui.md` — design tokens and component conventions
- `docs/fees-ui-map.md` — fees UI sections and backend rules

## Setup and data safety

1. Copy the environment template and fill in your local values:

   ```sh
   cp server/.env.example server/.env
   ```

   Generate a strong `JWT_SECRET` with:

   ```sh
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

2. Create the database from `database/schema.sql` (and optionally load the fake sample data in `database/seed.sql`), then start the API and client:

   ```sh
   cd server && npm install && npm start
   cd client && npm install && npm run dev
   ```

### Data safety rules

- **Never commit real student data, children's photos, Excel files, or `.env` files.** Only fake sample data belongs in this repository.
- `server/private-media/` holds uploaded student and guardian photos at runtime; its contents are ignored by git (only the empty folders are kept).
- Real data is loaded only on the Markaz system at go-live. Keep backups of real data outside the repository.
