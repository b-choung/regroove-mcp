import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import pg from 'pg';

const root = resolve(import.meta.dirname, '..');

export function createPool(): pg.Pool {
  const { DATABASE_URL, DATABASE_CA_CERT } = process.env;
  if (!DATABASE_URL || !DATABASE_CA_CERT) {
    throw new Error('.env에 DATABASE_URL과 DATABASE_CA_CERT가 필요합니다 (.env.example 참고)');
  }
  // Supabase는 자체 CA로 서명하므로 루트 인증서를 지정해 검증한다.
  return new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: { ca: readFileSync(resolve(root, DATABASE_CA_CERT), 'utf8') },
    max: 2,
  });
}
