import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Papa from 'papaparse'
import {
  Home, Layers, BookOpen, ChartNoAxesColumnIncreasing, Settings, Search,
  Bell, ChevronRight, Flower2, Clock3, Flame, Upload, Plus, Star, Trash2,
  Pencil, X, Check, Play, Target, Menu, LogOut, Eye, EyeOff, FileSpreadsheet,
  RotateCcw, Bookmark, Sparkles, ArrowLeft, ArrowRight, Sun, Moon
} from 'lucide-react'
import { supabase } from './supabase'
import './style.css'

const NAV = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'library', label: 'Biblioteca', icon: Layers },
  { id: 'study', label: 'Estudar', icon: BookOpen },
  { id: 'stats', label: 'Estatísticas', icon: ChartNoAxesColumnIncreasing },
  { id: 'settings', label: 'Configurações', icon: Settings },
]

const initialDecks = [
  { id: 'd1', name: 'Dentística', subject: 'Odontologia', count: 248, progress: 72, color: 'peach', favorite: true },
  { id: 'd2', name: 'Endodontia', subject: 'Odontologia', count: 186, progress: 54, color: 'green', favorite: false },
  { id: 'd3', name: 'Prótese', subject: 'Odontologia', count: 320, progress: 39, color: 'yellow', favorite: true },
  { id: 'd4', name: 'Legislação do SUS', subject: 'Concursos', count: 412, progress: 47, color: 'pink', favorite: false },
  { id: 'd5', name: 'Matemática (ENEM)', subject: 'ENEM', count: 301, progress: 49, color: 'lavender', favorite: false },
  { id: 'd6', name: 'Português', subject: 'Concursos', count: 210, progress: 63, color: 'mint', favorite: false },
]

function App() {
  const [page, setPage] = useState('home')
  const [decks, setDecks] = useState(initialDecks)
  const [activeDeck, setActiveDeck] = useState(initialDecks[0])
  const [filter, setFilter] = useState('Todos')
  const [query, setQuery] = useState('')
  const [csvRows, setCsvRows] = useState([])
  const [csvName, setCsvName] = useState('')
  const [csvOpen, setCsvOpen] = useState(false)
  const [selectedMode, setSelectedMode] = useState('Flashcards')
  const [sessionTime, setSessionTime] = useState('25 min')
  const [breakTime, setBreakTime] = useState('5 min')
  const [cycles, setCycles] = useState('4')
  const [user, setUser] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [dark, setDark] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [studyStarted, setStudyStarted] = useState(false)
  const [showAnswer, setShowAnswer] = useState(false)
  const [cardIndex, setCardIndex] = useState(0)
  const [cards, setCards] = useState([
    { front: 'Qual a principal indicação da resina composta?', back: 'Restaurações estéticas diretas, especialmente em dentes anteriores e posteriores.' },
    { front: 'O que é smear layer?', back: 'Camada de resíduos orgânicos e inorgânicos formada sobre a dentina durante a instrumentação.' }
  ])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
    return () => listener.subscription.unsubscribe()
  }, [])

  const visibleDecks = useMemo(() => decks.filter(d => {
    const matches = `${d.name} ${d.subject}`.toLowerCase().includes(query.toLowerCase())
    return matches && (filter === 'Todos' || (filter === 'Favoritos' && d.favorite) || (filter === 'Recentes' && ['d1','d2','d3'].includes(d.id)))
  }), [decks, filter, query])

  async function handleAuth(e) {
    e.preventDefault()
    setAuthMessage('')
    if (!supabase) {
      setAuthMessage('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env para ativar o login.')
      return
    }
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    if (result.error) setAuthMessage(result.error.message)
    else {
      setUser(result.data.user)
      setAuthMessage(authMode === 'signup' ? 'Cadastro enviado. Confira seu e-mail se a confirmação estiver ativada.' : 'Login realizado.')
      if (authMode === 'login') setAuthOpen(false)
    }
  }

  async function logout() {
    if (supabase) await supabase.auth.signOut()
    setUser(null)
  }

  function importCSV(file) {
    if (!file) return
    setCsvName(file.name)
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const fields = meta.fields || []
        const questionKey = fields.find(f => /pergunta|question|frente/i.test(f)) || fields[1]
        const answerKey = fields.find(f => /resposta|answer|verso/i.test(f)) || fields[2]
        setCsvRows(data.map((row, i) => ({
          id: `${i}-${Date.now()}`, number: row['Nº'] || row['No'] || i + 1,
          front: row[questionKey] || '', back: row[answerKey] || '', keep: true
        })).filter(r => r.front.trim() || r.back.trim()))
        setCsvOpen(true)
      },
      error: () => alert('Não foi possível ler o CSV. Confira o arquivo e tente novamente.')
    })
  }

  function updateCsvRow(id, key, value) {
    setCsvRows(rows => rows.map(r => r.id === id ? { ...r, [key]: value } : r))
  }

  async function saveImportedCards() {
    const kept = csvRows.filter(r => r.keep && r.front.trim() && r.back.trim())
    if (!kept.length) return alert('Mantenha pelo menos um cartão com pergunta e resposta.')
    if (supabase && user) {
      const { data: deck, error: deckError } = await supabase.from('decks').insert({ user_id: user.id, name: 'Importados', subject: 'Importação CSV' }).select().single()
      if (deckError) return alert(deckError.message)
      const { data: inserted, error } = await supabase.from('cards').insert(kept.map(r => ({ user_id: user.id, front: r.front, back: r.back }))).select()
      if (error) return alert(error.message)
      if (inserted?.length) await supabase.from('deck_cards').insert(inserted.map(c => ({ deck_id: deck.id, card_id: c.id, user_id: user.id })))
    } else {
      setCards(prev => [...prev, ...kept.map(r => ({ front: r.front, back: r.back }))])
      setDecks(prev => [{ id: `local-${Date.now()}`, name: csvName.replace(/\.csv$/i, ''), subject: 'Importação CSV', count: kept.length, progress: 0, color: 'peach', favorite: false }, ...prev])
    }
    setCsvOpen(false)
    setCsvRows([])
    alert(`${kept.length} cartões mantidos. ${supabase && user ? 'Salvos na sua conta.' : 'Prévia salva nesta sessão. Configure o Supabase e entre para persistir na nuvem.'}`)
  }

  function startStudy(deck) {
    if (deck) setActiveDeck(deck)
    setStudyStarted(true)
    setShowAnswer(false)
    setCardIndex(0)
  }

  const currentCard = cards[cardIndex % cards.length]

  return <div className={dark ? 'app dark' : 'app'}>
    <header className="topbar">
      <button className="brand" onClick={() => setPage('home')}><span className="brand-flower">✿</span><span>haru<span className="brand-dot">.</span></span></button>
      <button className="mobile-menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu size={20}/></button>
      <nav className={mobileMenu ? 'nav open' : 'nav'}>
        {NAV.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'nav-link active' : 'nav-link'} onClick={() => { setPage(id); setMobileMenu(false) }}><Icon size={15}/>{label}</button>)}
      </nav>
      <div className="top-actions">
        <label className="search"><Search size={15}/><input placeholder="Buscar no Haru..." value={query} onChange={e => setQuery(e.target.value)}/></label>
        <button className="round-action" onClick={() => setDark(!dark)} aria-label="Alternar tema">{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
        <button className="avatar" onClick={() => setAuthOpen(true)}>{user?.email?.[0]?.toUpperCase() || 'H'}</button>
      </div>
    </header>

    <main className="content">
      {page === 'home' && <HomePage setPage={setPage} decks={decks}/>}
      {page === 'library' && <LibraryPage decks={visibleDecks} filter={filter} setFilter={setFilter} setCsvOpen={setCsvOpen} setActiveDeck={setActiveDeck} setPage={setPage} query={query}/>}
      {page === 'study' && <StudyPage decks={decks} activeDeck={activeDeck} setActiveDeck={setActiveDeck} selectedMode={selectedMode} setSelectedMode={setSelectedMode} sessionTime={sessionTime} setSessionTime={setSessionTime} breakTime={breakTime} setBreakTime={setBreakTime} cycles={cycles} setCycles={setCycles} startStudy={startStudy} studyStarted={studyStarted} setStudyStarted={setStudyStarted} currentCard={currentCard} showAnswer={showAnswer} setShowAnswer={setShowAnswer} cardIndex={cardIndex} setCardIndex={setCardIndex}/>}
      {page === 'stats' && <StatsPage decks={decks}/>}
      {page === 'settings' && <SettingsPage user={user} dark={dark} setDark={setDark} onAuth={() => setAuthOpen(true)} onLogout={logout}/>}
    </main>

    {csvOpen && <CsvModal rows={csvRows} fileName={csvName} onClose={() => setCsvOpen(false)} onImport={importCSV} onUpdate={updateCsvRow} onSave={saveImportedCards} onRows={setCsvRows}/>}
    {authOpen && <AuthModal mode={authMode} setMode={setAuthMode} email={email} setEmail={setEmail} password={password} setPassword={setPassword} message={authMessage} onSubmit={handleAuth} onClose={() => setAuthOpen(false)} user={user} onLogout={logout}/>}
  </div>
}

function HomePage({ setPage, decks }) {
  const totalCards = decks.reduce((n, d) => n + d.count, 0)
  return <div className="page home">
    <div className="home-ribbon" aria-hidden="true"><span className="rainbow rainbow-left"></span><span className="rainbow rainbow-right"></span><span className="ribbon-flower">✿</span><span className="ribbon-star">✦</span></div>
    <div className="page-heading home-heading">
      <div><span className="eyebrow">QUARTA-FEIRA, 17 DE DEZEMBRO · SEU ESPAÇO</span><h1>Bom dia, estudante <span className="flower-inline">✳</span></h1><p>Um novo dia, mais uma chance de evoluir. 🌼</p></div>
      <div className="home-heading-art"><span className="postcard">🌄<small>um dia de cada vez</small></span><button className="primary-btn" onClick={() => setPage('study')}><BookOpen size={17}/> Começar a estudar <ArrowRight size={16}/></button></div>
    </div>
    <div className="home-feature-grid">
      <section className="panel focus-card">
        <div className="panel-label">SEU FOCO DE HOJE <span>✦</span></div>
        <div className="focus-copy"><h2>Pequenos passos,<br/>grandes conquistas.</h2><p>Escolha um deck e comece no seu ritmo.</p><button className="outline-btn" onClick={() => setPage('study')}>Iniciar sessão <ChevronRight size={15}/></button></div>
        <div className="flower-orbit" aria-hidden="true"><span className="orbit-line"></span><span className="orbit-flower">✿</span><i>✦</i></div>
        <div className="focus-foot"><span><i></i> Pronta para começar</span><small>01 / 01</small></div>
        <span className="focus-note">you got this!</span>
      </section>
      <section className="panel streak-card">
        <div className="panel-label">SUA CONSTÂNCIA <span>✦</span></div><strong>0 <small>dias</small></strong><p>Sua sequência de estudos começa com uma sessão.</p>
        <div className="week-row">{['S','T','Q','Q','S','S','D'].map((d,i)=><span key={i}>{d}<b>·</b></span>)}</div>
        <span className="streak-flower">✿</span>
      </section>
    </div>
    <div className="home-metrics-grid">
      <section className="panel metric time-card"><span className="metric-icon"><Clock3/></span><span className="eyebrow">TEMPO DE ESTUDO</span><strong>0 <small>min</small></strong><p>Todo minuto dedicado conta.</p><div className="mini-bars">{[18,34,52,29,72,43,58].map((n,i)=><i key={i} style={{height:`${n}%`}}/>)}</div><span className="metric-foot">SEU RITMO, SEM PRESSA</span></section>
      <section className="panel metric library-card"><span className="metric-icon"><Layers/></span><span className="eyebrow">NA SUA BIBLIOTECA</span><strong>{totalCards.toLocaleString('pt-BR')} <small>cartões</small></strong><p>Suas ideias e revisões em um só lugar.</p><button className="text-btn" onClick={() => setPage('library')}>Abrir biblioteca <ChevronRight size={14}/></button><span className="book-stack" aria-hidden="true">▰<br/>▰<br/>▰</span></section>
      <section className="panel metric general-progress"><span className="metric-icon"><Target/></span><span className="eyebrow">PROGRESSO GERAL</span><div className="progress-ring"><b>0%</b></div><div className="progress-legend"><span><i className="dot peach-dot"/>Estudados <b>0</b></span><span><i className="dot yellow-dot"/>Revisões <b>0</b></span><span><i className="dot green-dot"/>Acertos <b>0</b></span><span><i className="dot pink-dot"/>Erros <b>0</b></span></div></section>
    </div>
    <div className="shortcut-band"><div className="shortcut-title">Atalhos <span>✦</span></div><div className="shortcut-grid">
      <Shortcut color="peach" icon={<Upload/>} title="Importar CSV" desc="Criar cartões em lote" onClick={() => setPage('library')}/>
      <Shortcut color="green" icon={<BookOpen/>} title="Revisão livre" desc="Estude no seu ritmo" onClick={() => setPage('study')}/>
      <Shortcut color="pink" icon={<Target/>} title="Deck de erros" desc="Reforce conteúdos" onClick={() => setPage('library')}/>
      <Shortcut color="yellow" icon={<ChartNoAxesColumnIncreasing/>} title="Ver progresso" desc="Acompanhe sua evolução" onClick={() => setPage('stats')}/>
    </div></div>
  </div>
}
function Shortcut({ color, icon, title, desc, onClick }) {
  return <button className={`shortcut ${color}`} onClick={onClick}><span className="shortcut-icon">{icon}</span><span><b>{title}</b><small>{desc}</small></span><ChevronRight size={16}/></button>
}

function LibraryPage({ decks, filter, setFilter, setCsvOpen, setActiveDeck, setPage, query }) {
  const filters = ['Recentes', 'Favoritos', 'Todos']
  return <div className="page library-page">
    <div className="page-heading library-heading"><div><span className="eyebrow">SEU ACERVO DE APRENDIZADO</span><h1>✿ Biblioteca</h1><p>Seus decks, cartões e revisões em um só lugar.</p></div><div className="heading-actions"><button className="outline-btn" onClick={() => setFilter('Favoritos')}><Star size={14}/> Favoritos</button><button className="outline-btn" onClick={() => setCsvOpen(true)}><Upload size={15}/> Importar CSV</button><button className="primary-btn" onClick={() => alert('Criação de decks será conectada ao banco na próxima etapa.')}><Plus size={16}/> Novo deck</button></div></div>
    <div className="library-layout">
      <aside className="library-organize panel"><h3>Organização <span>＋</span></h3>{[['Todos os decks',decks.length],['Odontologia',3],['Concursos',2],['ENEM',1],['Outros',0]].map(([label,n],i)=><button key={label} className={i===0?'organize-active':''} onClick={()=>setFilter('Todos')}><i className={`organize-dot od-${i}`}/>{label}<b>{n}</b></button>)}<h3 className="tag-heading">Etiquetas</h3><div className="tag-cloud"><span>Revisão</span><span>Prioritário</span><span>Erros</span><span>Teoria</span></div></aside>
      <div className="library-main"><div className="library-toolbar"><div className="filter-tabs">{filters.map(f=><button key={f} className={filter===f?'selected':''} onClick={()=>setFilter(f)}>{f==='Favoritos'&&<Star size={13}/>} {f}</button>)}</div><span>{decks.length} decks encontrados</span></div>
      {decks.length ? <div className="deck-grid">{decks.map((d,i)=><button key={d.id} className={`deck-card ${d.color}`} onClick={()=>{setActiveDeck(d);setPage('study')}}><div className="deck-top"><span className="deck-subject">{d.subject}</span><span className="deck-flower">{['✿','✺','✽'][i%3]}</span></div><h3>{d.name}</h3><div className="deck-meta">{d.count} cartões <span>{d.progress}%</span></div><div className="deck-progress"><i style={{width:`${d.progress}%`}}/></div><div className="deck-bottom"><span>Continuar estudando</span><ArrowRight size={15}/></div></button>)}</div> : <div className="empty-state"><Flower2 size={38}/><h2>Nenhum deck encontrado</h2><p>Tente outro filtro ou importe seus flashcards em CSV.</p></div>}
      <div className="library-import"><div className="import-icon"><FileSpreadsheet/></div><div><b>Seus cartões começam aqui</b><p>Importe um CSV com as colunas Nº, Pergunta e Resposta.</p></div><button className="outline-btn" onClick={() => setCsvOpen(true)}>Selecionar CSV <Upload size={14}/></button></div></div>
    </div>
  </div>
}
function StudyPage(props) {
  const { decks, activeDeck, setActiveDeck, selectedMode, setSelectedMode, sessionTime, setSessionTime, breakTime, setBreakTime, cycles, setCycles, startStudy, studyStarted, setStudyStarted, currentCard, showAnswer, setShowAnswer, cardIndex, setCardIndex } = props
  const modes = [{name:'Flashcards',desc:'Estude com repetição espaçada',icon:BookOpen},{name:'Questões',desc:'Pratique com perguntas',icon:Target},{name:'Revisão programada',desc:'Revise no momento ideal',icon:RotateCcw},{name:'Simulado',desc:'Teste seus conhecimentos',icon:ChartNoAxesColumnIncreasing}]
  if (studyStarted) return <div className="page study-session">
    <div className="session-top"><button className="outline-btn" onClick={()=>setStudyStarted(false)}><ArrowLeft size={15}/> Voltar</button><span>{activeDeck.name}</span><span>{cardIndex+1} / {Math.max(2,activeDeck.count)}</span></div>
    <div className="flashcard"><div className="flashcard-deco">✿</div><span className="eyebrow">{showAnswer?'RESPOSTA':'PERGUNTA'}</span><h2>{showAnswer?currentCard.back:currentCard.front}</h2><div className="flashcard-bottom">{!showAnswer?<button className="primary-btn" onClick={()=>setShowAnswer(true)}>Ver resposta <Eye size={16}/></button>:<div className="rating-row">{['Errei','Difícil','Bom','Fácil'].map((v,i)=><button key={v} className={`rate rate-${i}`} onClick={()=>{setCardIndex(n=>n+1);setShowAnswer(false)}}>{v}</button>)}</div>}</div></div>
  </div>
  return <div className="page study-page">
    <div className="page-heading"><div><span className="eyebrow">SEU CANTINHO DE APRENDIZADO</span><h1>✿ Estudar</h1><p>Revise, pratique e evolua com foco. 🌼</p></div></div>
    <div className="study-layout">
      <aside className="panel study-config">
        <div className="panel-label">✿ MODO DE ESTUDO</div>
        {modes.map(({name,desc,icon:Icon})=><button key={name} className={selectedMode===name?'mode-option active':'mode-option'} onClick={()=>setSelectedMode(name)}><Icon size={16}/><span><b>{name}</b><small>{desc}</small></span><i/></button>)}
        <div className="config-divider"/>
        <div className="panel-label">✿ CONFIGURAR SESSÃO</div>
        <label className="select-row">Tempo de estudo <select value={sessionTime} onChange={e=>setSessionTime(e.target.value)}>{['15 min','20 min','25 min','30 min','45 min','60 min'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="select-row">Pausas <select value={breakTime} onChange={e=>setBreakTime(e.target.value)}>{['5 min','10 min','15 min'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="select-row">Ciclos <select value={cycles} onChange={e=>setCycles(e.target.value)}>{['1','2','3','4','5','6'].map(v=><option key={v}>{v}</option>)}</select></label>
        <button className="primary-btn full" onClick={()=>startStudy(activeDeck)}>Começar sessão <Play size={15}/></button>
      </aside>
      <div className="study-main">
        <div className="study-banner"><div><span className="eyebrow">SEU MOMENTO DE APRENDER</span><h2>Flashcards</h2><p>Estude seus decks com repetição espaçada.</p></div><div className="stacked-cards"><span>✿</span><span>✿</span></div></div>
        <div className="today-progress panel"><div><span className="panel-label">✿ SEU PROGRESSO DE HOJE</span><b>0 de 100 cartões</b><small>0%</small></div><div className="deck-progress"><i style={{width:'0%'}}/></div></div>
        <div className="deck-heading"><h2>✿ Escolha um deck para estudar</h2><span>{decks.length} disponíveis</span></div>
        <div className="study-deck-grid">{decks.map(d=><button key={d.id} className={`study-deck ${d.color} ${activeDeck.id===d.id?'chosen':''}`} onClick={()=>setActiveDeck(d)}><div className="deck-top"><span>{d.subject}</span><span>•••</span></div><h3>{d.name}</h3><div className="deck-meta">{d.count} cartões <b>{d.progress}%</b></div><div className="deck-progress"><i style={{width:`${d.progress}%`}}/></div>{activeDeck.id===d.id&&<span className="chosen-mark"><Check size={12}/></span>}</button>)}</div>
      </div>
    </div>
  </div>
}

function StatsPage({ decks }) {
  return <div className="page"><div className="page-heading"><div><span className="eyebrow">SEU CAMINHO DE APRENDIZADO</span><h1>Estatísticas <span className="flower-inline">✿</span></h1><p>Acompanhe sua evolução e desempenho.</p></div><select className="period-select"><option>Últimos 30 dias</option><option>Últimos 7 dias</option><option>Este ano</option></select></div><div className="stats-summary"><div className="panel stat-box peach"><Clock3/><span>Tempo total</span><b>0h 00min</b></div><div className="panel stat-box green"><Layers/><span>Cartões estudados</span><b>0</b></div><div className="panel stat-box yellow"><Check/><span>Acertos</span><b>0%</b></div><div className="panel stat-box pink"><Target/><span>Erros</span><b>0%</b></div></div><div className="stats-panels"><div className="panel chart-panel"><h2>Tempo de estudo</h2><div className="chart-placeholder">{[25,42,31,63,48,78,55,88,65,92].map((h,i)=><i key={i} style={{height:`${h}%`}}/>)}</div><div className="chart-labels"><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span><span>Dom</span></div></div><div className="panel chart-panel"><h2>Estudo por matéria</h2><div className="subject-list">{decks.slice(0,4).map((d,i)=><div key={d.id}><span className={`legend-dot ${d.color}`}/>{d.name}<b>{[40,25,20,15][i]}%</b></div>)}</div></div><div className="panel chart-panel"><h2>Evolução de acertos</h2><div className="chart-placeholder orange">{[20,32,45,41,62,72,84].map((h,i)=><i key={i} style={{height:`${h}%`}}/>)}</div></div></div><p className="data-note">Os indicadores serão preenchidos conforme suas sessões forem registradas.</p></div>
}

function SettingsPage({ user, dark, setDark, onAuth, onLogout }) {
  return <div className="page"><div className="page-heading"><div><span className="eyebrow">DEIXE O HARU COM A SUA CARA</span><h1>Configurações <span className="flower-inline">✿</span></h1><p>Personalize seu cantinho de estudos.</p></div></div><div className="settings-layout"><div className="panel settings-menu"><b>Preferências</b><span>Perfil</span><span>Aparência</span><span>Estudos</span><span>Notificações</span><span>Backup e dados</span></div><div className="panel settings-content"><h2>Minha conta</h2><p>{user?.email || 'Você ainda não entrou em uma conta.'}</p>{user?<button className="outline-btn" onClick={onLogout}><LogOut size={15}/> Sair da conta</button>:<button className="primary-btn" onClick={onAuth}>Entrar ou criar conta</button>}<hr/><h2>Aparência</h2><div className="appearance-options"><button className={!dark?'appearance active':'appearance'} onClick={()=>setDark(false)}>☀ Claro</button><button className={dark?'appearance active':'appearance'} onClick={()=>setDark(true)}>☾ Escuro</button></div><p className="data-note">Mais opções de personalização serão adicionadas nas próximas etapas.</p></div></div></div>
}

function CsvModal({ rows, fileName, onClose, onImport, onUpdate, onSave, onRows }) {
  const kept = rows.filter(r=>r.keep).length
  return <div className="modal-backdrop"><div className="modal csv-modal"><div className="modal-head"><div><span className="eyebrow">BIBLIOTECA HARU</span><h2>Importar CSV <span>✿</span></h2><p>Pré-visualize e revise cada cartão antes de salvar.</p></div><button className="close-btn" onClick={onClose}><X/></button></div><label className="file-drop"><FileSpreadsheet size={25}/><b>{fileName || 'Escolha seu arquivo CSV'}</b><small>Colunas esperadas: Nº, Pergunta, Resposta</small><input type="file" accept=".csv,text/csv" onChange={e=>onImport(e.target.files?.[0])}/></label>{rows.length>0&&<><div className="csv-summary">{rows.length} linhas encontradas · {kept} selecionadas</div><div className="csv-table-wrap"><table><thead><tr><th>Manter</th><th>Nº</th><th>Pergunta</th><th>Resposta</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><input type="checkbox" checked={r.keep} onChange={e=>onUpdate(r.id,'keep',e.target.checked)}/></td><td>{r.number}</td><td><textarea value={r.front} onChange={e=>onUpdate(r.id,'front',e.target.value)}/></td><td><textarea value={r.back} onChange={e=>onUpdate(r.id,'back',e.target.value)}/></td><td><button className="delete-row" onClick={()=>onRows(rows.filter(x=>x.id!==r.id))}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div><div className="modal-footer"><button className="outline-btn" onClick={onClose}>Cancelar</button><button className="primary-btn" onClick={onSave}>Salvar {kept} cartões <Check size={15}/></button></div></>}</div></div>
}

function AuthModal({ mode, setMode, email, setEmail, password, setPassword, message, onSubmit, onClose, user, onLogout }) {
  return <div className="modal-backdrop"><div className="modal auth-modal"><button className="close-btn" onClick={onClose}><X/></button><div className="auth-brand">haru<span>.</span></div>{user?<><h2>Você está conectado</h2><p>{user.email}</p><button className="outline-btn" onClick={onLogout}>Sair</button></>:<><h2>{mode==='signup'?'Criar sua conta':'Que bom ter você aqui!'}</h2><form onSubmit={onSubmit}><label>E-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Senha<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength="6" required/></label><button className="primary-btn full">{mode==='signup'?'Criar conta':'Entrar'}</button></form><button className="text-btn" onClick={()=>setMode(mode==='signup'?'login':'signup')}>{mode==='signup'?'Já tenho conta · Entrar':'Criar uma conta'}</button>{message&&<p className="auth-message">{message}</p>}</>}</div></div>
}

createRoot(document.getElementById('root')).render(<App/>)
