import React from 'react'
import { House, BookCopy, PenLine, ChartColumn, Settings, Search, X } from 'lucide-react'
import logo from './assets/logo.png'
import cat from './assets/cat.png'

export const NAV = [
  ['home', 'Início', 'Início', House], ['library', 'Biblioteca', 'Biblioteca', BookCopy],
  ['study', 'Estudar', 'Estudar', PenLine], ['stats', 'Estatísticas', 'Estat.', ChartColumn],
  ['settings', 'Configurações', 'Config.', Settings],
]

export const Logo = ({ className = '' }) => <img className={`logo ${className}`} src={logo} alt="haru." />

export function Flower({ size = 40, color = 'orange', className = '' }) {
  const fill = { orange: '#ff9d1f', red: '#f4643a', pink: '#f7808c', yellow: '#ffc21c' }[color]
  return <svg className={`flower ${className}`} width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
    {[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cy="-27" r="19" transform={`rotate(${a})`} fill={fill} stroke="#7a2410" strokeWidth="5" />)}
    <circle r="24" fill={fill} /><circle r="13" fill="#fff0b8" stroke="#7a2410" strokeWidth="4" />
  </svg>
}

const STRIPES = ['#ffbf1f', '#ff8a2a', '#8a9a1f', '#f96a4c']
export function Ribbon({ className }) {
  return <svg className={`ribbon ${className}`} viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true">
    {STRIPES.map((color, i) => <path key={color} d={`M-20 ${118 - i * 26} C 90 ${128 - i * 26}, 120 ${42 - i * 26}, 220 ${66 - i * 26} S 340 ${62 - i * 26}, 420 ${8 - i * 26}`} fill="none" stroke={color} strokeWidth="27" />)}
  </svg>
}

export function TopBar({ page, go, initial, search, setSearch, searchOpen, setSearchOpen }) {
  return <header className="topbar">
    <button className="bare" onClick={() => go('home')} aria-label="Início"><Logo /></button>
    <nav className="nav">{NAV.map(([id, label, short, Icon]) =>
      <button key={id} className={page === id ? 'active' : ''} onClick={() => go(id)}>
        <Icon /><span className="long">{label}</span><span className="short">{short}</span>
      </button>)}</nav>
    <div className="actions">
      {searchOpen && <input autoFocus className="search" placeholder="Buscar deck..." value={search} onChange={e => { setSearch(e.target.value); go('library') }} />}
      <button className="icon-btn" aria-label="Buscar" onClick={() => { setSearchOpen(!searchOpen); setSearch('') }}>{searchOpen ? <X /> : <Search />}</button>
      <button className="avatar" aria-label="Perfil" onClick={() => go('settings')}>{initial}</button>
    </div>
  </header>
}

export const Hero = ({ title, sub, children }) => <div className="hero">
  <Ribbon className="left" /><Ribbon className="right" />
  <Flower size={58} className="hero-flower" />
  <div className="hero-text"><h1>{title}</h1><p>{sub}</p></div>
  <img className="hero-cat" src={cat} alt="" />
  <Flower size={28} color="red" className="hero-small" />
  {children}
</div>

export function DeckCard({ deck, onClick, selected, children }) {
  return <div className={`deck ${deck.color} ${selected ? 'selected' : ''}`}>
    <button className="deck-main" onClick={onClick}>
      <b>{deck.name}</b><small>{deck.count} cartões</small><em>{deck.progress}%</em>
      <span className="bar"><i style={{ width: `${deck.progress}%` }} /></span>
      <Flower size={34} color="yellow" className="deck-flower" />
    </button>
    {children}
  </div>
}
