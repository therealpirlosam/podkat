import { useState } from 'react'

function App() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#home" onClick={closeMenu} aria-label="Подкат — главная">
          <span className="brand-mark">П</span>
          <span>ПОДКАТ<span className="brand-dot">.</span></span>
        </a>

        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
          <span />
        </button>

        <nav className={menuOpen ? 'nav nav-open' : 'nav'}>
          <a href="#games" onClick={closeMenu}>Игры</a>
          <a href="#about" onClick={closeMenu}>О проекте</a>
          <a className="nav-cta" href="#games" onClick={closeMenu}>На поле <span>↗</span></a>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> ФУТБОЛЬНЫЙ ДВИЖ НАЧИНАЕТСЯ ЗДЕСЬ</div>
          <h1>Знаешь футбол?<br /><em>Докажи на поле.</em></h1>
          <p className="hero-text">Мини-игры для тех, кто помнит не только счёт финала, но и кто тогда вышел на замену.</p>
          <a className="primary-button" href="#games">Выбрать игру <span>→</span></a>
          <div className="hero-note"><span className="note-line" /> ИГРАЙ С ДРУЗЬЯМИ ИЛИ ПРОТИВ СЕБЯ</div>
        </div>

        <div className="pitch-wrap" aria-label="Стилизованное футбольное поле">
          <div className="pitch-glow" />
          <div className="pitch">
            <div className="pitch-line halfway" />
            <div className="center-circle"><div className="center-spot" /></div>
            <div className="box-area box-left"><div className="six-yard" /></div>
            <div className="box-area box-right"><div className="six-yard" /></div>
            <div className="corner corner-one" />
            <div className="corner corner-two" />
            <div className="corner corner-three" />
            <div className="corner corner-four" />
            <div className="ball">⚽</div>
            <div className="pitch-tag tag-top">90:00 <span>● LIVE</span></div>
            <div className="pitch-tag tag-bottom">ТВОЙ ХОД</div>
          </div>
          <div className="floating-card">
            <span className="floating-icon">✦</span>
            <span><b>Футбольная память</b><small>Твой главный скилл</small></span>
          </div>
        </div>
        <div className="hero-index">01 <span>/</span> 03</div>
      </section>

      <section className="games-section" id="games">
        <div className="section-heading">
          <div>
            <div className="eyebrow">ВЫХОДИ НА ПОЛЕ</div>
            <h2>Выбирай свой <em>движ.</em></h2>
          </div>
          <p>Начинаем с футбольной классики.<br />Дальше будет только интереснее.</p>
        </div>

        <article className="game-card">
          <div className="game-art">
            <div className="grid-art">
              {Array.from({ length: 9 }, (_, index) => (
                <div className={index === 4 ? 'grid-cell active-cell' : 'grid-cell'} key={index}>
                  {index === 1 ? '✕' : index === 4 ? '⚽' : index === 7 ? '○' : ''}
                </div>
              ))}
            </div>
            <span className="art-label">ПОДКАТ / 001</span>
          </div>
          <div className="game-info">
            <div className="game-meta"><span>01 / ГОЛОВОЛОМКА</span><span className="status-pill">В РАЗРАБОТКЕ</span></div>
            <h3>Football<br />Tic-Tac-Toe</h3>
            <p>Девять клеток. Футбольные клубы. Один правильный игрок. Сможешь заполнить поле и не повториться?</p>
            <div className="game-footer">
              <span className="game-tags">ЛОГИКА <i /> ФУТБОЛ <i /> 1–2 ИГРОКА</span>
              <span className="coming-soon">СКОРО <b>↗</b></span>
            </div>
          </div>
        </article>
      </section>

      <section className="about-section" id="about">
        <div className="about-number">01—</div>
        <div>
          <div className="eyebrow">ЧТО ТАКОЕ ПОДКАТ</div>
          <h2>Меньше разговоров.<br /><em>Больше футбола.</em></h2>
        </div>
        <p>Подкат — площадка с короткими футбольными играми, где решают знания, реакция и немного спортивной наглости. Запускаем первую игру и постепенно расширяем состав.</p>
      </section>

      <footer className="footer">
        <a className="brand footer-brand" href="#home"><span className="brand-mark">П</span><span>ПОДКАТ<span className="brand-dot">.</span></span></a>
        <span>ФУТБОЛЬНЫЙ ДВИЖ. БЕЗ ЛИШНЕГО СВИСТА.</span>
        <span>© 2026 ПОДКАТ</span>
      </footer>
    </main>
  )
}

export default App
