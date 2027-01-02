const assert = require('node:assert/strict')
const render = require('../tools/releases.cjs')
const notes = require('node:fs').readFileSync('CHANGELOG.md','utf8')
const next = notes.replace('## Unreleased', '## Unreleased\n\n- Private draft test')
assert.equal(render(notes),render(next))
for (const bad of ['', notes.replace('## v','## invalid'), notes.replace(/## v[\d.]+/,'## v2027.02.30'),
  notes.replace(/!\[.*?\]\(.*?\)/,'![broken](../CHANGELOG.md)'), notes.replace(/!\[.*?\]\(.*?\)/,'![broken](missing.png)'),
  notes.replace(/## (v[^\n]*)/, '## $1\n\n## $1')]) assert.throws(()=>render(bad))
