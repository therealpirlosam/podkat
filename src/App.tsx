function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Подкат">
          <span className="brand-mark">П</span>
          <span>ПОДКАТ<span className="brand-dot">.</span></span>
        </a>
        <span className="topbar-label">ФУТБОЛЬНАЯ КАРЬЕРА НАЧИНАЕТСЯ ЗДЕСЬ</span>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" /> НОВАЯ ИГРА В РАЗРАБОТКЕ</p>
          <h1>Твоя карьера.<br /><em>Твои правила.</em></h1>
          <p className="intro">
            Начни с молодого футболиста, подпиши первый контракт,
            пробивайся в основной состав и построй карьеру, о которой будут говорить.
          </p>
          <div className="hero-actions">
            <span className="primary-button">СКОРО НА СТАРТ <b>↗</b></span>
            <span className="secondary-note">БРАУЗЕРНАЯ ИГРА · ПК И ТЕЛЕФОН</span>
          </div>
        </div>

        <aside className="career-card" aria-label="Концепция игрового профиля">
          <div className="card-topline">
            <span>ПРОФИЛЬ ИГРОКА</span>
            <span className="season">СЕЗОН 01</span>
          </div>
          <div className="player-art">
            <div className="player-number">09</div>
            <div className="player-silhouette">П</div>
            <span className="player-caption">ТВОЯ ИСТОРИЯ НАЧИНАЕТСЯ</span>
          </div>
          <div className="player-info">
            <div>
              <span className="muted-label">НОВЫЙ ИГРОК</span>
              <h2>Александр Волков</h2>
              <p>18 ЛЕТ · НАПАДАЮЩИЙ</p>
            </div>
            <div className="rating"><strong>64</strong><span>OVR</span></div>
          </div>
          <div className="contract">
            <div>
              <span className="muted-label">ПЕРВЫЙ КОНТРАКТ</span>
              <strong>ФК «СЕВЕР»</strong>
            </div>
            <span className="contract-status">ПОДПИСАН</span>
          </div>
        </aside>
      </section>

      <section className="principles">
        <div className="section-head">
          <p className="eyebrow">ИДЕЯ ИГРЫ</p>
          <h2>От первого контракта<br /><em>до футбольной легенды.</em></h2>
        </div>
        <div className="feature-grid">
          <article className="feature">
            <span className="feature-index">01</span>
            <h3>Развивайся</h3>
            <p>Тренировки, навыки, форма и борьба за место в основном составе.</p>
          </article>
          <article className="feature">
            <span className="feature-index">02</span>
            <h3>Принимай решения</h3>
            <p>Контракты, трансферы, отношения с тренером и важные повороты карьеры.</p>
          </article>
          <article className="feature">
            <span className="feature-index">03</span>
            <h3>Пиши историю</h3>
            <p>Матчи, достижения, трофеи и путь от неизвестного новичка до звезды.</p>
          </article>
        </div>
      </section>

      <footer className="footer">
        <a className="brand" href="#top"><span className="brand-mark">П</span><span>ПОДКАТ<span className="brand-dot">.</span></span></a>
        <span>ФУТБОЛЬНЫЙ СИМУЛЯТОР КАРЬЕРЫ</span>
        <span>КОНЦЕПЦИЯ · 2026</span>
      </footer>
    </main>
  )
}

export default App
