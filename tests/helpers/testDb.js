import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createDbConnection } from '../../src/db/client.js';
import { runMigrations } from '../../src/db/migrate.js';
import { seedDefaultTopics } from '../../src/db/seed.js';

export async function createTestDb() {
  const dbFile = path.resolve(`./data/test-${randomUUID()}.db`);
  const { client, db } = createDbConnection(`file:${dbFile}`, '');
  await runMigrations(db);
  await seedDefaultTopics(db);

  async function cleanup() {
    client.close();
    for (const suffix of ['', '-wal', '-shm']) {
      const target = `${dbFile}${suffix}`;
      try {
        if (fs.existsSync(target)) {
          fs.rmSync(target, { force: true });
        }
      } catch {
        // Windows native SQLite handle may release slightly after close()
      }
    }
  }

  return { client, db, cleanup };
}
