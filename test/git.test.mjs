import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJiti } from 'jiti';

const { loadDiff } = await createJiti(import.meta.url).import('../src/git.ts');

test('retains untracked diff when Git exits 1 with a warning', async () => {
    const root = await mkdtemp(join(tmpdir(), 'pi-diff-test-'));
    try {
        await writeFile(join(root, 'new.txt'), 'hello\n');
        const results = [
            { code: 0, stdout: `${root}\n` },
            { code: 0, stdout: 'HEAD\n' },
            { code: 0, stdout: '' },
            { code: 0, stdout: 'new.txt\0' },
            { code: 1, stdout: 'diff --git a/new.txt b/new.txt\n+hello\n', stderr: 'warning: LF will be replaced by CRLF' },
        ];
        const pi = { exec: async () => ({ stderr: '', ...results.shift() }) };
        const { lines } = await loadDiff(pi, root, 3, new AbortController().signal);
        assert.ok(lines.includes('+hello'));
        assert.equal(results.length, 0);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});
