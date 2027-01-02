import React, { useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as R from '@radix-ui/themes'
import * as M from '@mantine/core'
import '@mantine/core/styles/default-css-variables.css'
import '@mantine/core/styles/global.css'
import '@mantine/core/styles/UnstyledButton.css'
import '@mantine/core/styles/InlineInput.css'
import '@mantine/core/styles/FloatingIndicator.css'
import '@mantine/core/styles/SegmentedControl.css'
import '@mantine/core/styles/Switch.css'
import '@mantine/core/styles/Stack.css'
import '@mantine/core/styles/Title.css'
import '@mantine/core/styles/Text.css'
import '@mantine/core/styles/Badge.css'
import '@mantine/core/styles/Button.css'
import '@radix-ui/themes/styles.css'

const days = ['Friday', 'Saturday', 'Sunday']
const names = { 'radix-themes': 'Radix Themes', mantine: 'Mantine' }
const prompts = {
  pass: ['Afterlight festival', 'Choose a day, add the shuttle and review your pass. Try Saturday to see a sold-out day.'],
  day: ['When does the day change?', 'Start on Friday. Press the right arrow once and check the price before pressing Space.'],
  shuttle: ['What happens to an add-on?', 'Turn on the shuttle. Switch to the sold-out example, then return to an available day.'],
  confirmation: ['Can you recover a pass?', 'Confirm the sample pass. The first attempt fails on purpose. Check the total and try again.']
}
const notes = {
  day: [
    'Arrow keys move focus. Space selects the focused day. Check the ring against the selected segment.',
    'Arrow keys select a day immediately. Watch the total change as focus moves between the radio inputs.'
  ],
  shuttle: [
    'The switch sits inside a separate label. Click the words or focus the switch and press Space.',
    'The switch supplies its own label. Try the same click or Space key when the shuttle is unavailable.'
  ],
  confirmation: [
    'Follow the solid button to retry. The second button lets you edit the pass without losing the shuttle.',
    'Check how the button labels fit after an error. Tab to the secondary action to revise the pass.'
  ]
}
const docs = {day:'segmented-control', shuttle:'switch', confirmation:'button'}

function Festival({view, first}) {
  const confirmation = view === 'confirmation'
  const [day, choose] = useState(confirmation ? 'Sunday' : 'Friday')
  const [shuttle, toggle] = useState(confirmation)
  const [step, show] = useState(confirmation ? 'review' : 'choose')
  const [green, tint] = useState(false)
  const [active, source] = useState('')
  const nextFocus = useRef(null)
  const closed = day === 'Saturday'
  const price = (day === 'Friday' ? 48 : 56) + (shuttle ? 12 : 0)
  const total = closed ? 'Saturday is sold out. Try Sunday.' : day + ' · ' + (shuttle ? 'Pass + shuttle' : 'Day pass') + ' · $' + price
  const status = closed ? 'Sold out' : {choose:'Available', review:'Preview', error:'Try again', done:'Confirmed'}[step]
  const heading = {choose:'Choose a day', review:'Review your pass', error:'Confirmation failed', done:'Sample pass ready'}[step]
  const primary = closed ? 'Show Sunday' : {choose:'Review pass', review:'Confirm sample pass', error:'Retry confirmation', done:'Start again'}[step]
  const editing = step === 'choose'
  const withDay = editing && view !== 'shuttle'
  const withSwitch = editing && view !== 'day'
  const withActions = view === 'pass' || confirmation
  const canEdit = step === 'review' || step === 'error'
  const [title, task] = prompts[view]
  const libs = first === 'mantine' ? ['mantine','radix-themes'] : ['radix-themes','mantine']

  useLayoutEffect(() => {
    if (Object.hasOwn(names,first)) document.getElementById(first).focus()
  }, [first])

  useLayoutEffect(() => {
    if (nextFocus.current) {
      document.querySelector('#' + nextFocus.current + ' [data-next]')?.focus()
      nextFocus.current = null
    }
  }, [step, day])

  function reset() {
    choose(confirmation ? 'Sunday' : 'Friday')
    toggle(confirmation)
    show(confirmation ? 'review' : 'choose')
    tint(false)
    source('')
  }

  function act(id, edit = false) {
    nextFocus.current = id
    if (step === 'done') { reset(); return }
    source(id)
    if (closed) choose('Sunday')
    else show(edit ? 'choose' : {choose:'review', review:'error', error:'done'}[step])
  }

  function panel(id) {
    const radix = id === 'radix-themes'
    const url = radix ? 'https://www.radix-ui.com/themes/docs/components/' : 'https://mantine.dev/core/'
    const Theme = radix ? R.Theme : M.MantineProvider
    const theme = radix
      ? {accentColor:green ? 'grass' : 'indigo', appearance:'light', hasBackground:false}
      : {forceColorScheme:'light', theme:{primaryColor:green ? 'green' : 'indigo',primaryShade:8}}
    const Button = radix ? R.Button : M.Button
    const Text = radix ? R.Text : M.Text
    const Stack = radix ? R.Flex : M.Stack
    const Heading = radix ? R.Heading : M.Title
    const Badge = radix ? R.Badge : M.Badge
    const changeDay = value => { if(value) { choose(value); source(id) } }
    const changeShuttle = value => { toggle(value); source(id) }
    const tone = closed || step === 'error' ? 'red' : step === 'done' ? 'green' : 'gray'
    return <section id={id} key={id} className="unit" tabIndex={-1} aria-labelledby={id + '-name'}>
      <div className="unithead">
        <h3 id={id + '-name'}><a href={'#' + id}>{names[id]}</a></h3>
        <span>{radix ? '3.3.0' : '9.9.3'}</span>
      </div>
      {view === 'pass' && <img className="banner" src="afterlight.svg" alt=""/>}
      <Theme {...theme}>
        <Stack {...(radix ? {direction:'column', gap:'4', p:'4'} : {gap:'md', p:'md'})}>
          <div className="row">
            <Heading {...(radix ? {as:'h4', size:'4'} : {order:4})}>{view === 'shuttle' ? day : heading}</Heading>
            <Badge color={tone} variant={radix ? 'soft' : 'light'}>{status}</Badge>
          </div>
          {withDay && (radix ?
            <R.SegmentedControl.Root aria-label="Festival day" size="3" value={day} onValueChange={changeDay}>
              {days.map(d => <R.SegmentedControl.Item key={d} value={d}>{d}</R.SegmentedControl.Item>)}
            </R.SegmentedControl.Root> :
            <M.SegmentedControl aria-label="Festival day" fullWidth data={days} value={day} onChange={changeDay}/>)}
          {withSwitch && (radix ?
            <R.Text as="label" size="2"><R.Flex gap="2" align="center">
              <R.Switch disabled={closed} checked={shuttle} onCheckedChange={changeShuttle}/>Add shuttle (+$12)
            </R.Flex></R.Text> :
            <M.Switch label="Add shuttle (+$12)" disabled={closed} checked={shuttle}
              onChange={e => changeShuttle(e.currentTarget.checked)}/>)}
          <Text className="amount" {...(radix ? {size:'3',weight:'medium'} : {fw:500})}>{total}</Text>
          {step === 'error' && <Text>Your choices are safe. Try again or edit the pass.</Text>}
          {step === 'review' && <Text>The first confirmation will simulate an error.</Text>}
          {withActions && <Button data-next="" onClick={() => act(id)}>{primary}</Button>}
          {canEdit && <Button variant={radix ? 'soft' : 'light'} onClick={() => act(id,true)}>Edit choices</Button>}
        </Stack>
      </Theme>
      <div className="notes">
        <p>{notes[view === 'pass' ? 'day' : view][radix ? 0 : 1]}</p>
        <nav aria-label={names[id] + ' documentation'}>
          {(withActions ? ['day','shuttle','confirmation'] : [view]).map(key =>
            <a href={url + docs[key] + (radix ? '' : '/')} key={key} target="_blank" rel="noopener noreferrer">
              {{day:'Selector',shuttle:'Switch',confirmation:'Button'}[key]} docs ↗
            </a>)}
        </nav>
      </div>
    </section>
  }
  return <>
    <div className="task">
      <div><h2>{title}</h2><p>{task}</p></div>
      <div className="actions">
        {view === 'shuttle' && <button onClick={() => {choose(closed ? 'Sunday' : 'Saturday'); source('')}}>{closed ? 'Show Sunday' : 'Sold out'}</button>}
        <button id="tint" aria-pressed={green} onClick={() => tint(!green)}>Green accents</button>
        <button id="reset" onClick={reset}>Reset both</button>
      </div>
    </div>
    <div className="twins">{libs.map(panel)}</div>
    <div role="status" className="visually-hidden">{(active ? 'Changed in ' + names[active] + '. ' : '') + heading + '. ' + total}</div>
    <details><summary>What comes from each system?</summary>
      <p>Both examples use the published React components. Radix Themes supplies its Theme, Flex, Heading, Text, Badge, SegmentedControl, Switch and Button. Mantine supplies MantineProvider, Stack, Title, Text, Badge, SegmentedControl, Switch and Button.</p>
      <p>We chose the colors, adjusted spacing for narrow screens and wrote the shared pricing, focus return and error behavior. Green accents change the primary color in both themes. Saturday sells out and the first confirmation fails only in this exercise.</p>
      <p>The address opens the example. Reloading resets the choices. The controls work offline. Documentation links open the publishers’ sites when connected.</p>
    </details>
  </>
}

const root = createRoot(document.getElementById('controls'))
function route() {
  let key = location.hash.slice(1)
  document.querySelector('#invalid').hidden = !key || Object.hasOwn(prompts,key) || Object.hasOwn(names,key)
  if (!Object.hasOwn(prompts,key) && !Object.hasOwn(names,key)) {
    key = 'pass'
    history.replaceState(null,'','#pass')
  }
  const view = Object.hasOwn(names,key) ? 'pass' : key
  for (const a of document.querySelectorAll('.picker a')) {
    if (a.hash === '#' + view) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  document.title = (names[key] || prompts[view][0]) + ' · Component comparisons · Design Style Library'
  root.render(<Festival key={key} first={key} view={view}/>)
}
document.querySelector('.skip').addEventListener('click', e => {
  e.preventDefault()
  document.querySelector('#controls').focus()
})
window.addEventListener('hashchange', route)
route()
