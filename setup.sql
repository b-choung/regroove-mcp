-- REGROOVE job_postings를 한 사용자의 행만 읽는 역할을 만든다.
-- Supabase SQL Editor에서 직접 실행한다. 자리표시자는 실행할 때만 바꾸고 커밋하지 않는다.
--   <비밀번호> : `openssl rand -hex 24` 결과 (URL에 넣어도 인코딩이 필요 없다)
--   <USER_UID> : Authentication → Users의 본인 UID
-- 비밀번호를 안 바꾸면 그대로 비밀번호가 되므로 두 값을 모두 바꿨는지 확인한다.

begin;

create role mcp_reader with login password '<비밀번호>';
-- 보조 장치다. 세션에서 끌 수 있으므로 쓰기 차단은 아래 grant가 담당한다.
alter role mcp_reader set default_transaction_read_only = on;
alter role mcp_reader set statement_timeout = '5s';

grant select on public.job_postings to mcp_reader;

-- 0001의 "owner full access" 정책은 auth.uid() 기준이라 직접 접속에는 맞는 행이 없다.
create policy "mcp_reader select" on public.job_postings
  for select to mcp_reader using (user_id = '<USER_UID>');
-- restrictive: JWT claim 설정값을 바꿔 다른 사용자의 행을 보는 것을 막는다.
create policy "mcp_reader only" on public.job_postings
  as restrictive for select to mcp_reader using (user_id = '<USER_UID>');

commit;

-- 확인 (조회만)
select rolname, rolcanlogin, rolbypassrls, rolsuper from pg_roles where rolname = 'mcp_reader';
select policyname, permissive, roles, cmd from pg_policies where tablename = 'job_postings';
select extname from pg_extension where extname = 'pg_net';

-- job_postings만 can_select=true, 모든 행의 can_write=false여야 한다.
select t,
  has_table_privilege('mcp_reader', t, 'select') as can_select,
  has_table_privilege('mcp_reader', t, 'insert,update,delete,truncate') as can_write
from unnest(array['public.job_postings','public.notes','public.user_skill_profiles','public.parse_attempts']) t;
-- 0001 정책의 auth.uid()는 mcp_reader의 조회에도 적용되므로 실행 권한이 필요할 수 있다.
select has_schema_privilege('mcp_reader', 'auth', 'usage') as auth_usage,
       has_function_privilege('mcp_reader', 'auth.uid()', 'execute') as uid_exec;
-- uid_exec가 false일 때만 실행한다.
-- grant execute on function auth.uid() to mcp_reader;

-- 되돌리기
-- drop policy "mcp_reader select" on public.job_postings;
-- drop policy "mcp_reader only" on public.job_postings;
-- revoke select on public.job_postings from mcp_reader;
-- drop role mcp_reader;
