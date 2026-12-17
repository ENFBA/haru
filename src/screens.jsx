import React, { useState } from 'react'
import {
  UserRound, Lock, Eye, EyeOff, Flame, Clock, Check, Plus, Heart, Archive, Trash2, Upload, Star, Flag,
  ArrowLeft, ArrowRight, X, Languages, Pencil, FileText, CircleCheck, Layers, CircleHelp, CalendarCheck,
  ClipboardList, Timer, Coffee, RefreshCw, Palette, BookOpen, Bell, Puzzle, DatabaseBackup, Info, Square, CheckSquare, ChartColumn,
} from 'lucide-react'
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, ResponsiveContainer } from 'recharts'
import { Hero, DeckCard, Flower, Logo, Ribbon } from './ui'
import { SUBJECTS } from './data'
import treehouse from './assets/treehouse.png'

// Login ----------------------------------------------------------------
export function Login({ onSubmit, onProvider, onForgot, message, demo }) {
  const [signup, setSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  return <div className="login-wrap"><div className="login">
    <div className="login-art" style={{ backgroundImage: `url(${treehouse})` }} />
    <div className="login-side">
      <Flower size={52} color="orange" className="corner c1" /><Flower size={46} color="pink" className="corner c2" />
      <Flower size={50} color="orange" className="corner c3" />
      <div className="login-brand"><Flower size={54} color="pink" /><Logo className="big" /></div>
      <h2>{signup ? 'Crie sua conta!' : 'Bem-vindo(a) de volta!'}</h2>
      <form onSubmit={e => { e.preventDefault(); onSubmit(signup, email, password) }}>
        <label className="field"><UserRound /><input type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} required={!demo} /></label>
        <label className="field"><Lock /><input type={show ? 'text' : 'password'} placeholder="Senha" minLength={demo ? undefined : 6} value={password} onChange={e => setPassword(e.target.value)} required={!demo} />
          <button type="button" className="bare" aria-label="Mostrar senha" onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</button></label>
        <button className="btn green block">{signup ? 'Criar conta' : 'Entrar'}</button>
      </form>
      <span className="or">Ou continue com</span>
      <div className="providers">
        <button className="btn light" onClick={() => onProvider('google')}><b className="g">G</b> Google</button>
        <button className="btn light" onClick={() => onProvider('apple')}> Apple</button>
      </div>
      <div className="login-links"><button className="bare" onClick={() => setSignup(!signup)}>{signup ? 'Já tenho conta' : 'Criar conta'}</button> · <button className="bare underline" onClick={() => onForgot(email)}>Esqueci minha senha</button></div>
      {message && <p className="notice">{message}</p>}
      {demo && <p className="demo-note">Modo demonstração: clique em Entrar.</p>}
    </div>
  </div></div>
}

// Início ----------------------------------------------------------------
export function HomeScreen({ name, stats, goal, decks, done, toggle, go }) {
  const plan = [...decks.slice(0, 3).map(d => [d.id, d.name]), ['review', 'Revisão']]
  const totalCards = decks.filter(d => !d.deleted && !d.archived).reduce((n, d) => n + d.count, 0)
  return <>
    <Hero title={`Olá, ${name}!`} sub="Bora estudar hoje?" />
    <div className="home-grid">
      <section className="card plan">
        <h3><Flower size={28} /> Plano de hoje <span className="sparkle">✦</span></h3>
        <p className="plan-intro">Pequenos passos, grandes conquistas.</p>
        {plan.map(([id, label]) => <button key={id} className="check" onClick={() => toggle(id)}>{done.includes(id) ? <CheckSquare /> : <Square />}{label}</button>)}
        <button className="btn light plan-action" onClick={() => go('study')}>Definir meta do dia <ArrowRight /></button>
        <Flower size={54} color="yellow" className="plan-flower" />
      </section>
      <section className="card stat-big"><h4><Clock className="ic-clock" /> Tempo estudado</h4><strong>{stats.today}</strong><p>Meta diária: {goal}h</p><div className="home-mini-bars">{[22,38,28,60,44,76,53].map((h,i)=><i key={i} style={{height:`${h}%`}} />)}</div></section>
      <section className="card stat-big streak"><h4><Flame className="ic-flame" /> Sequência</h4><strong>{stats.streak} dias</strong><p>consecutivos</p><div className="streak-dots">{['S','T','Q','Q','S','S','D'].map((d,i)=><span key={i}>{d}<b>{i < stats.weekDone ? '✿' : '·'}</b></span>)}</div></section>
      <section className="card week"><h4>Progresso da semana <span>✦</span></h4>
        <div>{[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} className={i < stats.weekDone ? (i < 3 ? 'hot' : 'ok') : ''} />)}<b>{stats.weekDone} de 7 dias</b></div>
      </section>
      <section className="card home-library"><h4><BookOpen/> Na sua biblioteca</h4><strong>{totalCards.toLocaleString('pt-BR')} <small>cartões</small></strong><p>Seus conhecimentos em um só lugar.</p><button className="bare" onClick={() => go('library')}>Abrir biblioteca <ArrowRight/></button><span className="home-books">▰<br/>▰<br/>▰</span></section>
    </div>
    <section className="home-shortcuts"><h3>Atalhos <span>✦</span></h3><div>
      <button onClick={() => go('library')}><Upload/><b>Importar CSV</b><small>Criar cartões em lote</small></button>
      <button onClick={() => go('study')}><BookOpen/><b>Revisão livre</b><small>Estude no seu ritmo</small></button>
      <button onClick={() => go('library')}><Flag/><b>Deck de erros</b><small>Reforce conteúdos</small></button>
      <button onClick={() => go('stats')}><ChartColumn/><b>Ver progresso</b><small>Acompanhe sua evolução</small></button>
    </div></section>
  </>
}

// Biblioteca --------------------------------------------------------------
export function Library({ decks, search, onStudy, onImport, onNew, onPatch }) {
  const [tab, setTab] = useState('mine')
  const [subject, setSubject] = useState('all')
  const alive = decks.filter(d => !d.deleted && !d.archived)
  const inTab = { mine: alive, fav: alive.filter(d => d.favorite), arch: decks.filter(d => d.archived && !d.deleted), trash: decks.filter(d => d.deleted) }[tab]
  const list = inTab.filter(d => (subject === 'all' || d.subject === subject) && d.name.toLowerCase().includes(search.toLowerCase()))
  const tabs = [['mine', 'Meus decks', Layers], ['fav', 'Favoritos', Heart], ['arch', 'Arquivados', Archive], ['trash', 'Lixeira', Trash2]]
  return <>
    <Hero title="Biblioteca" sub="Seus decks, cartões e revisões em um só lugar." />
    <div className="toolbar">
      <div className="tabs">{tabs.map(([id, label, Icon]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon />{label}</button>)}</div>
      <div className="tabs"><button className="outline" onClick={onImport}><Upload />Importar CSV</button><button className="btn orange" onClick={onNew}><Plus />Novo deck</button></div>
    </div>
    <div className="lib-grid">
      <aside className="card organize">
        <h3>Organização <button className="bare" aria-label="Novo deck" onClick={onNew}><Plus /></button></h3>
        {[['all', 'Todos os decks'], ...SUBJECTS.map(s => [s, s])].map(([id, label]) =>
          <button key={id} className={subject === id ? 'row active' : 'row'} onClick={() => setSubject(id)}><i />{label}<b>{id === 'all' ? alive.length : alive.filter(d => d.subject === id).length}</b></button>)}
        <h3>Etiquetas</h3>
        <div className="chips"><span>Revisão</span><span>Prioritário</span><span>Erros</span><span>Teoria</span></div>
      </aside>
      <div className="deck-grid">
        {list.map(d => <DeckCard key={d.id} deck={d} onClick={() => !d.deleted && onStudy(d)}>
          <div className="deck-tools">
            {!d.deleted && <button aria-label="Favoritar" onClick={() => onPatch(d, 'favorite', !d.favorite)}><Star fill={d.favorite ? '#ffb300' : 'none'} /></button>}
            {!d.deleted && <button aria-label={d.archived ? 'Desarquivar' : 'Arquivar'} onClick={() => onPatch(d, 'archived', !d.archived)}><Archive /></button>}
            <button aria-label={d.deleted ? 'Restaurar' : 'Excluir'} onClick={() => onPatch(d, 'deleted', !d.deleted)}>{d.deleted ? <RefreshCw /> : <Trash2 />}</button>
          </div>
        </DeckCard>)}
        {tab === 'mine' && <button className="new-deck" onClick={onNew}><Plus />Criar novo deck</button>}
        {tab !== 'mine' && !list.length && <p className="empty">Nada por aqui ainda.</p>}
      </div>
    </div>
  </>
}

// Estudar ------------------------------------------------------------------
export function Study({ decks, selected, setSelected, prefs, setPref, todayCount, onStart }) {
  const [mode, setMode] = useState('Flashcards')
  const [tab, setTab] = useState('Recentes')
  const alive = decks.filter(d => !d.deleted && !d.archived)
  const list = tab === 'Favoritos' ? alive.filter(d => d.favorite) : tab === 'Recentes' ? alive.slice(0, 6) : alive
  const deck = alive.find(d => d.id === selected) || alive[0]
  const modes = [['Flashcards', Layers], ['Questões', CircleHelp], ['Revisão programada', CalendarCheck], ['Simulado', ClipboardList]]
  const selects = [['time', 'Tempo de estudo', Timer, ['15 min', '25 min', '45 min', '60 min']], ['pause', 'Pausas', Coffee, ['5 min', '10 min', '15 min']], ['cycles', 'Ciclos', RefreshCw, ['1', '2', '3', '4', '5', '6']]]
  return <>
    <Hero title="Estudar" sub="Revise, pratique e evolua com foco." />
    <div className="study-grid">
      <aside className="card side">
        <h3>Modo de estudo</h3>
        {modes.map(([m, Icon]) => <button key={m} className={mode === m ? 'row active' : 'row'} onClick={() => setMode(m)}><Icon />{m}</button>)}
        <h3>Configurar sessão</h3>
        {selects.map(([k, label, Icon, options]) => <label key={k} className="select-row"><Icon />{label}<select value={prefs[k]} onChange={e => setPref(k, e.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>)}
        <button className="btn green block" disabled={mode !== 'Flashcards' || !deck?.cards.length} onClick={() => onStart(deck)}>Começar sessão</button>
        {mode !== 'Flashcards' && <p className="demo-note">{mode}: em breve.</p>}
      </aside>
      <div className="study-main">
        <div className="study-top">
          <div className="banner"><div><h2>{mode}</h2><p>Estude seus decks com<br />repetição espaçada.</p></div><div className="fan"><span><Flower size={46} /></span><span><Flower size={46} /></span></div></div>
          <div className="card today"><h4>Seu progresso de hoje</h4><b>{todayCount} de 100 cartões</b><span className="bar"><i style={{ width: `${Math.min(todayCount, 100)}%` }} /></span><em>{Math.min(todayCount, 100)}%</em></div>
        </div>
        <div className="toolbar"><h3>Escolha um deck para estudar</h3><div className="tabs small">{['Recentes', 'Favoritos', 'Todos'].map(t => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}</div></div>
        <div className="deck-grid">{list.map(d => <DeckCard key={d.id} deck={d} selected={deck?.id === d.id} onClick={() => setSelected(d.id)} />)}</div>
      </div>
    </div>
  </>
}

// Sessão de flashcards -----------------------------------------------------
export function Session({ deck, onClose, onRate, onFavorite, onFlag }) {
  const [i, setI] = useState(0)
  const [answer, setAnswer] = useState(false)
  const [marks, setMarks] = useState({})
  const card = deck.cards[i]
  const mark = marks[card?.id] || { star: !!card?.is_favorite, flag: false }
  const move = n => { setI(Math.max(0, Math.min(deck.cards.length, n))); setAnswer(false) }
  const set = patch => setMarks({ ...marks, [card.id]: { ...mark, ...patch } })
  return <div className="focus"><div className="focus-card">
    <Ribbon className="right" />
    <header><button className="icon-btn" aria-label="Fechar" onClick={onClose}><X /></button><h2>{deck.name}</h2><span>{Math.min(i + 1, deck.cards.length)} / {deck.cards.length}</span></header>
    <span className="bar thin"><i style={{ width: `${(i / deck.cards.length) * 100}%` }} /></span>
    {!card ? <div className="flash done"><h3>Sessão concluída!</h3><button className="btn green" onClick={onClose}>Voltar</button></div> : <>
      <div className="flash-row">
        <button className="round" aria-label="Anterior" onClick={() => move(i - 1)}><ArrowLeft /></button>
        <div className="flash">
          <Flower size={60} color="yellow" className="f1" /><Flower size={66} className="f2" />
          <span className="pill">{answer ? 'Resposta' : 'Pergunta'}</span>
          <h3>{answer ? card.back : card.front}</h3>
        </div>
        <button className="round" aria-label="Próximo" onClick={() => move(i + 1)}><ArrowRight /></button>
      </div>
      <footer>
        <a className="btn light" target="_blank" rel="noreferrer" href={`https://translate.google.com/?sl=auto&tl=en&text=${encodeURIComponent(answer ? card.back : card.front)}`}><Languages />Tradução?</a>
        {!answer ? <button className="btn green wide" onClick={() => setAnswer(true)}><Eye />Ver resposta</button> :
          <div className="ratings">{[['again', 'Errei'], ['hard', 'Difícil'], ['good', 'Bom'], ['easy', 'Fácil']].map(([r, label]) => <button key={r} className={r} onClick={() => { onRate(card, r); move(i + 1) }}>{label}</button>)}</div>}
        <div>
          <button className="icon-btn" aria-label="Favoritar cartão" onClick={() => { set({ star: !mark.star }); onFavorite(card, !mark.star) }}><Star fill={mark.star ? '#ffb300' : 'none'} /></button>
          <button className="icon-btn flag" aria-label="Marcar para revisar" onClick={() => { set({ flag: true }); onFlag(card) }}><Flag fill={mark.flag ? '#e8481c' : 'none'} /></button>
        </div>
      </footer>
    </>}
  </div></div>
}

// Importar CSV --------------------------------------------------------------
export function CsvImport({ csv, setCsv, onFile, onClose, onSave, busy }) {
  const [editing, setEditing] = useState(null)
  const [picked, setPicked] = useState([])
  const rows = csv?.rows || []
  const update = (id, k, v) => setCsv({ ...csv, rows: rows.map(r => r.id === id ? { ...r, [k]: v } : r) })
  const remove = ids => { setCsv({ ...csv, rows: rows.filter(r => !ids.includes(r.id)) }); setPicked([]) }
  const valid = rows.filter(r => r.front.trim() && r.back.trim()).length
  return <div className="focus"><div className="focus-card csv">
    <Ribbon className="right" />
    <header><Upload className="big-ic" /><div><h2>Importar CSV</h2><p>Envie um arquivo CSV com seus cartões.</p></div><button className="icon-btn" aria-label="Fechar" onClick={onClose}><X /></button></header>
    <div className="file card"><FileText className="big-ic" />
      <div><b>{csv?.name || 'Nenhum arquivo escolhido'}</b><small>{csv ? `${rows.length} linhas encontradas` : 'Colunas: Nº, Pergunta, Resposta'}</small></div>
      {csv && <CircleCheck className="ok-ic" />}
      <label className="btn light">{csv ? 'Trocar arquivo' : 'Escolher arquivo'}<input hidden type="file" accept=".csv,text/csv" onChange={e => { onFile(e.target.files?.[0]); e.target.value = '' }} /></label>
    </div>
    {csv && <>
      <h4>Pré-visualizar e editar cartões</h4>
      <div className="table"><table>
        <thead><tr><th></th><th>#</th><th>Pergunta</th><th>Resposta</th><th>Ações</th></tr></thead>
        <tbody>{rows.map((r, n) => <tr key={r.id}>
          <td><input type="checkbox" aria-label="Selecionar" checked={picked.includes(r.id)} onChange={e => setPicked(e.target.checked ? [...picked, r.id] : picked.filter(x => x !== r.id))} /></td>
          <td>{n + 1}</td>
          {['front', 'back'].map(k => <td key={k}>{editing === r.id ? <textarea value={r[k]} onChange={e => update(r.id, k, e.target.value)} /> : <span className="clip">{r[k]}</span>}</td>)}
          <td className="acts"><button aria-label="Editar" onClick={() => setEditing(editing === r.id ? null : r.id)}>{editing === r.id ? <Check /> : <Pencil />}</button><button aria-label="Excluir" onClick={() => remove([r.id])}><Trash2 /></button></td>
        </tr>)}</tbody>
      </table></div>
    </>}
    <footer>
      <button className="btn light" onClick={onClose}><ArrowLeft />Voltar</button>
      <span />
      <button className="btn light" disabled={!picked.length} onClick={() => remove(picked)}><Trash2 />Excluir selecionados</button>
      <button className="btn green" disabled={!valid || busy} onClick={onSave}><Upload />{busy ? 'Importando...' : `Importar ${valid} cartões`}</button>
    </footer>
  </div></div>
}

export function NewDeck({ onClose, onCreate }) {
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('Odontologia')
  return <div className="focus overlay"><form className="focus-card mini" onSubmit={e => { e.preventDefault(); if (name.trim()) onCreate(name.trim(), subject) }}>
    <h2>Novo deck</h2>
    <label className="field"><input autoFocus placeholder="Nome do deck" value={name} onChange={e => setName(e.target.value)} required /></label>
    <label className="field"><select value={subject} onChange={e => setSubject(e.target.value)}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select></label>
    <footer><button type="button" className="btn light" onClick={onClose}>Cancelar</button><button className="btn green">Criar</button></footer>
  </form></div>
}

// Estatísticas ---------------------------------------------------------------
const PIE = ['#6f8a14', '#ffb81f', '#f4647c', '#f8702a', '#a5521f']
export function Stats({ stats, days, setDays }) {
  const boxes = [[Clock, 'Tempo total', stats.total], [Layers, 'Cartões estudados', stats.studied], [CircleCheck, 'Acertos', `${stats.hits}%`], [Flame, 'Erros', `${stats.errors}%`]]
  const tick = { fontSize: 11, fill: '#5c1d0c' }
  return <>
    <Hero title="Estatísticas" sub="Acompanhe sua evolução e desempenho." />
    <label className="period">Período: <select value={days} onChange={e => setDays(+e.target.value)}><option value={7}>Últimos 7 dias</option><option value={30}>Últimos 30 dias</option><option value={365}>Último ano</option></select></label>
    <div className="boxes">{boxes.map(([Icon, label, value], i) => <div key={label} className="card box"><Icon className={`b${i}`} /><div><h4>{label}</h4><strong>{value}</strong></div></div>)}</div>
    <div className="charts">
      <div className="card"><h4>Tempo de estudo</h4><ResponsiveContainer height={190}><LineChart data={stats.time} margin={{ left: -6, right: 14, top: 8 }}><XAxis dataKey="d" tick={{ ...tick, fontSize: 10 }} interval={0} /><YAxis tick={tick} tickFormatter={v => `${+v.toFixed(1)}h`} width={46} /><Line dataKey="h" stroke="#6f8a14" strokeWidth={2.5} dot={{ r: 3, fill: '#6f8a14' }} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>
      <div className="card"><h4>Estudo por matéria</h4>{stats.subjects.length ? <div className="pie">
        <PieChart width={140} height={160}><Pie data={stats.subjects} dataKey="value" innerRadius={38} outerRadius={66} isAnimationActive={false}>{stats.subjects.map((s, i) => <Cell key={s.name} fill={PIE[i % 5]} />)}</Pie></PieChart>
        <ul>{stats.subjects.map((s, i) => <li key={s.name}><i style={{ background: PIE[i % 5] }} />{s.name}<b>{s.value}%</b></li>)}</ul></div> : <p className="empty">Sem revisões no período.</p>}</div>
      <div className="card"><h4>Evolução de acertos</h4><ResponsiveContainer height={190}><BarChart data={stats.accuracy} margin={{ top: 8 }}><YAxis hide domain={[0, 100]} /><Bar dataKey="v" radius={[4, 4, 0, 0]} isAnimationActive={false}>{stats.accuracy.map((x, i) => <Cell key={i} fill={['#6f8a14', '#6f8a14', '#7c9416', '#8f9a18', '#ffb81f', '#fb9a20', '#f4642a'][i]} />)}</Bar></BarChart></ResponsiveContainer></div>
    </div>
  </>
}

// Configurações ---------------------------------------------------------------
export function SettingsScreen({ profile, onSaveProfile, onPassword, prefs, setPref, dark, setDark, onExport, onLogout, initial }) {
  const [section, setSection] = useState('Perfil')
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.name)
  const items = [['Perfil', UserRound], ['Aparência', Palette], ['Estudos', BookOpen], ['Notificações', Bell], ['Integrações', Puzzle], ['Backup e dados', DatabaseBackup], ['Sobre', Info]]
  return <>
    <Hero title="Configurações" sub="Personalize o Haru do seu jeito." />
    <div className="set-grid">
      <aside className="card side">{items.map(([label, Icon]) => <button key={label} className={section === label ? 'row active' : 'row'} onClick={() => setSection(label)}><Icon />{label}</button>)}</aside>
      <section className="card set-panel">
        <h3>{section}</h3>
        {section === 'Perfil' && <>
          <div className="profile"><span className="avatar large">{initial}</span><div><b>{profile.name}</b><small>{profile.email}</small></div>
            <button className="btn light" onClick={() => { if (editing) onSaveProfile(name.trim() || profile.name); setEditing(!editing) }}>{editing ? 'Salvar' : 'Editar perfil'}</button></div>
          <label className="line">Nome<input value={editing ? name : profile.name} readOnly={!editing} onChange={e => setName(e.target.value)} /></label>
          <label className="line">E-mail<input value={profile.email} readOnly /></label>
          <label className="line">Alterar senha<span className="pass"><input type="password" value="•••••••••" readOnly /><button className="bare" aria-label="Alterar senha" onClick={onPassword}><Pencil /></button></span></label>
          <button className="bare underline logout" onClick={onLogout}>Sair da conta</button>
        </>}
        {section === 'Aparência' && <label className="line">Tema<select value={dark ? 'dark' : 'light'} onChange={e => setDark(e.target.value === 'dark')}><option value="light">Claro</option><option value="dark">Escuro</option></select></label>}
        {section === 'Estudos' && <label className="line">Meta diária (horas)<input type="number" min="1" max="12" value={prefs.goal} onChange={e => setPref('goal', +e.target.value)} /></label>}
        {(section === 'Notificações' || section === 'Integrações') && <p>Em breve.</p>}
        {section === 'Backup e dados' && <><p>Baixe uma cópia dos seus decks e cartões.</p><button className="btn green" onClick={onExport}>Baixar backup (.json)</button></>}
        {section === 'Sobre' && <p>Haru: seu cantinho de estudos.</p>}
      </section>
    </div>
  </>
}
