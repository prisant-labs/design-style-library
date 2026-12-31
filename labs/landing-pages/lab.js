/* Ordinary links and all tool entries are available before enhancement.
   Atlas includes one measurement per guide in both supported editions. */
(() => {
  const keys = typeof ATLAS_DATA === 'object' && ATLAS_DATA.signal
  if (keys && Object.keys(keys).length === 204 && !keys['future-noir']) {
    for (const count of document.querySelectorAll('[data-old]')) count.textContent = count.dataset.old
  }
  if (keys && keys['future-noir'] && keys['desert-ocean-worlds']) {
    for (const a of document.querySelectorAll('[data-new]')) a.href = '../../' + a.dataset.new
    for (const note of document.querySelectorAll('[data-note]')) note.hidden = true
  }

  const finder = document.querySelector('.finder')
  if (!finder) return
  const search = finder.querySelector('input')
  const purpose = finder.querySelector('#goal')
  const format = finder.querySelector('#format')
  const status = finder.querySelector('[role=status]')
  const groups = document.querySelectorAll('[data-group]')
  const jumps = document.querySelector('.purposes')
  function update() {
    const words = search.value.trim().toLowerCase().split(/\s+/)
    let visible = 0
    for (const group of groups) {
      let count = 0
      for (const row of group.querySelectorAll('[data-tool]')) {
        const parts = row.querySelectorAll('small, strong, .hint, .formats')
        const text = Array.from(parts, part => part.textContent).join(' ').toLowerCase()
        row.hidden = Boolean((purpose.value && group.dataset.group !== purpose.value) ||
          (format.value && !row.dataset.output.split(' ').includes(format.value)) ||
          !words.every(word => text.includes(word)))
        if (!row.hidden) count++
      }
      group.hidden = !count
      group.querySelector('h3 small').textContent = count
      jumps.querySelector('[href="#' + group.id + '"]').hidden = !count
      visible += count
    }
    jumps.hidden = !visible
    const samples = document.querySelector('.samples')
    if (samples) samples.hidden = visible !== 24
    status.textContent = visible ? visible + ' of 24 entries' : 'No matches. Try a shorter search or reset the filters.'
  }
  finder.addEventListener('input', update)
  finder.querySelector('button').addEventListener('click', () => {
    search.value = purpose.value = format.value = ''
    update()
    search.focus()
  })
  window.addEventListener('pageshow', update)
  update()
  finder.hidden = false
})()
