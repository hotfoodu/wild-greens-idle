import test from 'node:test';
import assert from 'node:assert/strict';
import { preview } from '../scripts/steam-preview.mjs';
test('the local SteamPipe generator rejects missing, invalid or ambiguous IDs', () => {
  for (const id of ['', '0', '10x', '-1', '123"', 'abc', '4294967296', '1\n', undefined])
    assert.throws(() => preview(id, '3', 'game', 'output'));
  assert.throws(() => preview('1', '1', 'game', 'output'));
  assert.throws(() => preview('1', '2', 'game"\n', 'output'));
});
test('the SteamPipe VDF is restricted to preview and has no publication, login or branch commands', () => {
  const vdf = preview('1', '2', '有 空格/Windows', 'cache');
  assert.match(vdf, /"Preview" "1"/);
  assert.match(vdf, /"recursive" "1"/);
  assert.ok(vdf.includes('有 空格/Windows'));
  assert.doesNotMatch(vdf, /login|setlive|password|beta|\.env/i);
});
