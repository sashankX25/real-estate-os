# Design System

Architectural, editorial visual language inspired by natural limestone, travertine stone, deep canopy greenery, and burnished bronze.

## Color Tokens (`src/styles/tokens.css`)

| Role | Token | Hex | Usage |
| --- | --- | --- | --- |
| Canvas | `--re-canvas` | `#FAF8F4` | Global warm ivory page surface |
| Surface | `--re-surface` | `#FFFFFF` | Cards and interactive panels |
| Surface Muted | `--re-surface-muted` | `#F2EFE8` | Alternating editorial section bands |
| Surface Deep | `--re-surface-deep` | `#15251F` | High-contrast dark bands / footer |
| Primary Brand | `--re-brand` | `#1A3128` | Buttons, logo mark, key headings/accents |
| Accent | `--re-accent` | `#946F37` | Overlines, focus outlines, subtle highlights |
| Ink | `--re-ink` | `#1A1C1A` | Primary copy |
| Ink Secondary | `--re-ink-secondary` | `#484F49` | Supporting prose |
| Ink Muted | `--re-ink-muted` | `#636B64` | Captions and metadata |
| Border | `--re-border` | `#E2DDD2` | Structural hairline dividers |

### Masterplan Semantic Statuses

| Status | Token | Hex | Soft Background |
| --- | --- | --- | --- |
| Available | `--re-status-available` | `#266047` | `#E6F0EB` |
| Reserved | `--re-status-reserved` | `#9A6D20` | `#F6EEDF` |
| Sold | `--re-status-sold` | `#8E3B33` | `#F6E7E5` |
| Blocked / Neutral | `--re-status-neutral` | `#5E6660` | `#ECEAE4` |

## Typography

- **Display (`--re-font-display`):** Cormorant Garamond (`400–700`) — architectural headings and editorial statements.
- **Body / UI (`--re-font-sans`):** Plus Jakarta Sans (`400–700`) — clean, legible body copy, navigation, forms, and UI labels.
- **Monospace (`--re-font-mono`):** JetBrains Mono (`400–500`) — plot codes, token IDs, dimensions, and system metadata.

## Spacing, Radii & Elevation

- Container max width: `80rem` (`1280px`); narrow reading width: `60rem` (`960px`); header height: `4.5rem` (`72px`).
- Subtle architectural radii: `xs` `4px`, `sm` `6px`, `md` `10px`, `lg` `14px`.
- Soft, warm shadows (`--re-shadow-xs`, `--re-shadow-sm`, `--re-shadow-md`).

## Responsive Breakpoints

Standard Tailwind CSS v4 mobile-first breakpoints: `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), `xl` (`1280px`), `2xl` (`1536px`).

## Motion Guidelines

- Shared easing: `--re-ease-out` / `MOTION_EASE.editorial` (`[0.22, 1, 0.36, 1]`).
- Restrained micro-interactions (`160–280ms`) and editorial reveals (`<= 600ms`).
- All animations gracefully degrade to instant state changes under `prefers-reduced-motion: reduce`.
