import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countSkills } from './skills.ts';

test('표기가 다른 스택은 합치고 공고당 한 번만 센다', () => {
  assert.deepEqual(countSkills([['React', 'React.js'], ['리액트', 'C#'], ['C++'], []]), [
    { skill: 'React', count: 2 },
    { skill: 'C#', count: 1 },
    { skill: 'C++', count: 1 },
  ]);
});
