import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { env } from '../config/env.js';
import * as schema from './schema/index.js';

export function createDbConnection(url = env.TURSO_DATABASE_URL, authToken = env.TURSO_AUTH_TOKEN) {
  if (url.startsWith('file:') && url !== 'file::memory:') {
    const filePath = url.slice('file:'.length);
    const dir = path.dirname(path.resolve(filePath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const client = createClient({
    url,
    authToken: authToken || undefined,
  });

  const db = drizzle(client, { schema });
  return { client, db };
}

const defaultConnection = createDbConnection();

export const libsqlClient = defaultConnection.client;
export const db = defaultConnection.db;
