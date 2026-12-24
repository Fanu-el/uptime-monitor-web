# Echo design system

## Product intent

Echo is a calm, information-dense uptime console. The dashboard should answer “are my services healthy?” first, then show recent performance and incident context. Monitor setup and inventory live on their own page.

## Visual foundations

The code-level source of truth is [`src/app/tokens.css`](./src/app/tokens.css). It separates primitive palette values (`--echo-palette-*`) from semantic application roles (`--echo-color-*`) and defines typography, spacing, radius, elevation, motion, and z-index tokens. Tailwind v4 utilities are mapped to those tokens in the file’s `@theme inline` block. Page styles consume the palette tokens; shared primitives consume palette and type tokens. Add new values there instead of adding raw color values to page CSS.

```css
.custom-panel {
  color: var(--echo-color-text-primary);
  background: var(--echo-color-surface);
  border-color: var(--echo-color-border);
  border-radius: var(--echo-radius-card);
  padding: var(--echo-space-4);
}
```

The same semantic values are available as Tailwind utilities such as `bg-brand`, `text-text-primary`, `rounded-card`, and `font-echo-semibold`.

- **Canvas:** warm neutral `#f5f5f1`; cards use white surfaces with quiet green-gray borders.
- **Brand:** deep evergreen `#386b59`, supported by pale sage and lime accents. Green indicates healthy, coral red indicates outages, amber indicates caution, and gray indicates paused or unavailable.
- **Typography:** use `--echo-font-*`, `--echo-line-height-*`, and the shared `AppText` variants (`display`, `title`, `heading`, `subheading`, `body`, `body-sm`, `label`, `caption`, `overline`) to keep hierarchy consistent. Use tabular numerals for response times and availability values.
- **Spacing:** use the `--echo-space-*` scale with a 4px base rhythm; common gaps are 8, 12, 16, 24, and 32px. Shape comes from `--echo-radius-*` tokens.
- **Surfaces:** subtle 1px borders and low-contrast shadows. Reserve stronger elevation and backdrop blur for dialogs.
- **Motion:** brief state transitions; motion should not distract from status data. The small live indicator may pulse.

## Navigation and page roles

The product uses a horizontal app header with separate routes:

- `/` is the fleet overview. It contains aggregate uptime metrics, response activity, fleet health distribution, and recent incidents. It does not render the monitor inventory.
- `/monitors` is where administrators search, filter, create, edit, pause, resume, and delete monitors.
- `/incidents` contains the cross-monitor incident timeline.
- `/status` is the public read-only status page.

Each page should have a clear title, short context, and one primary action where relevant. Use links for route navigation; reserve in-page anchors for meaningful long-page sections only.

## Shared components

- `AppText` provides semantic text elements, named token-backed type variants, tones, and weights.
- `Button` provides token-backed primary, secondary, ghost, danger, and subtle variants with visible focus and disabled states.
- `Card`, `CardHeader`, `CardBody`, `Badge`, and `Input` are shared UI primitives in `src/components/ui`.
- `WorkspaceHeader` and `WorkspacePage` provide consistent authenticated navigation and layout in `src/components/workspace`.
- Page-specific panels and charts can compose these primitives; they should not redefine brand colors or basic control behavior.

## Data and accessibility

- Pair status color with a text label or icon; never convey state through color alone.
- Keep headings in a logical order and use landmarks for the header, navigation, main content, and footer.
- Give icon-only controls accessible names, preserve visible keyboard focus, and use readable contrast for small text.
- Keep monitor names and endpoints readable at narrow widths; move secondary metadata below rather than shrinking primary labels.
- Charts need a text label or accessible description, and failure points should remain visually distinct from successful checks.
