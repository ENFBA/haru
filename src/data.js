// Dados de demonstração (aparecem só quando não há usuário conectado) e acesso ao Supabase.
import { supabase } from './supabase'

export const COLORS = ['pink', 'green', 'yellow', 'lilac', 'orange', 'lime']
export const SUBJECTS = ['Odontologia', 'Concursos', 'ENEM', 'Outros']

const c = (front, back, n) => ({ id: `demo-${n}`, front, back })
const demo = (id, name, subject, count, progress, color, cards) =>
  ({ id, name, subject, count, progress, color, cards, favorite: false, archived: false, deleted: false })

export const DEMO_DECKS = [
  demo('d1', 'Dentística', 'Odontologia', 248, 72, 'pink', [
    c('Qual a principal indicação da resina composta?', 'Restaurações estéticas diretas, em dentes anteriores e posteriores.', 1),
    c('Quais as vantagens da resina composta?', 'Boa estética, adesão ao dente e preparo mais conservador.', 2)]),
  demo('d2', 'Endodontia', 'Odontologia', 186, 54, 'green', [
    c('O que é smear layer?', 'Camada de resíduos orgânicos e inorgânicos formada na dentina durante a instrumentação.', 3)]),
  demo('d3', 'Prótese', 'Odontologia', 320, 33, 'yellow', [
    c('O que é dimensão vertical de oclusão?', 'A altura do terço inferior da face com os dentes em contato.', 4)]),
  demo('d4', 'Legislação do SUS', 'Concursos', 412, 61, 'lilac', [
    c('Quais são os princípios doutrinários do SUS?', 'Universalidade, integralidade e equidade.', 5)]),
  demo('d5', 'Matemática (ENEM)', 'ENEM', 301, 49, 'orange', [
    c('Qual é a fórmula da área do círculo?', 'A = π · r²', 6)]),
  demo('d6', 'Português', 'Concursos', 210, 36, 'lime', [
    c('O que é uma oração subordinada?', 'Uma oração que depende sintaticamente de outra.', 7)]),
]

const check = ({ data, error }) => { if (error) throw error; return data }

async function all(table, columns, userId) {
  const rows = []
  for (let from = 0; ; from += 1000) {
    const page = check(await supabase.from(table).select(columns).eq('user_id', userId).range(from, from + 999))
    rows.push(...page)
    if (page.length < 1000) return rows
  }
}

export async function loadAccount(userId) {
  const [decks, links, cards, subjects, reviews, sessions] = await Promise.all([
    all('decks', '*', userId), all('deck_cards', '*', userId), all('cards', '*', userId),
    all('subjects', '*', userId), all('card_reviews', '*', userId), all('study_sessions', '*', userId),
  ])
  const byId = new Map(cards.filter(x => !x.is_deleted).map(x => [x.id, x]))
  const good = new Set(reviews.filter(r => r.rating === 'good' || r.rating === 'easy').map(r => r.card_id))
  return {
    reviews, sessions,
    decks: decks.map((d, i) => {
      const own = links.filter(l => l.deck_id === d.id).map(l => byId.get(l.card_id)).filter(Boolean)
      return {
        id: d.id, name: d.name, color: COLORS[i % COLORS.length],
        subject: subjects.find(s => s.id === d.subject_id)?.name || 'Outros',
        favorite: d.is_favorite, archived: d.is_archived, deleted: !!d.is_deleted,
        cards: own, count: own.length,
        progress: own.length ? Math.round(own.filter(x => good.has(x.id)).length / own.length * 100) : 0,
      }
    }),
  }
}

async function subjectId(userId, name) {
  if (!name || name === 'Outros') return null
  return check(await supabase.from('subjects').upsert({ user_id: userId, name }, { onConflict: 'user_id,name' }).select().single()).id
}

export async function createDeck(userId, name, subject, rows = []) {
  const deck = check(await supabase.from('decks').insert({ user_id: userId, name, subject_id: await subjectId(userId, subject) }).select().single())
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500)
    const cards = check(await supabase.from('cards').insert(chunk.map(r => ({ user_id: userId, front: r.front, back: r.back }))).select())
    check(await supabase.from('deck_cards').insert(cards.map((x, j) => ({ deck_id: deck.id, card_id: x.id, user_id: userId, position: i + j }))))
  }
}

export const updateDeck = async (id, patch) => check(await supabase.from('decks').update(patch).eq('id', id))
export const saveReview = async (userId, cardId, rating) => check(await supabase.from('card_reviews').insert({ user_id: userId, card_id: cardId, rating }))
export const saveSession = async row => check(await supabase.from('study_sessions').insert(row))
export const favoriteCard = async (id, value) => check(await supabase.from('cards').update({ is_favorite: value }).eq('id', id))
export const flagCard = async (userId, cardId) => check(await supabase.from('error_deck_cards').upsert({ user_id: userId, card_id: cardId }))

// Estatísticas -------------------------------------------------------------
const WEEK = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const key = d => new Date(d).toLocaleDateString('sv-SE')
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d }

export const DEMO_STATS = {
  today: '2h 30min', total: '36h 20min', studied: '4.860', hits: 82, errors: 18, streak: 5, weekDone: 4,
  time: [['Seg', 1], ['Ter', 2.3], ['Qua', 1.3], ['Qui', 3.4], ['Sex', 2.2], ['Sáb', 2.8], ['Dom', 3.2]].map(([d, h]) => ({ d, h })),
  subjects: [['Odontologia', 40], ['Legislação do SUS', 20], ['Matemática', 15], ['Português', 15], ['Outros', 10]].map(([name, value]) => ({ name, value })),
  accuracy: [30, 40, 48, 58, 68, 78, 92].map((v, i) => ({ d: i, v })),
}

export const fmtTime = s => s >= 3600 ? `${Math.floor(s / 3600)}h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}min` : `${Math.floor(s / 60)}min`

export function buildStats({ reviews, sessions, decks }, days = 30) {
  const since = key(daysAgo(days - 1))
  const r = reviews.filter(x => key(x.reviewed_at) >= since)
  const s = sessions.filter(x => key(x.started_at) >= since)
  const sum = list => list.reduce((n, x) => n + x.duration_seconds, 0)
  const rate = list => list.length ? Math.round(list.filter(x => x.rating !== 'again').length / list.length * 100) : 0
  const active = new Set(reviews.map(x => key(x.reviewed_at)))
  let streak = 0
  for (let i = active.has(key(new Date())) ? 0 : 1; active.has(key(daysAgo(i))); i++) streak++
  const last7 = [6, 5, 4, 3, 2, 1, 0].map(daysAgo)
  const bySubject = {}
  r.forEach(x => {
    const name = decks.find(d => d.cards.some(k => k.id === x.card_id))?.subject || 'Outros'
    bySubject[name] = (bySubject[name] || 0) + 1
  })
  return {
    today: fmtTime(sum(sessions.filter(x => key(x.started_at) === key(new Date())))),
    total: fmtTime(sum(s)), studied: r.length.toLocaleString('pt-BR'),
    hits: rate(r), errors: r.length ? 100 - rate(r) : 0, streak,
    weekDone: last7.filter(d => active.has(key(d))).length,
    time: last7.map(d => ({ d: WEEK[d.getDay()], h: +(sum(sessions.filter(x => key(x.started_at) === key(d))) / 3600).toFixed(2) })),
    subjects: Object.entries(bySubject).map(([name, n]) => ({ name, value: Math.round(n / r.length * 100) })),
    accuracy: last7.map((d, i) => ({ d: i, v: rate(reviews.filter(x => key(x.reviewed_at) === key(d))) })),
  }
}
