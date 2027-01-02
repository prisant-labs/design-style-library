import React, {useLayoutEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ComboBox, Button, Input, Popover, ListBox, ListBoxItem} from 'react-aria-components'
import {Combobox, ComboboxButton, ComboboxInput, ComboboxOptions, ComboboxOption} from '@headlessui/react'

const systems = {'react-aria':'React Aria', 'headless-ui':'Headless UI'}
const prompts = {
  search:['Afterlight shuttle','Type “harbor” in either search field. Use the arrow keys to highlight a stop, then press Enter.'],
  empty:['No late service','After midnight there are no departures. Show all stops, then choose a pickup point.'],
  chosen:['Keep your first choice','Replace the text with “fog”. Press Escape and check which stop is still selected.'],
  return:['Review a pickup','Edit the stop, choose another one and check the new departure time in both panels.']
}
const stops = [
  ['Cedar Grove','3:15 PM','West'],
  ['Harbor Market','3:25 PM','East'],
  ['Harbor Station','3:40 PM','East'],
  ['Lake Road','3:50 PM','West'],
  ['North Gate','4:05 PM','North'],
  ['Park Avenue','4:10 PM','North'],
  ['Pine Street','4:25 PM','West'],
  ['South Harbor','4:40 PM','East']
].map(([name,time,line])=>({name,time,line}))
const start = view => ({
  choice: ['chosen','return'].includes(view) ? stops[2] : null,
  review: view === 'return', late: view === 'empty'
})
const match = (name, query) => name.toLowerCase().includes(query.trim().toLowerCase())
const noMatch = late => <div className="no-match">{late ?
  'No late departures. Press Escape, then choose “Show all stops”.' :
  'No matches. Try “harbor” or press Escape.'}</div>

function AriaSearch({choice, choose, late}) {
  return <ComboBox aria-label="Pickup stop" allowsEmptyCollection
    defaultItems={late ? [] : stops} defaultFilter={match} defaultInputValue={choice?.name ?? ''}
    value={choice?.name ?? null} onChange={key=>{if (key) choose(stops.find(s=>s.name===key))}}>
    <div className="search-box">
      <Input placeholder="Search stops"/>
      <Button aria-label="Show stops">⌄</Button>
    </div>
    <Popover className="search-popup" placement="bottom start">
      <ListBox className="stop-list" renderEmptyState={()=>noMatch(late)}>
        {stop=><ListBoxItem id={stop.name} textValue={stop.name} className="stop-option">
          <span>{stop.name}</span><small>{stop.time}</small>
        </ListBoxItem>}
      </ListBox>
    </Popover>
  </ComboBox>
}

function HeadlessSearch({choice, choose, late}) {
  const [query, type] = useState('')
  const matches = late ? [] : stops.filter(s=>match(s.name, query))
  return <Combobox value={choice} onChange={stop=>{if (stop) choose(stop)}} onClose={()=>type('')}>
    <div className="search-box">
      <ComboboxInput aria-label="Pickup stop" autoComplete="off" placeholder="Search stops"
        displayValue={stop=>stop?.name ?? ''} onChange={e=>type(e.target.value)}/>
      <ComboboxButton aria-label="Show stops">⌄</ComboboxButton>
    </div>
    <ComboboxOptions anchor={{to:'bottom start',gap:4}} modal={false} className="search-popup stop-list">
      {matches.length ? matches.map(stop=>
        <ComboboxOption className="stop-option" value={stop} key={stop.name}>
          <span>{stop.name}</span><small>{stop.time}</small>
        </ComboboxOption>) : noMatch(late)}
    </ComboboxOptions>
  </Combobox>
}

function Search({first,view}) {
  const [state, set] = useState(()=>start(view))
  const {choice, review, late} = state
  const [revision, refresh] = useState(0)
  const focus = useRef(null)
  const [title, task] = prompts[view]
  useLayoutEffect(()=>{
    if (Object.hasOwn(systems,first)) document.getElementById(first).focus()
  },[first])
  useLayoutEffect(()=>{
    if (focus.current) {
      const panel = document.getElementById(focus.current)
      focus.current = null
      panel.querySelector(review ? '.continue' : 'input[role=combobox]')?.focus()
    }
  },[state,revision])
  function change(id,patch) {
    focus.current = id
    set({...state,...patch})
    refresh(n=>n+1)
  }
  function panel(id) {
    const aria = id === 'react-aria'
    const Field = aria ? AriaSearch : HeadlessSearch
    return <section id={id} key={id} className="unit search-card" tabIndex={-1} aria-labelledby={id+'-name'}>
      <div className="unithead"><h3 id={id+'-name'}><a href={'#'+id}>{systems[id]}</a></h3>
        <span>{aria ? '1.23.0' : '2.2.10'}</span></div>
      <div className="stop-body">
        <div className="itinerary">
          <div><span>{choice ? choice.line+' line' : 'Pickup'}</span><strong>{choice ? choice.name : 'Choose a stop'}</strong></div>
          <div className="leg" aria-hidden="true"></div>
          <div><span>Destination</span><strong>Afterlight</strong></div>
        </div>
        {review ? <p className="reviewed">Board at {choice.name} at {choice.time}. This is a preview.</p> :
          <div className="lookup-stop">
            <strong>Pickup stop</strong>
            <Field key={revision} choice={choice} choose={stop=>set({...state,choice:stop})} late={late}/>
          </div>}
        {late && <p className="late">No departures after midnight. Try the afternoon schedule.</p>}
        <p className="selection">{choice ? choice.name+' · '+choice.time : 'No stop selected'}</p>
        <div className="stop-actions">
          {late ? <button className="continue" onClick={()=>change(id,{late:false})}>Show all stops</button> :
            <button className="continue" disabled={!choice} onClick={()=>change(id,{review:!review})}>
              {review ? 'Edit stop' : 'Review pickup'}
            </button>}
          <button className="clear-stop" onClick={()=>change(id,{choice:null, review:false})}>Clear choice</button>
        </div>
      </div>
      <div className="notes">
        <p>{aria ? 'Watch the first result as you type. Compare its highlight with the selected stop.' :
          'Check the first result before pressing an arrow key. Does the highlight move when you press Down?'}</p>
        <nav aria-label={systems[id]+' documentation'}>
          <a target="_blank" rel="noopener noreferrer" href={aria ? 'https://react-aria.adobe.com/ComboBox' : 'https://headlessui.com/react/combobox'}>Combobox docs ↗</a>
        </nav>
      </div>
    </section>
  }
  return <>
    <div className="task"><div><h2>{title}</h2><p>{task}</p></div>
      <div className="actions"><button id="reset" onClick={()=>change(null,start(view))}>Reset both</button></div>
    </div>
    <div className="twins">{(first==='headless-ui'?['headless-ui','react-aria']:['react-aria','headless-ui']).map(panel)}</div>
    <div className="visually-hidden" role="status">{choice ? 'Both panels show '+choice.name+' at '+choice.time : 'No pickup stop selected.'}</div>
    <details><summary>What does each library control?</summary>
      <p>React Aria Components supplies ComboBox, Input, Button, Popover, ListBox and ListBoxItem. Headless UI supplies Combobox, ComboboxInput, ComboboxButton, ComboboxOptions and ComboboxOption. Each package manages its own keyboard interaction and popup.</p>
      <p>We used the same type, colors and layout for both. The shuttle stops, search rule, shared selection, schedule, review and reset are original to Design Style Library. Searching checks for text anywhere in a stop name. The documentation links go online.</p>
    </details>
  </>
}

const root = createRoot(document.getElementById('controls'))
function route() {
  let key=location.hash.slice(1)
  const valid = Object.hasOwn(prompts,key) || Object.hasOwn(systems,key)
  document.getElementById('invalid').hidden=!key || valid
  if (!valid) {
    key='search'
    history.replaceState(null,'','#search')
  }
  const view = Object.hasOwn(systems,key) ? 'search' : key
  for (const a of document.querySelectorAll('.picker a')) {
    if (a.hash==='#'+view) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  document.title = (systems[key] || prompts[view][0])+' · Component comparisons · Design Style Library'
  root.render(<Search key={key} view={view} first={key}/>)
}
document.querySelector('.skip').addEventListener('click',e=>{
  e.preventDefault()
  document.getElementById('controls').focus()
})
window.addEventListener('hashchange',route)
route()
