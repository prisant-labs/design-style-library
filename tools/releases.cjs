// Build an offline reading copy of the dated sections in CHANGELOG.md.
const fs = require('node:fs')
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const check = (ok, message) => { if (!ok) throw Error('Release notes: ' + message) }
function link(url, picture) {
  const [file] = url.split('#')
  check(/^[a-z0-9][a-z0-9._/-]*$/i.test(file) && !file.includes('..') && fs.existsSync(file), url)
  check(picture ? /^(assets|interfaces)\/.*\.(webp|png|jpg|svg)$/.test(file) : file.endsWith('.html'), url)
  return esc(url)
}
function entry(section) {
  const [name, image, body, action, ...extra] = section.trim().split(/\n\n+/)
  const img = /^!\[([^\]\n]+)\]\((\S+)\)$/.exec(image)
  const cta = /^\[([^\]\n]+)\]\((\S+)\)$/.exec(action)
  check(name && img && body && cta && !extra.length, 'check blocks for ' + name)
  return '<article><a href="'+link(cta[2],false)+'"><img alt="'+esc(img[1])+'" src="'+link(img[2],true)+'">'+
    '<h3>'+esc(name)+'</h3><p>'+esc(body)+'</p><strong>'+esc(cta[1])+' <span aria-hidden="true">↗</span></strong></a></article>'
}
module.exports = function render(source) {
  const editions = source.replaceAll('\r','').split(/^## /m).slice(1)
  const end = editions.findIndex(s=>s.startsWith('Earlier changes before version tags\n'))
  check(editions[0].startsWith('Unreleased\n') && end>1, 'missing release or history boundary')
  let last = Infinity
  const sections = editions.slice(1,end).map(section=>{
    const [heading,...items] = section.split(/^### /m)
    const [line,summary,...extra] = heading.trim().split(/\n\n+/)
    const title = /^(v(\d{4})\.(\d{2})\.(\d{2})(?:\.([1-9]\d{0,2}))?) · (.+)$/.exec(line)
    check(title && summary && !extra.length && items.length, line)
    const [,version,y,m,d,sequence,name] = title
    const iso = [y,m,d].join('-')
    const stamp = new Date(iso+'T00:00:00Z')
    const order = stamp.valueOf()+Number(sequence || 0)
    check(order < last && stamp.toISOString().startsWith(iso), 'date or ordering for '+version)
    last = order
    const date = stamp.toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'})
    return '<section id="'+version+'"><div class="stamp"><time datetime="'+iso+'">'+date+'</time> / '+version+
      '</div><h2>'+esc(name)+'</h2><p>'+esc(summary)+'</p><div class="features">'+items.map(entry).join('')+'</div></section>'
  })
  return fs.readFileSync('tools/release-page.html','utf8').replace('<!-- editions -->',()=>sections.join('\n'))
}
