// Reusable motifs for the three 3D concepts. No renderer needed for --check.
const fs = require('node:fs')
const output = 'assets/transfers/'
const check = process.argv.includes('--check')
const texture = process.argv.includes('--texture')
if (!check) fs.mkdirSync(output, { recursive:true })
const museum = JSON.parse(fs.readFileSync('catalog/objects.json', 'utf8')).find(o=>o.key==='cma-157153')
if (!museum || museum.license!=='CC0' || museum.accession!=='1993.45') throw Error('Check the fern source')
const rows = (n, fn)=>Array.from({length:n}, (_,i)=>fn(i)).join('\n')
const n = x=>+x.toFixed(2)
const svg = (title, desc, body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="640" height="640">
<title>${title} · Design Style Library</title>
<desc>${desc}</desc>
${body}
</svg>
`
function write(file, data) {
  if (check) {
    if (fs.readFileSync(output+file,'utf8').replaceAll('\r\n','\n')!==data) throw Error('Stale '+file)
  } else fs.writeFileSync(output+file,data)
}

write('orbit.svg',svg('Dial in orbit', 'Original pocket radio motif. Tilt the ovals together and keep the dial off center.',`<g transform="translate(320 320) rotate(-24)" fill="none" stroke="#142958">
<ellipse rx="306" ry="180" stroke-width="5"/>
<ellipse rx="292" ry="166" stroke-width="12" stroke="#2872b8"/>
<ellipse rx="262" ry="140" stroke-width="3"/>
<ellipse rx="240" ry="122" fill="#142958"/>
<g transform="translate(118 -4)">
<circle r="101" fill="#bee4ff" stroke="#2872b8" stroke-width="7"/>
<circle r="81" stroke-width="2"/>
<circle r="65" fill="#2872b8"/>
<ellipse rx="56" ry="17" stroke="white" stroke-width="4" transform="rotate(-26)"/>
<circle r="23" fill="#f2fbff" stroke="none"/>
<circle cx="70" cy="-57" r="6" fill="#ff5c24" stroke="none"/>
</g>
<g stroke="#bee4ff" stroke-width="4">
${rows(25,i=>`<path d="M${-176+i*7} 30v${i%4?-14:-38}"/>`)}
</g>
<path d="M-160 43h150" stroke="white" stroke-width="2"/>
<circle cx="-77" cy="43" r="5" fill="#ff5c24" stroke="none"/>
</g>`))

write('fan.svg',svg('Nine rays', 'Original wall light motif. Nine blades open from a single axis over five steps.',`<g transform="translate(320 430)" stroke-linejoin="round" stroke="#402d17" stroke-width="4">
${rows(9,i=>{
  const k=i-4, h=397-19*Math.abs(k)
  return `<g transform="rotate(${n(k*9.34)})"><path fill="#f7dc9a" d="M0 0L-32 -${h}h64Z"/><path d="M0 0V-${h}" stroke="#fff4d3" stroke-width="6"/></g>`
})}
${rows(5,i=>`<rect x="-${168-26*i}" y="${i*30-85}" width="${336-52*i}" height="30" fill="#ca893c"/>`)}
${rows(11,i=>`<rect x="${(i-5)*16-6}" y="-83" width="12" height="${252-25*Math.abs(i-5)}" fill="#f8d488"/>`)}
<path fill="#233635" d="M-18 -84h36v260h-36z"/>
<path fill="#f8d488" d="M0 -88l20 20 -20 20 -20 -20Z M0 135l15 15 -15 15 -15 -15Z"/>
</g>`))

// Original foliage. The three stem directions follow the branching of the
// plate. The leaf pairs, root marks and half-drop arrangement are invented.
const fern = svg('Three fronds · repeating tile',
  `Original textile interpretation after ${museum.name}, ${museum.artist}, ${museum.date}. Cleveland Museum of Art, ${museum.accession}. ${museum.credit}. Source CC0 · ${museum.url}. Redrawn and repeated.`,
  `<rect width="640" height="640" fill="#f8eed8"/>
<defs>
<g id="frond">
<path d="M0 0Q-18 -76 0 -195" stroke="currentColor" fill="none" stroke-width="2.5"/>
${rows(16,i=>{
  const t=i/15, y=-53-8.7*i, x=-9*(1-t*t), w=50*Math.pow(1-t,.61)+4
  return [1,-1].map(s=>`<g transform="translate(${n(x)} ${n(y+s*1.4)}) scale(${s} 1) rotate(${n(-9-t*36)})">
<path d="M0 0Q${n(w*.54)} -14 ${n(w)} -8Q${n(w*.57)} 4 0 0" fill="currentColor"/>
<path d="M1 -1L${n(w*.86)} -7" fill="none" stroke="#f8eed8" stroke-width=".76"/>
</g>`).join('')
})}
</g>
<g id="sprig">
<use href="#frond" transform="rotate(-47) scale(.7)"/>
<use href="#frond" transform="rotate(15)"/>
<use href="#frond" transform="rotate(62) scale(.58)"/>
<path d="M0 0q-3 11 -16 15l-4 10m20 -25q1 21 11 26l-4 12m-7 -38q-7 17 -1 29l-9 10m10 -39q7 12 24 14l5 9" stroke="#884721" stroke-width="1.75" fill="none"/>
<circle r="4" fill="#884721"/>
</g>
</defs>
${rows(4,i=>rows(4,j=>{
  const odd=i%2, x=320*(j-1)+86+160*odd, y=320*(i-1)+(odd?114:225)
  // Keep all motifs intersecting the tile, including those across an edge.
  if (x < -134 || x>774 || y < -205 || y>845) return ''
  return `<use href="#sprig" color="${odd?'#64815c':'#143f36'}" transform="translate(${x} ${y}) rotate(${odd?178:-8})"/>`
}))}`)
write('fern.svg',fern)
if (texture && !check) {
  const folder = '_local/verification/'
  fs.mkdirSync(folder,{recursive:true})
  require('sharp')(Buffer.from(fern),{density:288}).png().toFile(folder+'fern-tile.png')
}
