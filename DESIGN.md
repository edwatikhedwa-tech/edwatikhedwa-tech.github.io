# DESIGN.md — BeBrand Санкт-Петербург (Dark Architectural Legal Identity)

## 1. Visual Concept & Brand Direction
Единая тёмная архитектурная тема для всего сайта офиса **BeBrand СПб**, согласованная с выразительным первым экраном:
- Глубокая графитовая база, полупрозрачные стеклянные поверхности (`backdrop-blur-xl`), сдержанные золотые и карминовые акценты.
- На первом экране **сохраняются анимации, одобренные Владельцем**: WebGL-лучи `SideRays`, блик `btn-sheen` на главной кнопке и интерактивная стеклянная карточка `HeroQuiz` (`hero-tilt` + `hero-spotlight`), с обязательной поддержкой `@media (prefers-reduced-motion: reduce)`.

## 2. Color Palette, Roles & Contrast (Gate 1)
- `--bg-paper`: `#0E1117` — основной фон страницы.
- `--bg-warm`: `#12161F` — фон чередующихся секций (`rgba(18, 22, 31, 0.7)`).
- `--bg-surface`: `#151A23` / `rgba(255, 255, 255, 0.03)` — стеклянные карточки и панели.
- `--bg-ink`: `#0B0E13` — подвал и глубокие поверхности.
- `--ink-primary`: `#F3F4F6` / `#FFFFFF` — заголовки и основной текст (контраст > 14:1 на `#0E1117`).
- `--ink-muted`: `#B8BFC9` / `#9CA3AF` — вторичный текст и подписи (контраст > 6:1 на `#0E1117` и `#151A23`).
- `--accent-gold`: `#FFC46B` — ссылки, активные вкладки, номера шагов, итоговые суммы (контраст > 10:1 на `#0E1117`).
- `--accent-crimson`: `#9E1B1E` (hover `#B22226`) — главный CTA и критические маркеры риска.
- `--border-hairline`: `rgba(255, 255, 255, 0.12)` — тонкие границы поверхностей и разделителей `1px`.
- `--border-strong`: `rgba(255, 255, 255, 0.22)` — границы полей ввода.
- `--status-success`: `#34D399`, `--status-error`: `#F87171`.

## 3. Typography & Cyrillic Pairing
- **Display / Headings (`--font-display`):** `'Cormorant Garamond', Georgia, serif` (веса 500, 600, 700, полный кириллический набор). Придаёт заголовкам статусность, редакционный характер и авторитет классической юридической практики.
- **Body / UI (`--font-sans`):** `'Golos Text', system-ui, sans-serif` (веса 400, 500, 600, 700, полный кириллический набор). Обеспечивает высокую читаемость длинных правовых формулировок и интерфейсных контролов.
- **Numeric Precision:** обязательный `font-variant-numeric: tabular-nums` для всех сумм пошлин, сроков, ИНН, номеров поверенных и калькулятора.
- **Цифры:** обязательный `tabular-nums` для цен, сроков, шагов и смет.
- **Type Scale (без случайных `11px`/`13px`/`15px`):**
  - `H1` Hero: `text-[2rem] sm:text-5xl lg:text-[3.1rem]`, `leading-[1.06]`, `tracking-tight`
  - `H2` Section: `text-3xl sm:text-4xl`, `leading-[1.12]`
  - `H3` Card: `text-lg` / `text-xl`, `font-bold`
  - `Body`: `text-base` (`16px`), `leading-relaxed` (`1.6`)
  - `Small`: `text-sm` (`14px`), `Caption`: минимум `text-xs` (`12px`, `text-[11px]` запрещён)

## 4. Spacing Scale, Surfaces & Anti-Slop Bans (Gate 1)
- **Контейнер:** `max-w-7xl` (`1280px`), отступы `px-4 sm:px-6 lg:px-8`, вертикальный ритм секций `py-10 sm:py-12` (шкала `4 / 8 / 12 / 16 / 24 / 32px`).
- **Жёсткие запреты:**
  1. **Никаких карточек-в-карточках (`nested-cards`):** внутри `rounded-2xl` карточки запрещены вложенные обведённые `rounded-xl` блоки — использовать `1px` разделители (`divide-white/10`), плоские строки без двойных рамок и типографику.
  2. **Никаких боковых полос на скруглённых блоках (`side-tab`):** не сочетать `border-l-2` с `rounded-xl`/`rounded-2xl`.
  3. **Никаких иконок-квадратиков и emoji перед каждым заголовком.**
  4. **Никакого лишнего визуального шума:** один главный фокус на экран, тихий фон и понятные точки входа.
- **Первый экран (Gate 2):**
  - Однострочная шапка (`Header.astro`) с логотипом-щитом BeBrand, лаконичной навигацией, телефоном СПб и кнопкой `Проверить обозначение` (`CheckModal`).
  - Hero с анимациями `SideRays`, заголовком, главным CTA `Рассчитать пошлины 2026` (`btn-sheen`) и стеклянным `HeroQuiz` (`hero-tilt` + `hero-spotlight`), ведущим в `CheckModal`.
- **Motion:** `SideRays`, `btn-sheen`, `hero-tilt`, `hero-spotlight` + `transform`/`opacity` (`150–250ms ease-out`), строго с `@media (prefers-reduced-motion: reduce)`.
