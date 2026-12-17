import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Papa from 'papaparse'
import { supabase } from './supabase'
import * as db from './data'
import { TopBar } from './ui'
import { Login, HomeScreen, Library, Study, Session, CsvImport, NewDeck, Stats, SettingsScreen } from './screens'
import '@fontsource/lilita-one'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import './style.css'

function useStored(key, initial) {
  const [value, set] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? initial } catch { return initial } })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* sem armazenamento */ } }, [key, value])
  return [value, set]
}

function App() {
  const [user, setUser] = useState(null)
  const [entered, setEntered] = useState(false) // modo demonstração
  const [ready, setReady] = useState(!supabase)
  const [message, setMessage] = useState('')
  const [page, setPage] = useState('home')
  const [account, setAccount] = useState({ decks: db.DEMO_DECKS, reviews: [], sessions: [] })
  const [selected, setSelected] = useState('')
  const [session, setSession] = useState(null)
  const [csv, setCsv] = useState(null)
  const [csvOpen, setCsvOpen] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [days, setDays] = useState(30)
  const [prefs, setPrefs] = useStored('haru-prefs', { time: '25 min', pause: '5 min', cycles: '4', goal: 3 })
  const [dark, setDark] = useStored('haru-dark', false)
  const [plan, setPlan] = useStored('haru-plan', { day: '', done: [] })
  const [demoName, setDemoName] = useState('Lucas')
  const log = useRef(null)

  const fail = e => alert(e.message || 'Algo deu errado. Tente novamente.')
  const reload = () => db.loadAccount(user.id).then(setAccount).catch(fail)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setUser(s?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') setTimeout(changePassword, 0)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (user) { setAccount({ decks: [], reviews: [], sessions: [] }); reload() }
  }, [user?.id])
  useEffect(() => { document.body.classList.toggle('dark', dark) }, [dark])

  const name = user ? user.user_metadata?.display_name || user.email.split('@')[0] : demoName
  const initial = user ? name[0].toUpperCase() : 'H'
  const { decks } = account
  const stats = user ? db.buildStats(account, page === 'stats' ? days : 30) : db.DEMO_STATS
  const todayCount = account.reviews.filter(r => new Date(r.reviewed_at).toDateString() === new Date().toDateString()).length
  const today = new Date().toDateString()
  const done = plan.day === today ? plan.done : []
  const setPref = (k, v) => setPrefs({ ...prefs, [k]: v })
  const go = p => { setPage(p); window.scrollTo(0, 0) }

  async function submitAuth(signup, email, password) {
    if (!supabase) return setEntered(true)
    setMessage('')
    const { error } = signup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    if (error) setMessage(error.message)
    else if (signup) setMessage('Cadastro enviado. Confira seu e-mail.')
  }
  async function provider(p) {
    if (!supabase) return setMessage('Configure o Supabase para usar este login.')
    const { error } = await supabase.auth.signInWithOAuth({ provider: p, options: { redirectTo: window.location.origin } })
    if (error) setMessage(error.message)
  }
  async function forgot(email) {
    if (!supabase) return setMessage('Configure o Supabase para recuperar a senha.')
    if (!email) return setMessage('Digite seu e-mail e clique de novo.')
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
    setMessage(error ? error.message : 'Enviamos um link para o seu e-mail.')
  }
  async function changePassword() {
    if (!user && !supabase) return alert('Disponível após configurar o Supabase.')
    const password = prompt('Nova senha (mínimo 6 caracteres):')
    if (!password) return
    const { error } = await supabase.auth.updateUser({ password })
    alert(error ? error.message : 'Senha alterada.')
  }
  async function logout() {
    if (supabase) await supabase.auth.signOut()
    setUser(null); setEntered(false); setPage('home'); setAccount({ decks: db.DEMO_DECKS, reviews: [], sessions: [] })
  }
  async function saveName(value) {
    if (!user) return setDemoName(value)
    const { data, error } = await supabase.auth.updateUser({ data: { display_name: value } })
    if (error) fail(error); else setUser(data.user)
  }

  async function patchDeck(deck, field, value) {
    const column = { favorite: 'is_favorite', archived: 'is_archived', deleted: 'is_deleted' }[field]
    try {
      if (user) await db.updateDeck(deck.id, { [column]: value })
      setAccount(a => ({ ...a, decks: a.decks.map(d => d.id === deck.id ? { ...d, [field]: value } : d) }))
    } catch (e) { fail(e) }
  }
  async function addDeck(deckName, subject, rows = []) {
    if (user) { await db.createDeck(user.id, deckName, subject, rows); await reload() }
    else {
      const id = `local-${Date.now()}`
      const cards = rows.map((r, i) => ({ id: `${id}-${i}`, front: r.front, back: r.back }))
      setAccount(a => ({ ...a, decks: [...a.decks, { id, name: deckName, subject, color: db.COLORS[a.decks.length % 6], cards, count: cards.length, progress: 0 }] }))
    }
  }

  function readCsv(file) {
    if (!file) return
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const f = meta.fields || []
        const q = f.find(x => /pergunta|question|frente|front/i.test(x)) ?? f[f.length > 2 ? 1 : 0]
        const a = f.find(x => /resposta|answer|verso|back/i.test(x)) ?? f[f.length > 2 ? 2 : 1]
        const rows = data.map((r, i) => ({ id: `${Date.now()}-${i}`, front: r[q] || '', back: r[a] || '' })).filter(r => r.front.trim() || r.back.trim())
        setCsv({ name: file.name, rows })
      },
      error: () => alert('Não foi possível ler o CSV.'),
    })
  }
  async function importCsv() {
    setBusy(true)
    try {
      await addDeck(csv.name.replace(/\.csv$/i, ''), 'Outros', csv.rows.filter(r => r.front.trim() && r.back.trim()))
      setCsvOpen(false); setCsv(null); go('library')
    } catch (e) { fail(e) } finally { setBusy(false) }
  }

  function start(deck) {
    if (!deck.cards.length) return alert('Esse deck ainda não tem cartões. Importe um CSV.')
    log.current = { started: Date.now(), studied: 0, correct: 0, error: 0 }
    setSession(deck)
  }
  function rate(card, rating) {
    const l = log.current
    l.studied++; rating === 'again' ? l.error++ : l.correct++
    if (!user) return
    db.saveReview(user.id, card.id, rating).catch(fail)
  }
  async function closeSession() {
    const l = log.current
    setSession(null)
    if (!user || !l.studied) return
    try {
      await db.saveSession({ user_id: user.id, started_at: new Date(l.started).toISOString(), ended_at: new Date().toISOString(), duration_seconds: Math.round((Date.now() - l.started) / 1000), cards_studied: l.studied, correct_count: l.correct, error_count: l.error })
      await reload()
    } catch (e) { fail(e) }
  }
  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(decks, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'haru-backup.json' })
    a.click(); URL.revokeObjectURL(url)
  }

  if (!ready) return null
  if (!user && !entered) return <Login onSubmit={submitAuth} onProvider={provider} onForgot={forgot} message={message} demo={!supabase} />
  if (session) return <Session deck={session} onClose={closeSession} onRate={rate}
    onFavorite={(c, v) => user && db.favoriteCard(c.id, v).catch(fail)} onFlag={c => user && db.flagCard(user.id, c.id).catch(fail)} />
  if (csvOpen) return <CsvImport csv={csv} setCsv={setCsv} onFile={readCsv} onClose={() => { setCsvOpen(false); setCsv(null) }} onSave={importCsv} busy={busy} />

  return <div className="app">
    <TopBar {...{ page, go, initial, search, setSearch, searchOpen, setSearchOpen }} />
    <main>
      {page === 'home' && <HomeScreen name={name.split(' ')[0]} stats={stats} goal={prefs.goal} decks={decks.filter(d => !d.deleted && !d.archived)} done={done} toggle={id => setPlan({ day: today, done: done.includes(id) ? done.filter(x => x !== id) : [...done, id] })} go={go} />}
      {page === 'library' && <Library decks={decks} search={search} onStudy={d => { setSelected(d.id); go('study') }} onImport={() => setCsvOpen(true)} onNew={() => setNewOpen(true)} onPatch={patchDeck} />}
      {page === 'study' && <Study decks={decks} selected={selected} setSelected={setSelected} prefs={prefs} setPref={setPref} todayCount={todayCount} onStart={start} />}
      {page === 'stats' && <Stats stats={stats} days={days} setDays={setDays} />}
      {page === 'settings' && <SettingsScreen profile={{ name: user ? name : name === 'Lucas' ? 'Lucas Eduardo' : name, email: user?.email || 'lucas.eduardo@email.com' }} initial={initial} onSaveProfile={saveName} onPassword={changePassword} prefs={prefs} setPref={setPref} dark={dark} setDark={setDark} onExport={exportData} onLogout={logout} />}
    </main>
    {newOpen && <NewDeck onClose={() => setNewOpen(false)} onCreate={(n, s) => addDeck(n, s).then(() => setNewOpen(false)).catch(fail)} />}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
