import React, {useLayoutEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import CarbonCheckbox from '@carbon/react/es/components/Checkbox/Checkbox.js'
import CarbonButton from '@carbon/react/es/components/Button/Button.js'
import CarbonInput from '@carbon/react/es/components/TextInput/TextInput.js'
// Pin the implementations directly. The package's outer wrappers also enable component metrics.
import CloudCheckbox from './node_modules/@cloudscape-design/components/checkbox/internal.js'
import CloudButton from './node_modules/@cloudscape-design/components/button/internal.js'
import CloudInput from './node_modules/@cloudscape-design/components/input/internal.js'

const systems = {carbon:'IBM Carbon', cloudscape:'AWS Cloudscape'}
const prompts = {
  table:['Estuary Survey', 'Filter by Hill. Add both reports to a collection and retry the first failed save.'],
  selection:['Which rows can you select?', 'Press Space on the header checkbox. The locked appendix stays out of the batch.'],
  hidden:['What did the filter hide?', 'Clear the visible check. Find the report still selected, then show all rows.'],
  retry:['Does the draft survive?', 'Check the two names before retrying. Undo the save, then edit the selection.'],
  transfer:['Equipment checkout', 'Choose both radios. Show only your work, then select all visible items. Which three will you save?']
}
const reports = ['River survey', 'Hill survey', 'River survey appendix', 'Dune survey', 'South marsh']
const equipment = ['Dock radio', 'Trail radio', 'Spare battery', 'Tide gauge', 'Safety line']
const due = [18,21,21,22,23]
const owners = ['You','Tao','Lou','You','Sol']
const preset = view => ({
  selected: ['selection','transfer'].includes(view) ? [] : [0,1],
  query: ['hidden','retry'].includes(view) ? 'Hill' : '',
  mine:false, order:0, step:view === 'retry' ? 'failed' : 'list',
  draft:view === 'retry' ? 'Field notes' : ''
})

function Check({carbon, text, id, ...props}) {
  return carbon ? <CarbonCheckbox id={id} labelText={text} {...props}/> :
    <CloudCheckbox controlId={id} {...props}>{text}</CloudCheckbox>
}
function Action({carbon, quiet, ...props}) {
  return carbon ? <CarbonButton size="md" kind={quiet ? 'secondary' : 'primary'} type="button" {...props}/> :
    <CloudButton formAction="none" variant={quiet ? 'normal' : 'primary'} __emitPerformanceMarks={false} {...props}/>
}
function Field({carbon, id, label, change, ...props}) {
  return carbon ? <CarbonInput id={id} labelText={label} hideLabel autoComplete="off" onChange={e=>change(e.target.value)} {...props}/> :
    <CloudInput controlId={id} ariaLabel={label} autoComplete={false} onChange={e=>change(e.detail.value)} {...props}/>
}

function Bulk({view,first}) {
  const [state,set] = useState(()=>preset(view))
  const {selected, query, mine, order, step, draft} = state
  const update = patch => set(s=>({...s,...patch}))
  const focus = useRef(null)
  function move(id, step, target, patch={}) {
    focus.current = [id,target]
    update({...patch,step})
  }
  useLayoutEffect(()=>{
    if (Object.hasOwn(systems,first)) document.getElementById(first).focus()
  },[first])
  useLayoutEffect(()=>{
    if (focus.current) {
      const [id,target] = focus.current
      document.querySelector('#' + id + ' ' + target)?.focus()
      focus.current = null
    }
  },[state])
  const labels = view === 'transfer' ? equipment : reports
  const ids = labels.map((_,i)=>i)
  const visible = ids.filter(i=>(!mine || owners[i]==='You') && labels[i].toLowerCase().includes(query.trim().toLowerCase()))
  if (order) visible.sort((a,b)=>order*(due[a]-due[b]) || a-b)
  const eligible = visible.filter(i=>i!==2)
  const hidden = selected.filter(i=>!visible.includes(i))
  const count = selected.length - hidden.length
  const all = count > 0 && count === eligible.length
  const mixed = count > 0 && count < eligible.length
  const toggle = i => update({selected:ids.filter(k=>k===i ? !selected.includes(k) : selected.includes(k))})
  const bulk = () => update({selected:ids.filter(k=>eligible.includes(k) ? !all : selected.includes(k))})
  const list = values => values.map(i=>labels[i]).join(', ')
  const clearFilters = id => move(id,'list','.find input',{query:'',mine:false})
  const [title, cue] = prompts[view]
  const pendingReview = step !== 'list' && step !== 'saved'
  const filter = query || mine
  function save(id) {
    if (!draft.trim()) move(id,'invalid','.edit input')
    else if (step !== 'failed') move(id,'failed','.commit button')
    else move(id,'saved','.undo button')
  }
  function panel(id) {
    const carbon = id === 'carbon'
    const add = <Action carbon={carbon} disabled={!selected.length} onClick={()=>move(id,'review','.edit input')}>Add to collection</Action>
    const selectedText = selected.length + ' selected'
    const hiddenText = hidden.length ? <p className="hidden-list">Hidden by filter ({hidden.length}) · {list(hidden)}</p> : null
    const countBar = <div className="batch" data-active={!!selected.length}>
      <strong>{selectedText}</strong>
      {add}
      <button className="clear" disabled={!selected.length} onClick={()=>move(id,'list','.find input',{selected:[]})}>Clear</button>
    </div>
    return <section key={id} id={id} className="unit bulk" tabIndex={-1} aria-labelledby={id+'-name'}>
      <div className="unithead">
        <h3 id={id+'-name'}><a href={'#'+id}>{systems[id]}</a></h3>
        <span>{carbon ? '1.123.0' : '3.0.1443'}</span>
      </div>
      {step === 'list' ? <div className="workspace">
        {!carbon && countBar}
        <div className="find">
          <Field carbon={carbon} id={id+'-filter'} label="Filter by title" placeholder="Filter by title" value={query} change={value=>update({query:value})}/>
          <div className="scope" role="group" aria-label="Show rows">
            <button aria-pressed={!mine} onClick={()=>update({mine:false})}>{view==='transfer' ? 'All items' : 'All reports'}</button>
            <button aria-pressed={mine} onClick={()=>update({mine:true})}>My work</button>
          </div>
        </div>
        {carbon && countBar}
        {hiddenText}
        <table aria-label={title}>
          <thead><tr>
            <th scope="col">
              <Check carbon={carbon} text="Select visible" id={id+'-visible'} checked={all} indeterminate={mixed} disabled={!eligible.length} onChange={bulk}/>
            </th>
            <th scope="col">Owner</th>
            <th scope="col" aria-sort={order===1?'ascending':order===-1?'descending':'none'}>
              <button className="sort" aria-label="Sort by due date" onClick={()=>update({order:order===0?1:order===1?-1:0})}>Due {order===1?'↑':order===-1?'↓':'↕'}</button>
            </th>
          </tr></thead>
          <tbody>{visible.map(i=><tr key={i} data-selected={selected.includes(i)}>
            <td><Check carbon={carbon} id={id+'-'+i} text={labels[i]} checked={selected.includes(i)} disabled={i===2} onChange={()=>toggle(i)}/>
              {i===2 && <small>Locked</small>}</td>
            <td>{owners[i]}</td><td>{due[i]} Jun</td>
          </tr>)}</tbody>
        </table>
        {!visible.length && <p className="empty">No matches. Your selection stays intact.</p>}
        {filter && <button className="clear-filters" onClick={()=>clearFilters(id)}>Show all rows</button>}
      </div> : <div className="edit">
        <h4>{step==='saved' ? 'Saved in this example' : 'Review collection'}</h4>
        <p>{selectedText} · {list(selected)}</p>
        {hiddenText}
        {pendingReview ? <>
          <label htmlFor={id+'-draft'}>Collection name</label>
          <Field id={id+'-draft'} carbon={carbon} label="Collection name" value={draft}
            change={value=>update({draft:value,step:step==='invalid'?'review':step})}/>
          <p className="feedback" data-error={step!=='review'}>
            {step==='invalid'?'Enter a collection name.':step==='failed'?'Save failed. Your name and selection are still here.':'The first save will simulate an error.'}
          </p>
          <div className="commit">
            <Action carbon={carbon} onClick={()=>save(id)}>{step==='failed'?'Retry save':'Save collection'}</Action>
            <Action carbon={carbon} quiet onClick={()=>move(id,'list','.batch button')}>Edit selection</Action>
          </div>
        </> : <>
          <strong className="saved">{draft.trim()}</strong>
          <div className="undo">
            <Action carbon={carbon} onClick={()=>move(id,'review','.edit input')}>Undo save</Action>
            <Action carbon={carbon} quiet onClick={()=>move(id,'list','.find input',preset(view==='retry'?'table':view))}>Start again</Action>
          </div>
        </>}
      </div>}
      <div className="notes">
        <p>{carbon ? 'The blue strip marks an active batch. Clear the selection to see the strip recede.' :
          'The count sits near a persistent action above the filter. Clear the selection to see the action become unavailable.'}</p>
        <nav aria-label={systems[id]+' documentation'}>
          <a target="_blank" rel="noopener noreferrer" href={carbon ? 'https://carbondesignsystem.com/components/data-table/usage/' : 'https://cloudscape.design/patterns/resource-management/view/table-view/'}>Table guidance ↗</a>
          <a target="_blank" rel="noopener noreferrer" href={carbon ? 'https://carbondesignsystem.com/components/checkbox/usage/' : 'https://cloudscape.design/components/checkbox/'}>Checkbox docs ↗</a>
        </nav>
      </div>
    </section>
  }
  return <>
    <div className="task">
      <div><h2>{title}</h2><p>{cue}</p></div>
      <div className="actions"><button id="reset" onClick={()=>set(preset(view))}>Reset both</button></div>
    </div>
    <div className="twins">{(first==='cloudscape'?['cloudscape','carbon']:['carbon','cloudscape']).map(panel)}</div>
    <div role="status" className="visually-hidden">
      {selected.length} selected. {hidden.length} hidden. {list(hidden)}.
      {{list:visible.length+' visible.',invalid:'Enter a collection name.',review:'Review collection.',failed:'Save failed. Retry available.',saved:'Saved in this example.'}[step]}
    </div>
    <details><summary>Which parts come from the packages?</summary>
      <p>Both examples run the published checkbox, button and text field implementations. Cloudscape uses the underlying controls without its component metrics wrapper. We used local fonts and adjusted spacing to fit two tables.</p>
      <p>Design Style Library wrote the tables, selection bars, scope buttons, sorting, messages and save behavior. The Carbon example draws on the batch action pattern. The Cloudscape example keeps actions near the resource count. These are independent exercises.</p>
      <p>“My work” means rows marked “You”. Selecting visible rows skips locked items and keeps hidden checks. Sort by Due cycles through earliest, latest and original order. Equal dates keep their original order.</p>
      <p>Check your transfer answer with both radios and the tide gauge. The greyed battery can never be added. Documentation links require a connection. The task runs offline.</p>
    </details>
  </>
}

const root = createRoot(document.getElementById('controls'))
function route() {
  let key = location.hash.slice(1)
  const valid = Object.hasOwn(prompts,key) || Object.hasOwn(systems,key)
  document.getElementById('invalid').hidden = !key || valid
  if (!valid) {
    key='table'
    history.replaceState(null,'','#table')
  }
  const view = Object.hasOwn(systems,key) ? 'table' : key
  for (const a of document.querySelectorAll('.picker a')) {
    if (a.hash === '#'+view) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  document.title = (systems[key] || prompts[view][0])+' · Component comparisons · Design Style Library'
  root.render(<Bulk key={key} view={view} first={key}/>)
}
document.querySelector('.skip').addEventListener('click', e=>{
  e.preventDefault()
  document.getElementById('controls').focus()
})
window.addEventListener('hashchange',route)
route()
