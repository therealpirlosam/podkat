import { useState } from 'react'

type Entry = { player: string; checked: false }

const rowClubs = ['Реал Мадрид', 'Барселона', 'Бавария']
const columnClubs = ['Манчестер Юнайтед', 'Ливерпуль', 'Ювентус']

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [gameOpen, setGameOpen] = useState(false)
  const [selectedCell, setSelectedCell] = useState<number | null>(null)
  const [answer, setAnswer] = useState('')
  const [entries, setEntries] = useState<Record<number, Entry>>({})
  const [notice, setNotice] = useState('')

  const closeMenu = () => setMenuOpen(false)
  const openGame = () => {
    setGameOpen(true)
    setSelectedCell(null)
    setNotice('')
    closeMenu()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const backHome = () => {
    setGameOpen(false)
    setSelectedCell(null)
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const submitAnswer = () => {
    if (selectedCell === null || !answer.trim()) return
    const normalized = answer.trim().toLocaleLowerCase('ru')
    const duplicate = Object.entries(entries).some(([cell, entry]) =>
      Number(cell) !== selectedCell && entry.player.trim().toLocaleLowerCase('ru') === normalized
    )
    if (duplicate) {
      setNotice('Этот игрок уже записан в другой клетке. Повторы не принимаются.')
      return
    }
    setEntries((current) => ({ ...current, [selectedCell]: { player: answer.trim(), checked: false } }))
    setAnswer('')
    setNotice('Ответ сохранён в черновике. Проверка карьеры пока не подключена.')
    setSelectedCell(null)
  }
  const resetGame = () => {
    setEntries({})
    setSelectedCell(null)
    setAnswer('')
    setNotice('Поле очищено.')
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); backHome() }} aria-label="Подкат — главная">
          <span className="brand-mark">П</span>
          <span>ПОДКАТ<span className="brand-dot">.</span></span>
        </a>
        <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
        <nav className={menuOpen ? 'nav nav-open' : 'nav'}>
          {gameOpen
            ? <button className="nav-link" type="button" onClick={backHome}>На главную</button>
            : <>
                <a href="#games" onClick={closeMenu}>Игры</a>
                <a href="#about" onClick={closeMenu}>О проекте</a>
                <button className="nav-cta" type="button" onClick={openGame}>На поле <span>↗</span></button>
              </>}
        </nav>
      </header>

      {gameOpen ? (
        <section className="play-section">
          <button className="back-link" type="button" onClick={backHome}>← Назад к играм</button>
          <div className="eyebrow">ПОДКАТ / 001 · ТЕСТОВЫЙ РЕЖИМ</div>
          <h1 className="play-title">Football <em>Tic-Tac-Toe.</em></h1>
          <p className="play-intro">Выбери клетку и впиши футболиста, который выступал за оба указанных клуба.</p>
          <div className="game-status-row">
            <span className="status-pill">ПРОТОТИП</span>
            <span>{Object.keys(entries).length} / 9 ответов записано</span>
          </div>
          <div className="tic-board-wrap">
            <div className="axis-corner">КЛУБЫ</div>
            {columnClubs.map((club) => <div className="axis-heading column-heading" key={club}>{club}</div>)}
            {rowClubs.map((rowClub, row) => (
              <div className="board-row" key={rowClub}>
                <div className="axis-heading row-heading">{rowClub}</div>
                {columnClubs.map((columnClub, column) => {
                  const index = row * 3 + column
                  const entry = entries[index]
                  const active = selectedCell === index
                  return (
                    <button
                      className={`board-cell ${active ? 'board-cell-active' : ''} ${entry ? 'board-cell-filled' : ''}`}
                      type="button"
                      key={columnClub}
                      onClick={() => { setSelectedCell(index); setAnswer(entry?.player ?? ''); setNotice('') }}
                      aria-label={`${rowClub} и ${columnClub}: ${entry?.player ?? 'пустая клетка'}`}
                    >
                      <span className="cell-pair">{rowClub}<i>×</i>{columnClub}</span>
                      {entry ? <strong>{entry.player}</strong> : <span className="cell-plus">+</span>}
                      {entry && <small>НЕ ПРОВЕРЕНО</small>}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>

          {selectedCell !== null && (
            <div className="answer-panel">
              <div>
                <div className="eyebrow">ТВОЙ ОТВЕТ</div>
                <h2>{rowClubs[Math.floor(selectedCell / 3)]} <em>×</em> {columnClubs[selectedCell % 3]}</h2>
              </div>
              <form onSubmit={(event) => { event.preventDefault(); submitAnswer() }}>
                <label htmlFor="player-answer">Фамилия или имя футболиста</label>
                <div className="answer-controls">
                  <input id="player-answer" autoFocus value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Например, Роналду" />
                  <button className="primary-button" type="submit" disabled={!answer.trim()}>Записать</button>
                </div>
              </form>
            </div>
          )}

          {notice && <p className="game-notice" role="status">{notice}</p>}
          <div className="prototype-warning">
            <strong>Важно: это пока тренировочный интерфейс.</strong>
            <span>Ответы сохраняются только в текущем открытом окне и не считаются правильными автоматически. Базу карьер футболистов и серверную проверку подключим отдельно, чтобы игра не засчитывала выдуманные совпадения.</span>
          </div>
          <button className="reset-button" type="button" onClick={resetGame}>Очистить поле</button>
        </section>
      ) : (
        <>
          <section className="hero" id="home">
            <div className="hero-copy">
              <div className="eyebrow"><span className="live-dot" /> ФУТБОЛЬНЫЙ ДВИЖ НАЧИНАЕТСЯ ЗДЕСЬ</div>
              <h1>Знаешь футбол?<br /><em>Докажи на поле.</em></h1>
              <p className="hero-text">Мини-игры для тех, кто помнит не только счёт финала, но и кто тогда вышел на замену.</p>
              <button className="primary-button" type="button" onClick={openGame}>Попробовать игру <span>→</span></button>
              <div className="hero-note"><span className="note-line" /> ИГРАЙ С ДРУЗЬЯМИ ИЛИ ПРОТИВ СЕБЯ</div>
            </div>
            <div className="pitch-wrap" aria-label="Стилизованное футбольное поле">
              <div className="pitch-glow" />
              <div className="pitch">
                <div className="pitch-line halfway" /><div className="center-circle"><div className="center-spot" /></div>
                <div className="box-area box-left"><div className="six-yard" /></div><div className="box-area box-right"><div className="six-yard" /></div>
                <div className="corner corner-one" /><div className="corner corner-two" /><div className="corner corner-three" /><div className="corner corner-four" />
                <div className="ball">⚽</div><div className="pitch-tag tag-top">90:00 <span>● LIVE</span></div><div className="pitch-tag tag-bottom">ТВОЙ ХОД</div>
              </div>
              <div className="floating-card"><span className="floating-icon">✦</span><span><b>Футбольная память</b><small>Твой главный скилл</small></span></div>
            </div>
            <div className="hero-index">01 <span>/</span> 03</div>
          </section>
          <section className="games-section" id="games">
            <div className="section-heading">
              <div><div className="eyebrow">ВЫХОДИ НА ПОЛЕ</div><h2>Выбирай свой <em>движ.</em></h2></div>
              <p>Начинаем с футбольной классики.<br />Дальше будет только интереснее.</p>
            </div>
            <article className="game-card">
              <div className="game-art">
                <div className="grid-art">{Array.from({ length: 9 }, (_, index) => <div className={index === 4 ? 'grid-cell active-cell' : 'grid-cell'} key={index}>{index === 1 ? '✕' : index === 4 ? '⚽' : index === 7 ? '○' : ''}</div>)}</div>
                <span className="art-label">ПОДКАТ / 001</span>
              </div>
              <div className="game-info">
                <div className="game-meta"><span>01 / ГОЛОВОЛОМКА</span><span className="status-pill">ПЕРВЫЙ ПРОТОТИП</span></div>
                <h3>Football<br />Tic-Tac-Toe</h3>
                <p>Девять клеток. Футбольные клубы. Один правильный игрок. Сможешь заполнить поле и не повториться?</p>
                <div className="game-footer"><span className="game-tags">ЛОГИКА <i /> ФУТБОЛ <i /> 1–2 ИГРОКА</span><button className="coming-soon game-launch" type="button" onClick={openGame}>НА ПОЛЕ <b>↗</b></button></div>
              </div>
            </article>
          </section>
          <section className="about-section" id="about">
            <div className="about-number">01—</div>
            <div><div className="eyebrow">ЧТО ТАКОЕ ПОДКАТ</div><h2>Меньше разговоров.<br /><em>Больше футбола.</em></h2></div>
            <p>Подкат — площадка с короткими футбольными играми, где решают знания, реакция и немного спортивной наглости. Запускаем первую игру и постепенно расширяем состав.</p>
          </section>
          <footer className="footer">
            <a className="brand footer-brand" href="#home"><span className="brand-mark">П</span><span>ПОДКАТ<span className="brand-dot">.</span></span></a>
            <span>ФУТБОЛЬНЫЙ ДВИЖ. БЕЗ ЛИШНЕГО СВИСТА.</span><span>© 2026 ПОДКАТ</span>
          </footer>
        </>
      )}
    </main>
  )
}

export default App
