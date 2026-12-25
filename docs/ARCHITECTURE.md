# Архитектура «Подката»

## Назначение

«Подкат» — браузерный симулятор карьеры одного футболиста. Игрок начинает карьеру в 16 лет, выбирает стартовый клуб и проходит путь от академии/молодёжной команды к резерву и основному составу. Первая версия ориентирована на клубы Российской Премьер-Лиги.

## Текущая реализация

Приложение использует React 19, TypeScript, Vite и Three.js. Основная логика экранов и состояние карьеры пока сосредоточены в `src/App.tsx`; создание игрока и аватар вынесены в `src/features/career-creation/`.

Реализованы:
- создание игрока и сохранение незавершённого черновика;
- происхождение, позиция, ведущая нога, стартовый клуб и три черты характера;
- 3D-аватар;
- профиль, навыки и позиционно-зависимый OVR;
- главная панель, клуб, календарь и тренировки;
- базовый недельный цикл и локальное сохранение в `localStorage`;
- отдельный модуль симуляции матча с соперником, счётом, исходом, минутами, оценкой и личной статистикой;
- карточка последнего матча в календаре.

Ограничения:
- симуляция матча пока упрощённая: соперник и командные показатели демонстрационные, полноценные составы и тактика не моделируются;
- нет подробного протокола событий, составов и тактических решений;
- тренировочная прибавка фиксирована;
- клубная лестница пока информационная, а не игровая;
- сохранение не синхронизируется между устройствами.

## Архитектурные принципы

1. Сначала законченный и интересный одиночный карьерный цикл.
2. Игровые правила и формулы должны быть независимы от React.
3. UI отображает состояние и вызывает игровые действия, но не рассчитывает матч самостоятельно.
4. Реальные футбольные данные добавляются с источником и датой актуальности.
5. Демонстрационные клубы, соперники и результаты явно маркируются как игровые данные.
6. Хранилище карьеры должно быть заменяемым: сначала localStorage, позже при необходимости облачный сервис.
7. Не менять подтверждённые изображения и иконки без необходимости.

## Слои

- **features** — пользовательские сценарии: создание игрока, тренировки, матч, календарь, клуб.
- **domain** — сущности и чистые правила: игрок, карьера, клуб, тренировка, матч.
- **data** — справочники клубов, тестовые соперники и параметры симуляции.
- **services** — сохранение, загрузка и будущие интеграции.
- **shared** — общие UI-компоненты и утилиты.

Текущая структура является переходной: часть игровой логики ещё находится в `App.tsx`. Не считать наличие доменных типов доказательством завершённой реализации доменного слоя.

## Основные сущности

- **Player** — личность игрока, позиция, ведущая нога, происхождение, характер, навыки и OVR.
- **Club** — клуб, лига, уровни команд и сила команды.
- **Career** — активная карьера, сезон, неделя, возраст, клуб, команда, форма, мораль, статистика и история.
- **TrainingResult** — выбранный навык и эффект тренировки.
- **MatchResult** — соперник, счёт, минуты, оценка игрока, голы, передачи и события матча.
- **CareerEvent** — событие с неделей, типом и описанием.

## Базовый игровой цикл

1. **Начало недели.** Игрок видит доступную тренировку и предстоящий матч.
2. **Тренировка.** Выбирается один навык. Тренировка изменяет навык и может влиять на форму/мораль.
3. **Матч.** Текущий прототип определяет демонстрационного соперника, условную силу команд и итоговый счёт. Позиция, навыки, форма, мораль и характер влияют на игровое время и личный результат.
4. **Отчёт.** Показываются счёт, соперник, минуты, оценка, голы/передачи и ключевые события.
5. **Итоги недели.** Результат влияет на форму, мораль, статистику и доверие тренера.
6. **Новая неделя.** Сбрасываются недельные действия; календарь и возраст продвигаются по игровому времени.

### Правила целостности

- Не более одной тренировки за неделю.
- Не более одного матча за неделю.
- Нельзя сыграть матч до тренировки, если в текущем режиме тренировка обязательна.
- Нельзя начать новую неделю, пока матч не сыгран или явно не пропущен.
- Повторный клик не должен дублировать результат матча.
- Все расчёты матча выполняются в чистом игровом модуле, чтобы их можно было тестировать независимо от UI.

## План реализации

1. **Расширить недельный цикл:** подробный протокол матча и события по ходу игры, влияние выступлений на доверие тренера и конкуренцию за игровое время.
2. **Конкуренция:** игровое время и место в составе зависят от рейтинга, формы и выступлений.
3. **Клубная лестница:** продвижение между академией, молодёжной, резервной и основной командами.
4. **Сезон:** календарь, таблица, результаты других матчей и цели команды.
5. **Развитие:** потенциал, специализация и более содержательные тренировки.
6. **Данные:** проверенные составы и клубная информация с источниками.
7. **Сохранение:** несколько карьер и синхронизация только после стабилизации одиночного режима.

## Создание карьеры

Компонент `CareerCreator` отвечает за стартовую заставку и четырёхэтапное создание футболиста. Незавершённый черновик хранится отдельно от активной карьеры в `localStorage`.

- Начальный возраст — 16 лет.
- Доступны 15 стран постсоветского региона и список городов.
- Позиции включают вратаря, защитников, полузащитников и нападающих.
- Ведущая нога — правая или левая; слабая нога является отдельным навыком.
- Полевые игроки имеют 20 навыков, вратари — отдельный набор из 10 навыков.
- OVR рассчитывается с весами в зависимости от позиции; стартовый рейтинг ограничен диапазоном 50–60.
- Происхождение и черты характера влияют на стартовые навыки; некоторые черты участвуют в игровых событиях.
- Фотографии предысторий и иконки характера лежат в `public/assets`, поэтому интерфейс не зависит от стороннего CDN для этих элементов.

## Сохранение

Активная карьера записывается в версионированный конверт под ключом `podkat-career-v2` с `schemaVersion: 2`. Загрузчик сначала читает v2, а при его отсутствии или повреждении пытается мигрировать сохранение из `podkat-career-v1`; исходный v1 сохраняется как резервная копия. Черновик создания хранится отдельно. Потеря данных браузера или смена устройства может привести к потере доступа к сохранению. Облачной синхронизации нет.

## Проверка и публикация

- `npm run build` выполняет TypeScript-проверку и production-сборку.
- GitHub Actions запускает проверку при изменениях в репозитории.
- GitHub Pages публикует собранное приложение.
- После каждого изменения игрового цикла проверять сборку, старые сохранения и сценарии на мобильном и десктопном экране.


## Match simulation and event timeline

The current match simulator in `src/features/match-simulation/simulateMatch.ts` produces a demonstration opponent, team and opponent score, player minutes, rating, goals and assists. It also produces a sorted event timeline: kickoff, halftime, full-time, goals and assists, substitutions, yellow cards, goalkeeper saves and dangerous chances. The timeline is part of the saved match object and is rendered in the calendar match report. Names and events are fictional demonstration data; this is not a real-world squad database or a full tactical simulation.


## Coach trust and squad selection

Career state stores a `coachTrust` value. Training gives a small trust increase; match selection and the player's match rating plus team result adjust it after each match. The UI derives a squad role from trust thresholds (young player, substitute, rotation, starter). The match simulator uses trust together with OVR, form and squad level to calculate the chance of appearing and starting, then assigns a shorter substitute appearance or a longer starter appearance. Existing local saves are migrated with a starting trust value based on the player's current squad. This is a lightweight gameplay model; no real squad depth chart or named club roster is implied.


## Squad progression and promotions

The career ladder has four stages: Academy, Youth Team, Reserve Team and First Team. Promotion rules are isolated in `src/features/career-progression/progressCareer.ts`. Eligibility combines age, OVR, coach trust, current form and career appearances; the player must also have appeared in a match during the current week. The promotion is applied when advancing to the next week and creates a career-history event. Thresholds are stage-specific: Academy to Youth (16+, OVR 55+, trust 62+, 3 appearances, form 55+); Youth to Reserve (17+, OVR 62+, trust 70+, 12 appearances, form 60+); Reserve to First Team (18+, OVR 70+, trust 82+, 25 appearances, form 65+). Existing local saves keep their current squad and are interpreted as Academy or Youth according to their stored value. The club screen displays the active stage and measurable requirements for the next promotion. Match opponent pools and team-strength assumptions scale with squad stage; all names remain fictional demo data.


## Position competition

The club screen includes a fictional depth chart for the player's position. Three generated competitors have a stable saved identity, OVR and form. The player's ranking combines OVR, current form and coach trust; rival ranking combines OVR and form. The ranking adjusts the player's appearance and starting probabilities in the match simulator. Existing saves are migrated by generating competitors once when the roster field is absent. This is fictional prototype data, not a real club roster.

## Актуальная дорожная карта

Полный аудит текущего прототипа, целевые архитектурные слои, этапы разработки и отложенные задачи описаны в [ROADMAP.md](./ROADMAP.md). Ближайшая работа — стабилизация модели карьеры и версионированного сохранения без сброса существующих карьер. Переработка аватара намеренно отложена и не входит в ближайший этап.


## Выполненная часть этапа 0: карьера и сохранения

- Runtime-тип карьеры вынесен в `src/domain/career/model.ts`.
- Загрузка и запись сохранений вынесены в `src/infrastructure/persistence/careerStorage.ts`.
- Новый формат использует ключ `podkat-career-v2` и поле `schemaVersion: 2`; старый `podkat-career-v1` читается через миграцию и сохраняется как резервная копия.
- При повреждённом v2 загрузчик пытается восстановить старую карьеру из v1.
- Добавлены unit-тесты миграции и шаг `npm test` в CI перед production build.
- Это переходный слой: часть runtime-типов пока ссылается на типы feature-модулей. Полную канонизацию домена проводить постепенно, не переписывая весь прототип за один раз.

Подробный статус этапов см. в [ROADMAP.md](./ROADMAP.md).


## Канонические типы и зависимости

Базовые типы активной карьеры постепенно отделяются от React-feature модулей:
- `src/domain/player/model.ts` — позиция игрока и параметры внешности.
- `src/domain/match/model.ts` — структура результата матча и события хронологии.
- `src/domain/club/model.ts` — модель конкурента на позиции.
- `src/domain/career/model.ts` — runtime-состояние карьеры и история событий.
- `src/data/playerSkills.ts` — единый справочник игровых навыков, используемый созданием игрока и миграцией сохранений.

Feature-модули могут импортировать типы из domain и повторно экспортировать их для обратной совместимости. Domain не должен импортировать React или feature-модули. Persistence использует доменные типы и получает функции расчёта/генерации через зависимости, не импортируя UI. Это постепенная канонизация, а не одномоментная замена всей модели.
