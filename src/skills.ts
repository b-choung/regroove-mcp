// REGROOVE `lib/skills/match.ts`(188f5c8)에서 복사했다. 원본이 바뀌면 여기도 맞춘다.

/** 정규화한 뒤에도 다른 문자열로 남는 흔한 표기 차이. (키·값 모두 정규화된 형태) */
const ALIASES: Record<string, string> = {
  js: "javascript",
  자바스크립트: "javascript",
  ts: "typescript",
  타입스크립트: "typescript",
  reactjs: "react",
  리액트: "react",
  reactnative: "react native",
  rn: "react native",
  vuejs: "vue",
  뷰: "vue",
  nextjs: "next",
  nuxtjs: "nuxt",
  node: "nodejs",
  노드: "nodejs",
  py: "python",
  파이썬: "python",
  golang: "go",
  k8s: "kubernetes",
  쿠버네티스: "kubernetes",
  postgres: "postgresql",
  psql: "postgresql",
  gql: "graphql",
  tailwindcss: "tailwind",
  scss: "sass",
  html5: "html",
  css3: "css",
};

/**
 * 비교용 키로 바꾼다.
 *
 * 공백·점·하이픈·밑줄만 없애고 `+`와 `#`은 남긴다. 특수문자를 전부 지우면
 * "C++"와 "C#"이 모두 "c"가 되어 서로 매칭돼 버린다.
 */
export function normalizeSkill(skill: string): string {
  const key = skill
    .toLowerCase()
    .replace(/[\s._-]/g, "")
    .trim();

  return ALIASES[key] ?? key;
}

/**
 * 공고별 스택 배열을 스택별 공고 수로 센다.
 * 한 공고 안의 표기만 다른 중복은 한 번만 세고, 이름은 처음 나온 표기를 쓴다.
 */
export function countSkills(postings: string[][]): { skill: string; count: number }[] {
  const counts = new Map<string, { skill: string; count: number }>();
  for (const skills of postings) {
    const seen = new Set<string>();
    for (const skill of skills) {
      const key = normalizeSkill(skill);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const entry = counts.get(key) ?? { skill, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill));
}
