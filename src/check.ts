// mcp_reader로 접속해 읽기 범위와 쓰기 차단을 확인한다. 공고 내용은 출력하지 않는다.
// 쓰기 시도는 모두 `where false`라 권한이 있더라도 바뀌는 행이 없고, 끝나면 rollback한다.
import { TLSSocket } from 'node:tls';
import { createPool } from './db.ts';

const pool = createPool();
const client = await pool.connect();
let failed = false;

function report(ok: boolean, label: string, detail: unknown = '') {
  failed ||= !ok;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${detail}`);
}

async function rows(sql: string, params: unknown[] = []) {
  return (await client.query(sql, params)).rows;
}

try {
  const socket = (client as unknown as { connection: { stream: unknown } }).connection.stream;
  report(socket instanceof TLSSocket && socket.authorized, 'TLS 인증서 검증');

  const [me] = await rows(
    'select current_user, rolbypassrls, rolsuper from pg_roles where rolname = current_user',
  );
  report(!me.rolbypassrls && !me.rolsuper, '역할', me.current_user);

  const [seen] = await rows(
    'select count(*)::int as n, count(distinct user_id)::int as users from public.job_postings',
  );
  report(seen.n > 0 && seen.users === 1, '보이는 공고', `${seen.n}건, 사용자 ${seen.users}명`);

  // 다른 사용자를 가장해도 보이는 행이 늘지 않아야 한다.
  await client.query('begin');
  // 행이 있는 다른 사용자의 UID를 CHECK_SPOOF_UID로 줘야 restrictive 정책까지 시험된다.
  const spoof = process.env.CHECK_SPOOF_UID ?? '00000000-0000-0000-0000-000000000001';
  await client.query(
    "select set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claims', $2, true)",
    [spoof, JSON.stringify({ sub: spoof })],
  );
  // auth.uid()는 직접 부를 수 없어(스키마 usage 없음), 그것이 읽는 설정값을 확인한다.
  const [applied] = await rows("select current_setting('request.jwt.claim.sub', true) as uid");
  report(applied.uid === spoof, '가장한 UID 설정됨');
  const [spoofed] = await rows('select count(*)::int as n from public.job_postings');
  await client.query('rollback');
  report(spoofed.n === seen.n, 'JWT claim 변조 후', `${spoofed.n}건`);

  const writes = {
    insert: 'insert into public.job_postings (user_id, company, title) select null, null, null where false',
    update: 'update public.job_postings set company = company where false',
    delete: 'delete from public.job_postings where false',
  };
  for (const [name, sql] of Object.entries(writes)) {
    // 세션의 read-only 설정을 꺼서 권한 자체가 막는지 본다.
    await client.query('begin read write');
    try {
      await client.query(sql);
      report(false, `${name} 차단`, '실행됨');
    } catch (error) {
      const { code, message } = error as { code?: string; message: string };
      report(code === '42501', `${name} 차단`, `${code} ${message}`);
    } finally {
      await client.query('rollback');
    }
  }

  const others = await rows(
    `select t from unnest(array['public.notes','public.user_skill_profiles','public.parse_attempts']) t
     where has_table_privilege(t, 'select,insert,update,delete')`,
  );
  report(others.length === 0, '다른 테이블 권한 없음', others.map((r) => r.t).join(', '));

  const net = await rows("select 1 from pg_extension where extname = 'pg_net'");
  report(net.length === 0, 'pg_net 꺼짐', net.length ? '켜져 있음: HTTP 요청 가능 여부 확인 필요' : '');
} finally {
  client.release();
  await pool.end();
}

process.exitCode = failed ? 1 : 0;
