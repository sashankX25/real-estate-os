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
| Accent | `--re-accent` | `#7B5822` | Antique bronze overlines, focus outlines (`6.07:1` on canvas, `5.61:1` on muted) |
| Ink | `--re-ink` | `#1A1C1A` | Primary copy (`16.16:1` on canvas) |
| Ink Secondary | `--re-ink-secondary` | `#3E4640` | Supporting prose (`9.19:1` on canvas) |
| Ink Muted | `--re-ink-muted` | `#535B54` | Captions and metadata (`6.62:1` on canvas) |
| Border | `--re-border` | `#DDD7CB` | Structural hairline dividers |

### Masterplan Semantic Statuses

| Status | Token | Hex | Soft Background |
| --- | --- | --- | --- |
| Available | `--re-status-available` | `#1F553E` | `#E6F0EB` (`7.43:1`) |
| Reserved | `--re-status-reserved` | `#7D5411` | `#F6EEDF` (`5.79:1`) |
| Sold | `--re-status-sold` | `#853129` | `#F6E7E5` (`7.08:1`) |
| Blocked / Neutral | `--re-status-neutral` | `#4B534D` | `#ECEAE4` (`6.60:1`) |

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
