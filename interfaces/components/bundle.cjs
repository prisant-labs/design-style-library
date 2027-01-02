/* Build from this directory. Keep the notices beside the generated JS and CSS. */
const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
const sass = require('sass')
const {fileURLToPath} = require('node:url')
const lock = require('./package-lock.json')
const read = name => fs.readFileSync(name, 'utf8').replace(/\r\n?/g, '\n').trimEnd()
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('@','&#64;')

const licenses = new Map()
const outputs = []
const sources = new Set()
for (const name of ['pass', 'table', 'search']) {
  const result = esbuild.buildSync({
    absWorkingDir: __dirname, entryPoints: [name + '.jsx'], outfile: name + '.js',
    bundle: true, minify: true, format: 'iife', target: 'es2022',
    define: {'process.env.NODE_ENV': '"production"'},
    legalComments: 'eof', metafile: true, write: false,
    banner: {js:'/*! See notices.html for third-party licenses. */', css:'/*! See notices.html for third-party licenses. */'}
  })
  outputs.push(...result.outputFiles)
  for (const output of Object.values(result.metafile.outputs)) {
    for (const [source, usage] of Object.entries(output.inputs)) {
      if (!usage.bytesInOutput || !source.includes('node_modules/')) continue
      sources.add(source)
    }
  }
}
const carbon = sass.compile('table.scss', {loadPaths:['node_modules'], quietDeps:true})
for (const url of carbon.loadedUrls) {
  const source = path.relative(__dirname, fileURLToPath(url)).split(path.sep).join('/')
  if (source.includes('node_modules/')) sources.add(source)
}
const carbonCSS = esbuild.transformSync(carbon.css, {loader:'css', minify:true}).code
for (const source of sources) {
  const key = source.match(/^(.+?\/)?node_modules\/(?:@[^/]+\/)?[^/]+(?:\/node_modules\/(?:@[^/]+\/)?[^/]+)*/)?.[0]
  if (!key || !lock.packages[key]) throw Error('Unpinned input ' + source)
  const info = require('./' + key + '/package.json')
  if (info.version !== lock.packages[key].version) throw Error('Run npm ci first for ' + key)
  const files = fs.readdirSync(key).filter(s => /^(?:licen[cs]e|notice|third-party-licenses)(\.(txt|md))?$/i.test(s)).sort()
  if (!files.some(s => /^licen[cs]e/i.test(s))) throw Error('Missing license for ' + key)
  const text = files.map(s => read(path.join(key, s))).join('\n\n').replace(/[ \t]+$/gm,'')
  if (!licenses.has(text)) licenses.set(text, new Set())
  licenses.get(text).add(info.name + ' ' + info.version)
}
if (!licenses.size) throw Error('No third-party licenses found')
const notices = ['<!doctype html><html lang="en"><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<title>Third-party notices · Component comparisons</title>',
  '<style>body{font:16px/1.5 system-ui;margin:2rem auto;padding:0 1rem;max-width:60rem;overflow-wrap:anywhere}pre{font:14px/1.5 monospace;white-space:pre-wrap}h2{border-top:1px solid #ccc;padding-top:1em;font-size:1rem}</style>',
  '<main><a href="index.html">← Component comparisons</a><h1>Third-party notices</h1>',
  '<p>Packages with identical notices share one copy below. The bundles also retain source license comments.</p>']
for (const [text, packages] of licenses) {
  notices.push('<h2>' + escape([...packages].sort().join(', ')) + '</h2>', '<pre>' + escape(text) + '</pre>')
}
fs.writeFileSync('notices.html', notices.concat('</main></html>\n').join('\n'))
for (const output of outputs) {
  // esbuild indents the retained license block, including lines with original tabs.
  const extra = path.basename(output.path) === 'table.css' ? carbonCSS : ''
  const text = output.text.replace(/^ +\t+/gm, indent => indent.replaceAll('\t', '  ')) + extra
  fs.writeFileSync(output.path, text)
  console.log(path.basename(output.path), Buffer.byteLength(text), 'bytes')
}
