import 'dotenv/config';

import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Read directly rather than through Prisma's `env()`, which throws when the
    // variable is unset: `prisma generate` needs no database, so a checkout
    // without `.env` still builds.
    url: process.env.POSTGRES_URL!,
  },
});
