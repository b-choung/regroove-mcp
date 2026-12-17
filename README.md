# regroove-mcp

[REGROOVE](https://github.com/b-choung/Regroove)의 채용 공고를 읽기 전용으로 조회하는 MCP 서버 (실습).

1. `npm install`
2. `setup.sql`을 Supabase SQL Editor에서 실행
3. `.env.example`을 `.env`로 복사해 채우기

Node 22.18 이상은 TypeScript를 빌드 없이 실행한다.
`pg`를 쓰는 이유: supabase-js는 직접 만든 Postgres 역할로 접속할 수 없다.
