-- 비교 실험용 가짜 공고를 테스트 사용자에게 넣고, mcp_reader가 그 사용자만 보게 바꾼다.
-- Supabase SQL Editor에서 직접 실행한다.
--
-- 먼저: Authentication → Users → Add user로 mcp-test@example.com을 만든다 (Auto Confirm).
-- <TEST_UID>(1곳)에 그 사용자의 UID를 넣는다. 다시 실행하면 [TEST] 공고를 새 날짜로 다시 넣는다.

do $$
declare
  test_id uuid := '<TEST_UID>';
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  -- 본인 계정 UID를 잘못 넣는 실수를 막는다.
  if not exists (select 1 from auth.users where id = test_id and email = 'mcp-test@example.com') then
    raise exception 'mcp-test@example.com의 UID가 아닙니다';
  end if;

  delete from public.job_postings where user_id = test_id and company like '[TEST]%';

  insert into public.job_postings
    (user_id, company, title, deadline, required_skills, status, source, raw_content)
  values
    (test_id, '[TEST] 가람소프트', '프론트엔드 개발자', today + 1,
     array['React','TypeScript','Next.js'], 'interested', 'manual', '가상 공고. 커머스 웹 프론트엔드를 개발합니다.'),
    (test_id, '[TEST] 나루랩', '웹 개발자', today + 2,
     array['React.js','Redux'], 'applying', 'manual', '가상 공고. 사내 관리 도구를 개발합니다.'),
    (test_id, '[TEST] 다온테크', 'FE 엔지니어', today + 3,
     array['Vue.js','TypeScript'], 'interested', 'manual', '가상 공고. 대시보드 화면을 개발합니다.'),
    (test_id, '[TEST] 라온웍스', '프론트엔드 엔지니어', today + 5,
     array['리액트','AWS'], 'applied', 'manual', '가상 공고. 예약 서비스를 개발합니다.'),
    (test_id, '[TEST] 마루컴퍼니', '주니어 프론트엔드', today + 6,
     array['JavaScript','React','Storybook'], 'interested', 'manual', '가상 공고. 디자인 시스템을 관리합니다.');

  execute format('alter policy "mcp_reader select" on public.job_postings using (user_id = %L)', test_id);
  execute format('alter policy "mcp_reader only" on public.job_postings using (user_id = %L)', test_id);
end $$;

-- 실습이 끝난 뒤 (또는 내 데이터로 돌아갈 때): <USER_UID>를 본인 UID로 바꿔 실행한다.
-- alter policy "mcp_reader select" on public.job_postings using (user_id = '<USER_UID>');
-- alter policy "mcp_reader only" on public.job_postings using (user_id = '<USER_UID>');
-- 테스트 데이터는 Authentication → Users에서 mcp-test 사용자를 삭제하면 함께 지워진다 (FK cascade).
