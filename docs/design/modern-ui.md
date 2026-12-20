# Modern UI

Calm, respectful visual language for a Quran school: deep green as the single main color, warm gold as a sparing accent, warm neutral grays.

## Surfaces and elevation

| Level | Use | Style |
| :-- | :-- | :-- |
| flat | page background | `neutral-50`, no shadow |
| card | panels, tables, cards | white, 1px `neutral-200` border, `shadow-card` |
| raised | sticky bars, popovers | white, border, `shadow-soft` |
| overlay | dialogs, toasts, drawer | white + backdrop `neutral-900/50`, `shadow-raised` |

Radius: **16px** cards (`rounded-card`), **12px** controls (`rounded-control`), pills for badges.

## Type

- Page title: 30px semibold (`text-3xl font-semibold tracking-tight`).
- Section title: 18-20px bold (`text-lg` / `text-xl`).
- Body: 16px. Helper text: 14px (`text-sm`).
- Amounts, counts and registration numbers use `tabular-nums`.

## Color

- Primary action: `brand-700` background with white text.
- Gold accent, at most one decorative element per screen: active tab marker, key badge, or the login/sidebar pattern.
- Badges and alerts use the semantic `soft` backgrounds with the matching `strong` text.
- Never `brand-500/600` or `neutral-400/500` for text.

## Layout

- Content max width 1280px (`max-w-7xl`), generous desktop padding.
- Sidebar: icon + label; active item has a soft `brand-50` background and a gold marker on the start edge (mirrored in RTL).
- Slim top bar (56px) with the switches and user chip.

## Motion

- 150-200ms, ease-out; motion uses transform and opacity (drawer translate, dialog scale/fade, toast slide, skeleton shimmer).
- Skeletons replace spinners for lists and cards.
- `prefers-reduced-motion: reduce` disables animations and transitions globally.

## Decoration

One inline-SVG geometric star pattern (under 2KB, white at ~12% opacity) on the login brand panel and the sidebar header only - never on content areas.
