# Ink Field

> Extracted from one site across 2 pages (a product download landing page and its downloads hub), light theme plus the declared attribute-driven dark theme. Measured with computed styles, declared CSS variables and forced `:hover` / `:focus-visible` / `:active` states. The sans family has been swapped to **Calibre**, and the colour has been rebranded with the **brand red `#F06543`** plus a derived **deep teal** second accent, both at the user's request. Those values are tagged `inferred` (user-supplied) or `derived` (computed shades).

## Essence

Black ink on white paper, with one warm red signal. The chrome stays monochrome: black text, translucent-black surfaces and hairlines, and regular-weight headlines with slightly negative tracking. The brand red marks the single most important action on a screen, and deep teal carries secondary emphasis and information. Large, flat pastel blocks (sage, slate) still hold the content. It feels confident and editorial. Hierarchy comes from size and space, and colour is used sparingly enough that it means something.

## Coverage

- Pages examined: product download landing page (hero, embedded preview, three-up feature cards on a colour block, FAQ accordion, sign-up form, footer) and the downloads hub.
- Captured: light theme, the declared dark theme variables, forced hover/focus/active on 12 interactive elements, transitions.
- Not captured: open menus/dropdowns, authenticated views, one cross-origin stylesheet (state rules and keyframes may be incomplete), and dark theme in actual use (it is opt-in via `data-theme="dark"`, not `prefers-color-scheme`).

## Color

The palette is defined almost entirely as **black or white mixed with transparency**. Neutrals are alpha steps, so the same tokens work on any coloured block.

### Backgrounds & surfaces
- `--color-bg` `#ffffff` (measured): page.
- `--color-surface` `rgba(0,0,0,.04)` (measured): cards, the grey band behind the hero preview.
- `--color-surface-hover` `rgba(0,0,0,.08)` (measured): transparent-button hover.
- `--color-input-bg` / `--color-badge-bg` `rgba(0,0,0,.08)` (measured): filled inputs, mono badges.
- `--color-block-sage` `#95b9ac` · `--color-block-slate` `#afbccf` (measured): full-bleed section and banner fills. Treat these as content colour, not UI colour.
- `--color-chip` `#e2e2e2` (measured): circular icon buttons in the footer.

### Text
- `--color-text` `#000000` (measured): everything, including links.
- `--color-text-muted` `rgba(0,0,0,.54)` (measured): secondary copy and placeholders.
- `--color-text-label` `#697485` (measured): a cool slate used only for the mono uppercase column headings in the footer. It is not declared as a variable.

### Brand ramps
OKLCH ramps built around the brand red. Chroma is held and lightness is stepped, so every shade reads as the same hue (derived).

| Step | Red | Teal |
|---|---|---|
| 50 | `#ffede8` | `#d9f5f4` |
| 100 | `#ffdbd1` | `#b9e9e6` |
| 300 | `#faa48f` | `#6ccac6` |
| 500 / 600 | **`#f06543`** (brand, red-500) · `#dc5331` (red-600) | **`#005a58`** (teal-600) |
| 700 | `#bd4426` | `#004847` |

The teal (hue 192°) sits directly opposite the red (35°) on the colour wheel. It is also deeper and quieter than the red, so the two never compete. It shares a family with the sage block, so the existing content colours still fit.

### Accent & interaction
- `--color-accent` `#f06543` (inferred: brand) · hover/active `#dc5331` (derived) · `--color-on-accent` **white, medium weight** (inferred: user choice). White on the brand red is 3.16:1 (3.94:1 on hover). That is below AA for normal text: AA large needs 24px, or 18.66px bold, and a medium weight doesn't count as bold. Black would reach 6.65:1 if strict AA is ever required.
- `--color-accent-text` `#bd4426` (derived): use this, not `accent`, whenever red is the **text** colour on white or light surfaces (5.23:1). Use it for eyebrows, link hover and small labels.
- `--color-accent-subtle` `#ffede8` (derived): tinted callouts, selected rows.
- `--color-accent-2` `#005a58` (inferred: chosen) · hover `#004847` · `--color-on-accent-2` white (8.07:1) · `--color-accent-2-subtle` `#d9f5f4` (derived). Use it for secondary emphasis, badges, info states and the second data series. Keep it off primary CTAs.
- `--color-neutral-strong` `#000000` · hover `rgba(0,0,0,.85)` (measured): the source's black button, kept as the neutral solid button for secondary-but-solid actions.
- **Usage rule:** one red action per view. If two actions compete, the second becomes neutral-strong or secondary, never a second red.
- `--color-border` `rgba(0,0,0,.16)` · `--color-border-strong` `rgba(0,0,0,.4)` (measured): hairlines and the secondary-button ring, rest and hover.
- `--color-focus-ring` `#000000` (measured): dashed, see Interactive states.
- `--color-highlight` `#ffdbd1` (derived, red-100): skip-link focus fill. It replaces the source's lime `#e4ff97`, which clashed with the red.

### Semantic
- `--color-error` `#972121` on white text (measured). It is darker and cooler than the brand red, so errors don't read as branding.
- `--color-info` → `accent-2` teal (derived). No success or warning colours are defined.

### Dark theme
Applied with `[data-theme="dark"]` (measured). bg `#000`, text `#fff`, muted `rgba(255,255,255,.54)`, surface `rgba(255,255,255,.08)`, border `rgba(255,255,255,.16)` / `.54`, error `#ffb3b3` on black. Brand accents on dark: red stays `#f06543` with white medium text and hovers darker to `#dc5331`, as in light, and `accent-text` becomes `#faa48f` (10.8:1). Teal lifts to `#6ccac6` with black text (10.9:1). Subtle tints become 16% alpha washes. `neutral-strong` inverts to white.

### Contrast
- Text on bg: 21:1. Muted text on bg: 4.6:1 (AA, just). Label slate `#697485` on white: 4.7:1 (AA, body sizes).
- Black text on sage `#95b9ac`: 9.8:1. On slate `#afbccf`: 10.9:1.
- White on error `#972121`: 8.2:1.
- White on red-500 `#f06543`: 3.16:1 (**AA large text only**: 24px+, or bold at 18.66px+). White on red-600 hover: 3.94:1. Black on red-500 would be 6.65:1.
- `accent-text` `#bd4426` on white: 5.23:1 (AA). The brand red as text on white is 3.16:1, so avoid it for body-size text.
- White on teal-600: 8.07:1. Teal-600 on red-100: 6.3:1.

## Typography

### Families
- Heading / body / UI: `"Calibre", "Hanken Grotesk", system-ui, sans-serif` (inferred: user choice). The source uses one proprietary variable sans for everything. **Calibre is a commercial face and needs a licence.** Free stand-ins with similar narrow, grotesque proportions: Hanken Grotesk, Figtree.
- Mono: `ui-monospace, "SF Mono", "JetBrains Mono", menlo, monospace` (inferred). The source uses a proprietary mono for eyebrows, badges and labels. Calibre has no mono companion. JetBrains Mono (free) is the closest open fit.
- Font files live in `fonts/` with `fonts/calibre.css`. Only **300, 800 and 900** are present, so see Known gaps.

### Scale
Median step ratio ≈1.25 (measured). Headlines stay at regular weight with tight tracking. Body text sits slightly lighter than regular.

| Token | Size | Weight | Line height | Tracking | Usage | Evidence |
|---|---|---|---|---|---|---|
| `display` | 72px | regular | 1 | -0.02em | hub page hero | measured |
| `h1` | 56px | regular | 1.1 | -0.015em | page hero, FAQ title | measured |
| `h2` | 32px | regular | 1.3 | -0.01em | section titles, FAQ questions | measured |
| `h3` | 24px | medium | 1.35 | -0.01em | card titles | measured |
| `lead` | 18px | light | 1.4 | 0 | hero subtitle, nav, footer links | measured |
| `body` | 16px | light | 1.45 | -0.12px | default copy | measured |
| `small` | 14px | light | 1.45 | 0 | card body copy | measured |
| `caption` | 12px | regular (mono) | 1 | 0.05em, uppercase | eyebrows, badges | measured |
| `button` | 16px | regular | 1.45 | 0 | buttons (hero CTA uses 18px) | measured |

Weights: source body weights 320–340 map to Calibre `light` 300. 400 maps to `regular`, 520–540 to `medium` 500, and 580 to `bold` 600 (measured, remapped).

### Treatments
- Eyebrows and badges are **mono, uppercase, 12px, +0.05em**, sitting in an 8%-black pill with 4px radius.
- Body links are underlined black. On hover they turn `accent-text` red (derived). Nav and footer links are plain and gain an underline on hover.
- Eyebrows may use `accent-text` red instead of muted text to tie a section to the brand. Use them sparingly.
- Inline "Install extension →" links pair an underline with a trailing arrow.

## Spacing & layout

Base unit 4px with a few half-steps (measured from declared `--space-*`). The source names steps by pixel value. Here they are numbered.

| Token | px | | Token | px |
|---|---|---|---|---|
| `--space-1` | 4 | | `--space-7` | 32 |
| `--space-2` | 6 | | `--space-8` | 40 |
| `--space-3` | 8 | | `--space-9` | 56 |
| `--space-4` | 12 | | `--space-10` | 64 |
| `--space-5` | 16 | | `--space-11` | 80 |
| `--space-6` | 24 | | `--space-12` | 120 |

`--space-button-x` 22px (measured) is off-scale but used on every button. Content max-width is 1520px, with a 12-column grid, 16px gutters and 40px page margins at desktop (measured). Form column is 420px. The density is airy: 80–120px between sections, generous centred heroes, and cards that rely on space rather than borders.

## Shape & elevation

Small, consistent corners and almost no shadow.
- Radius: `xs` 2px (inline focus targets), `sm` 4px (badges, inputs), `md` 8px (**all buttons**), `lg` 16px / `xl` 24px (declared, larger frames), `full` 9999px (icon/close buttons). All measured.
- Lines are drawn as box-shadows: `--shadow-rule` `0 1px 0 rgba(0,0,0,.16)` under the sticky header, and `--shadow-ring` `inset 0 0 0 1px rgba(0,0,0,.16)` on secondary buttons (measured).
- Elevation `--shadow-sm` `0 4px 32px rgba(0,0,0,.1)` and `--shadow-md` `0 24px 70px rgba(0,0,0,.1)` are declared for popovers but were not seen in use on these pages (measured, declared only).

## Interactive states

### Buttons
- **Primary**: brand red fill `accent`, **white medium** text (`font-weight-medium`), 8px radius, padding 12px 22px. Hover and active are `accent-hover` `#dc5331`. Transition `background, box-shadow 180ms ease-out`. (shape and motion measured; colour derived)
- **Neutral solid**: the source's black fill with white text, hover `rgba(0,0,0,.85)` (measured).
- **Secondary**: transparent with a 1px inset ring at 16% black, which goes to 40% on hover. Same padding and radius. (measured)
- **Icon / close**: round black or translucent, with the hover fill at white 16% on dark. (measured)
- **Disabled**: `--opacity-disabled` 0.4 (inferred: none on the pages).

### Focus
`outline: 2px dashed currentColor; outline-offset: 4px` on every link and button (measured). It goes white on dark fills and uses a -2px offset with a red-100 fill on the skip link. The ring stays black on red buttons (6.65:1). This is a signature detail, so keep it dashed.

### Links
Black. Body links are underlined. Nav and footer links get an underline on hover, with no colour change (measured).

### Form inputs
Filled at 8% black, 4px radius, no border, with a mono uppercase micro-label inside the field (observed). Placeholder uses the muted text colour (measured).

## Motion

### Principles
Quick and quiet. Most changes are 180ms ease-out colour or ring shifts. Nothing bounces.

### Patterns
- Button/background/ring: `--duration-fast` 180ms `--easing-standard` ease-out (measured, 31 uses).
- Accordion padding and small transforms: `--duration-base` 250ms ease (measured).
- Section background swaps: `--duration-slow` 400ms `cubic-bezier(.8,0,.2,1)` (measured).
- Nav hover reveals a highlight bar that slides from `translateY` with `scaleY` (measured from rules).

## Design principles

1. **Ink chrome, one red signal.** The interface is black and white. Brand red marks the one action that matters, and teal supports it.
2. **Hierarchy by size, not weight.** Big type stays regular, and body copy is a touch light.
3. **Alpha over greys.** Every neutral is black or white at a fixed opacity, so it works on any block colour.
4. **Visible, distinctive focus.** The dashed outline is part of the identity.
5. **Space as structure.** Few borders, no card shadows, and large section padding.

## Known gaps

- **Calibre weights**: licensed files exist for 300, 800 and 900. Medium (500) uses Klim's **test** file `test-calibre-medium.woff2`, so swap in the licensed Medium before publishing. `regular` (400) still renders with the 300 file, and `bold` (600) with the 800 file. Add Calibre Regular to `fonts/` (a stub is commented in `calibre.css`).
- **Optical size**: Calibre is narrower with a smaller x-height than the source sans. At the same pixel size, lead and body text read slightly smaller. Consider +1–2px on `lead`/`body` if it feels tight.
- Specimen cards show the template's default shadow. Source cards are flat.
- The specimen's eyebrow uses `accent` (`#f06543`) directly, which is 3.16:1 on white. Real usage should take `accent-text`.
- Menus, dropdown panels and modals were not opened or captured.

## Implementation notes

- Import `fonts/calibre.css`, then `tokens.css`. Values come from `tokens.json` (W3C format, evidence in `$extensions.dse`).
- The source structured variables in three layers: primitives (`space-*`, `radius-*`, `typography-size-*`), `theme-*` semantic colours swapped per theme, and per-breakpoint size overrides. This snapshot is the 1440px desktop.
- Dark theme is opt-in in the source: `[data-theme="dark"]`. The generated `tokens.css` also switches on `prefers-color-scheme: dark`. Delete that media block to match the source exactly.
- Draw outlines with inset box-shadows, not borders, so buttons don't shift size on hover.
