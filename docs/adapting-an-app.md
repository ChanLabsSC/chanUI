# Moving an existing app to ChanUI

Setup is in the [README](../README.md). This page is about switching an app that already exists.

The goal is to **change how the app looks, and nothing else**.

## What changes

Only interface elements:

- a home-made button becomes `Button`;
- anything clickable that acts as a button without being one (clickable text or icon, clickable block, a link that runs an action instead of opening a page) also becomes a `Button`: same place, same action, same text;
- a field becomes `TextField`, `Select`, `Checkbox`…;
- a notification becomes `toast(…)` (web) or `ToastStack` (native);
- a confirmation window becomes `Modal`;
- hard-coded colours, sizes, radii and fonts become ChanUI tokens.

## What does not change

- **Layout**: element order and placement, columns, grids, spacing between blocks, screen structure and navigation between screens.
- **Behaviour**: what each button does, validation, network calls, displayed data, existing keyboard shortcuts.
- **Text** (labels, messages), except to fix an obvious typo.
- **Internals**: logic, data models, file and module layout.

If an element has no ChanUI equivalent, keep it and only apply the tokens to it (colours, radii, fonts).

## How to proceed

1. Wire ChanUI in (see the README) and check the app starts as before.
2. Go **screen by screen**: replace the elements, then run the app.
3. Check each screen as a user would:
   - real clicks;
   - keyboard navigation (Tab, Enter, Escape, arrows);
   - light and dark theme;
   - a narrow window.
4. One small commit per screen, with a message that says what changed.

## Common mappings

| Home-made element | ChanUI |
| --- | --- |
| button, link that acts | `Button` (variants: primary, secondary, ghost, danger) |
| icon-only button | `Button` with no text and a `label` (required) |
| text, password or search field | `TextField` |
| multi-line text | `TextArea` |
| drop-down list | `Select` |
| checkbox, radio button, switch | `Checkbox`, `Radio`, `Switch` |
| message inside the page | `Alert` |
| notification that comes and goes | `toast(…)` on the web, `ToastStack` native |
| confirmation window | `Modal` |
| "…" menu | `Menu` |
| tabs | `Tabs`; short exclusive choice: `Segmented` |
| top bar, sidebar | `TopBar`, `Sidebar` |
| table, list | `Table`, `List` (web) / `ListFrame` + `ListRow` (native) |
| framed block | `Card` |
| status label | `Badge` |
| loading | `Spinner`, `ProgressBar`, `Skeleton` |
| empty list | `EmptyState` |
