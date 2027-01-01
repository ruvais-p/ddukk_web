import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// A byte-order mark can survive bundling after a module comment. At that
// position it becomes part of the first selector instead of a file signature.
test('CSS selectors have no embedded byte-order marks', () => {
  for (const root of ['app', 'components']) {
    for (const name of readdirSync(root, { recursive: true })) {
      if (!name.endsWith('.css')) continue;
      const file = join(root, name);
      assert.ok(!readFileSync(file, 'utf8').includes('\uFEFF'), file);
    }
  }
});
