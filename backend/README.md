# Backend database

The API stores products, users, and orders in PostgreSQL. Set `DATABASE_URL`
to the pooled connection string for the Neon branch used by the backend. The
schema is initialized automatically when the server starts.

Use Node.js 22.13 or newer. Copy `.env.example` to `.env`, set `DATABASE_URL`
and distinct random values for `ACCESS_TOKEN` and `REFRESH_TOKEN`, then run
`npm start`. Run `npm run seed` to add the 10 sample products; the seed is
idempotent and uses the same `DATABASE_URL`.

Existing MongoDB and SQLite records are not copied automatically. The product
seed adds sample catalog data only; existing users, password hashes, and orders
must be migrated separately if they are still needed.

Run `npm test` with `DATABASE_URL` set to a disposable development branch; the
integration tests create and remove temporary users, products, and orders.
