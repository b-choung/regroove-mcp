// 같은 질문을 나눈 방식(split)과 합친 방식(combined)으로 번갈아 실행해 호출 수와 크기를 잰다.
// `claude -p`를 6번 실행하므로 Claude 사용량이 든다. 원본 로그는 임시 폴더에 남긴다.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const question = '7일 안에 마감인 공고들의 요구 스택 알려줘';
const model = 'claude-sonnet-5';
const out = mkdtempSync(join(tmpdir(), 'regroove-compare-'));
// 저장소의 커밋 메시지나 코드가 답에 섞이지 않게 빈 폴더에서 실행한다.
const cwd = join(out, 'empty');
mkdirSync(cwd);
const { HOME, PATH, USER } = process.env;

for (let run = 1; run <= 3; run++) {
  for (const variant of ['split', 'combined']) {
    const config = {
      mcpServers: {
        regroove: {
          command: process.execPath,
          args: [`--env-file=${join(root, '.env')}`, join(root, 'src/server.ts')],
          env: { REGROOVE_LIST_SKILLS: variant === 'combined' ? '1' : '0' },
        },
      },
    };
    const log = execFileSync(
      'claude',
      [
        '-p', question,
        '--model', model,
        '--mcp-config', JSON.stringify(config),
        '--strict-mcp-config',
        '--permission-mode', 'default',
        '--allowedTools', 'mcp__regroove__list_deadlines,mcp__regroove__count_by_skill,mcp__regroove__get_posting',
        '--output-format', 'stream-json', '--verbose',
      ],
      { cwd, env: { HOME, PATH, USER }, encoding: 'utf8', maxBuffer: 20e6, timeout: 180_000, input: '' },
    );
    writeFileSync(join(out, `${variant}-${run}.jsonl`), log);

    const calls: string[] = [];
    const names = new Map<string, string>();
    let resultChars = 0;
    for (const line of log.trim().split('\n')) {
      const event = JSON.parse(line);
      for (const block of Array.isArray(event.message?.content) ? event.message.content : []) {
        if (block.type === 'tool_use') {
          names.set(block.id, block.name);
          calls.push(block.name.replace('mcp__regroove__', ''));
        } else if (block.type === 'tool_result' && names.get(block.tool_use_id)?.startsWith('mcp__')) {
          resultChars +=
            typeof block.content === 'string'
              ? block.content.length
              : block.content.reduce((n: number, c: { text?: string }) => n + (c.text?.length ?? 0), 0);
        }
      }
      if (event.type === 'result') {
        const u = event.usage;
        console.log(
          JSON.stringify({
            variant,
            run,
            calls,
            mcp_result_chars: resultChars,
            turns: event.num_turns,
            input_tokens: u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens,
            output_tokens: u.output_tokens,
            seconds: +(event.duration_ms / 1000).toFixed(1),
            companies_in_answer: ['가람', '나루', '다온', '라온', '마루'].filter((c) => event.result?.includes(c)).length,
            is_error: event.is_error,
          }),
        );
      }
    }
  }
}
console.log('logs:', out);
