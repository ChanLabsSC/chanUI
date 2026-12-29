<p align="center"><img src="docs/chanui.png" alt="" width="128" height="128"></p>

# ChanUI

One interface kit for the web and for native apps: Svelte 5 in the browser, Slint everywhere else (Rust, C++, JavaScript, Python).

ChanUI ships the same components, design tokens and motion in two places:

- **Web**: Svelte 5 components, npm package `@chanlabs/chanui`.
- **Native**: Slint widgets, written in the `.slint` language. They work in any language Slint supports: **Rust** (crate `chanui`), **C++**, **JavaScript** (Node.js, Deno, Bun) and **Python**.

Both are generated from one file, [`tokens/tokens.json`](tokens/tokens.json), so a colour, a radius or a duration changed there lands everywhere at once. The visual theme is called *Douceur*: soft colours, rounded shapes, Nunito type.

- 101 components: buttons, fields, toasts, navigation, data views, charts, date and time inputs, media libraries, audio and video players, forms, ready-made screens, status pages, mobile patterns.
- Accessible by default: real elements, visible focus ring, 4.5:1 contrast, 44 px targets, keyboard everywhere.
- Calm motion: durations and curves from the tokens, no bounce, reduced motion respected.
- Fully self-hosted: fonts and icons ship with the kit, nothing comes from a CDN.
- English by default, French included, ready for other languages.

**[Website and live gallery](https://chanlabssc.github.io/chanUI/)**

## Web (Svelte 5)

```sh
npm install @chanlabs/chanui
```

Your project needs Svelte 5 and Vite with `@sveltejs/vite-plugin-svelte`.

1. Load the base once, in your entry file. It brings the fonts, the tokens, the page background and the focus ring:

   ```ts
   import '@chanlabs/chanui/style.css';
   ```

2. Place the toast area once, near the root of the app:

   ```svelte
   <script>
     import { Toaster } from '@chanlabs/chanui';
   </script>

   <Toaster />
   ```

3. Use the components:

   ```svelte
   <script>
     import { Button, TextField, toast } from '@chanlabs/chanui';
     let name = $state('');
   </script>

   <TextField label="Service name" bind:value={name} />
   <Button onclick={() => toast({ title: 'Saved', tone: 'success' })}>Save</Button>
   ```

**Theme.** ChanUI follows the system theme. To force one, set `data-chanui-theme="light"` or `"dark"` on `<html>`.

**Language.** Built-in text (close buttons, screen reader labels, date names…) is English. To switch to French:

```ts
import { setMessages, fr } from '@chanlabs/chanui';
setMessages(fr);
```

For another language, pass an object with the same keys as `en` (see [`src/lib/i18n/en.ts`](packages/chanui-web/src/lib/i18n/en.ts)).

**Confirmation.** Place `<ConfirmDialog />` once near the root, then ask from anywhere:

```ts
import { confirm } from '@chanlabs/chanui';
if (await confirm({ title: 'Delete the library?', confirmLabel: 'Delete', danger: true, requiredText: 'library' })) remove();
```

**Undo.** Hide the item, then offer to bring it back. `commit` runs when the toast leaves without “Undo”:

```ts
import { toastUndo } from '@chanlabs/chanui';
toastUndo('Playlist deleted', { undo: () => (playlists = before), commit: () => api.delete(id) });
```

**Density.** Set `data-chanui-density="compact"` on `<html>` for dense desktop screens (36 px controls, mouse only), or `"tv"` for a screen seen from the sofa (controls and text 1.3 times larger).

**Accent from a cover.** The colour is darkened or lightened until it reads at 4.5:1 in both themes. A cover from another domain must be served with CORS headers; otherwise the result is `null` and the theme's accent stays.

```ts
import { accentFromImage, applyAccent } from '@chanlabs/chanui';
applyAccent(await accentFromImage(coverUrl)); // applyAccent(null) goes back
```

**Remote control and gamepad.** Arrows and the D-pad move the focus to the nearest element in that direction; Enter or A activates, B goes back. Buttons placed on a `MediaCard` are skipped: put these actions on the detail page too.

```ts
import { startSpatialNavigation } from '@chanlabs/chanui';
const stop = startSpatialNavigation({ onback: () => history.back() });
```

## Native (Slint)

The native kit is a folder of `.slint` files ([`crates/chanui/ui`](crates/chanui/ui)), with its fonts and icons. Your app imports it as the `@chanui` library. Rust gets it from the crate. The other languages point to the folder; the examples below assume this repository is a git submodule: `git submodule add https://git.shtrdchs.fr/ChanLabs/chanUI third_party/chanui`. Slint must be **1.19** or later in the 1.x line.

### Rust


1. Dependencies. Slint must be **1.19**, like ChanUI:

   ```toml
   [dependencies]
   chanui = "0.1"
   slint = { version = "1.19", default-features = false, features = ["std", "compat-1-2", "accessibility", "backend-winit", "renderer-skia"] }

   [build-dependencies]
   slint-build = "1.19"
   ```

2. `build.rs`. ChanUI publishes the path of its components in `DEP_CHANUI_UI`; pass it to the Slint compiler:

   ```rust
   fn main() {
       let chanui = std::path::PathBuf::from(std::env::var("DEP_CHANUI_UI").expect("add chanui to [dependencies]"));
       let config = slint_build::CompilerConfiguration::new()
           .with_library_paths(std::collections::HashMap::from([("chanui".to_string(), chanui.join("index.slint"))]));
       slint_build::compile_with_config("ui/app.slint", config).expect("ui/app.slint does not compile");
   }
   ```

3. In your `.slint` files:

   ```slint
   import { ChanTheme, Button, TextField } from "@chanui";

   export component App inherits Window {
       default-font-family: "Nunito";
       background: ChanTheme.background;
       VerticalLayout {
           padding: 32px;
           spacing: 16px;
           TextField { label: "Service name"; }
           Button { text: "Save"; }
       }
   }
   ```

4. In `main.rs`: `slint::include_modules!();` as in any Slint project.

[`crates/chanui-example`](crates/chanui-example) is a small app wired exactly this way: `cargo run -p chanui-example`.

**Theme.** `ChanTheme.dark` follows the system. Force it with `app.global::<ChanTheme>().set_dark(true);`. `ChanTheme.density` takes `ChanDensity.compact`, `normal` or `tv`.

**Language.** Built-in text is English. The French translation is in [`crates/chanui/translations/fr/LC_MESSAGES/chanui.po`](crates/chanui/translations/fr/LC_MESSAGES/chanui.po). Slint names translation files after the crate that compiles the `.slint` files, so:

1. Copy it to `translations/fr/LC_MESSAGES/<your-crate-name>.po` in your app (or merge it into your own file).
2. In `build.rs`, add `.with_bundled_translations("translations")` to the configuration.
3. After creating your window, call `slint::select_bundled_translation("fr")`.

**Shared logic.** The `chanui::data` module holds the pure logic behind some components: text diff, trend line, flattened tree.

### C++

With CMake and Slint’s `slint_target_sources`:

```cmake
find_package(Slint 1.19 REQUIRED)
add_executable(my_app main.cpp)
target_link_libraries(my_app PRIVATE Slint::Slint)
slint_target_sources(my_app ui/app.slint
    LIBRARY_PATHS chanui=${CMAKE_CURRENT_SOURCE_DIR}/third_party/chanui/crates/chanui/ui/index.slint)
```

Then `#include "app.h"` and use `App::create()` as in any Slint C++ project. The `.slint` files are the same as in the Rust example above.

### JavaScript

```js
import * as slint from "slint-ui";

const ui = slint.loadFile("ui/app.slint", {
  libraryPaths: { chanui: "third_party/chanui/crates/chanui/ui/index.slint" },
});
const app = new ui.App();
await app.run();
```

### Python

```python
import slint

ui = slint.load_file("ui/app.slint", library_paths={"chanui": "third_party/chanui/crates/chanui/ui/index.slint"})
app = ui.App()
app.run()
```

In every language, the theme global is the same: set `ChanTheme.dark` from your code to force a theme, and load `translations/` the way Slint documents it for that language to get French.

### Native differences

- Lists (tags, sortable list, file tree): the app owns the data and changes it when the component asks (`added`, `removed`, `moved`, `toggle`…).
- Files: the drop zone opens on click or keyboard; Slint 1.19 does not receive files dragged from the system yet.
- Audio player: interface only; the app plays the sound.
- QR code: the app provides the code path (`qr-path`); any QR encoder for your language is enough.
- `Combobox`: the app filters the options when `search` fires (`chanui::media::search_key` ignores accents in Rust).
- `Lyrics`: `chanui::media::parse_lrc` reads LRC files in Rust.
- Accent from a cover: give the result of `chanui::accent::dominant` then `readable` to `ChanTheme.custom-accent`, and compute it again when the theme changes.
- Remote control: Slint does not know where elements are on screen, so in `RemoteScope` down and right go to the next element, up and left to the previous one; `MediaGrid` moves in two dimensions. Connect `move-focus` to `chanui::remote::move_focus`.
- Gamepad: ChanUI does not read it. Use a crate such as `gilrs` and pass each button to `chanui::remote::press`.
- `Table`: the app sorts the rows (`sorted`) and keeps the checked ones (`row-checked`, `all-checked`); the buttons for them are children.
- `Chart` and `CodeBlock`: the figures and the coloured lines come from `chanui::data::chart` and `chanui::code::highlight` in Rust.
- `VideoPlayer`: interface only; the app decodes the video and gives each picture in `frame`.
- `SettingsPage`: for the search, export `ChanSearch` from your `.slint` file and connect it once: `app.global::<ChanSearch>().on_matches(|text, query| search_key(&text).contains(&search_key(&query)))`.
- `OnScreenKeyboard`: for the backspace key, export `ChanKeyboard` from your `.slint` file and connect it once: `app.global::<ChanKeyboard>().on_without_last(|text| chanui::text::without_last(&text).into())`. Until then, backspace empties the text.
- `SplitPane`: Slint has a single place for children, so you place the two panels with `first-size`, `second-start` and `second-size`.
- `SelectionBar`: place it at the bottom of the list yourself. `HeroBanner`: two buttons at most (`action-text`, `second-text`).
- `Heatmap`: the app gives the days, starting on a Monday, and the months; `chanui::data::heat_levels` computes the levels.
- `Waveform`: `chanui::media::peaks` turns samples into bars. `AlphabetRail`: `chanui::text::letters` tells which letters have items.
- `MonthCalendar`: the app gives the events of the shown month, one entry per day, again each time `month-changed` fires.
- `RuleBuilder`: the app gives the choices and changes them when another app, event or action is chosen; inserted fields go to the end of the text.
- `MarqueeText`: does not see the pointer (it would take the clicks of its row); bind `paused` to the hover of the row.
- Undo and past notifications: `ToastStack` calls `action`, then `dismissed`; the app puts the item back, and fills `NotificationCenter` itself.
- The `chanui::data`, `code`, `accent`, `media`, `text` and `remote` helpers (diff, chart, trend line, tree, code, colours, lyrics) exist in Rust only; in other languages, compute these values yourself or use the web kit’s `data.ts` as a reference.

### Slint licence

ChanUI itself is MIT. Slint, which the native kit is built on, has its own licence: GPLv3, a royalty-free licence for desktop apps (with attribution), or a paid licence. Read [Slint's licensing](https://slint.dev/pricing) before you ship a native app, whatever language it is written in.

## Components

The same names on web and native, unless noted.

| Family | Components |
| --- | --- |
| Actions and input | `Button`, `TextField`, `TextArea`, `Select`, `Checkbox`, `Radio`, `Switch`, `Spinner` |
| Feedback | `Toaster` + `toast()` (web) / `ToastStack` (native), `Alert`, `Badge`, `Counter` (native), `ProgressBar`, `Skeleton`, `Tooltip`, `EmptyState` |
| Navigation | `TopBar`, `Sidebar` (left or right, names under the icons, floating) and `NavBar` (native) or `side="top"` (web), `Tabs`, `Segmented`, `Breadcrumb`, `Pagination`, `Menu`, `Modal`, `CommandPalette` |
| Content | `Card` (+ `CardButton` native), `List` (web) / `ListFrame`, `ListRow`, `ListText` (native), `Avatar`, `AvatarGroup` |
| Interactive | `Accordion`, `ChatBubble`, `DropZone`, `AudioPlayer` |
| Data | `LogViewer`, `StatCard`, `Gauge`, `FileTree`, `DiffViewer` |
| Advanced input | `DatePicker` (day or range), `TimeField`, `Stepper`, `Slider` (single, range, steps), `TagInput`, `SortableList` |
| Library | `MediaCard`, `Combobox` (search in long lists), `FilterChips`, `VirtualList` (web: list or grid) / `VirtualList` and `MediaGrid` (native) |
| Structure | `AppShell` (sidebar, or bottom tabs when narrow), `Form`, `ConfirmDialog` (+ `confirm()` web), `SettingGroup`, `SettingRow` |
| Media | `NowPlayingBar`, `Lyrics`, `Lightbox` |
| Tables and panels | `Table` (sort, checked rows), `Popover`, `Drawer` |
| Small components | `PasswordField`, `NumberField`, `CopyField`, `Kbd`, `Rating`, `CodeBlock`, `OnScreenKeyboard` (text or digits) |
| Servers and tasks | `Chart` (bars or line), `Timeline`, `ServiceStatus`, `JobQueue` |
| Video and rows | `VideoPlayer` (chapters, subtitles, audio tracks), `Carousel` |
| Full screens | `ProfilePicker`, `PasswordGate` (asks for the password of a protected service), `SettingsPage` (sections and search), `LibraryView` (search, sort, filters, grid or list), `DetailPage` |
| Music and requests | `TrackList`, `Waveform`, `HeroBanner`, `RequestStatus` |
| Messages, panels, long lists | `MessageComposer`, `SplitPane`, `SelectionBar`, `AlphabetRail`, `MarqueeText` |
| Activity and quick input | `Heatmap`, `SplitButton`, `PinInput`, `InlineEdit` |
| Planning and automations | `MonthCalendar`, `RuleBuilder` (+ `newRule()` web) |
| Shared behaviours | `NotificationCenter`, `ConnectionBanner`, `ShortcutsDialog`, `toastUndo()` (web), display density |
| Pages and mobile | `StatusPage` (404, 500, session expired, access denied, no VPN), `WelcomeScreen`, `ContextMenu`, `BottomTabs`, `BottomSheet`, `Tour`, `QrPairing` |

When in doubt about a component's properties, the gallery and the component's source file are the reference. Moving an existing app over? See [docs/adapting-an-app.md](docs/adapting-an-app.md).

## Rules the kit follows

If you build on ChanUI or contribute to it, keep to these:

- **Tokens only**: no hard-coded colour, size, radius, shadow or duration. Web: `--chanui-…` variables. Native: `ChanTheme`, `ChanSize`, `ChanSpace`, `ChanRadius`, `ChanType`, `ChanMotion`.
- **Icons**: Lucide only, stroked. Web: `@lucide/svelte`. Native: `ChanIcons`; to add one, list it in `scripts/sync-assets.mjs` and run `pnpm assets`.
- **Accessibility**: real interactive elements, a name for every icon button, 44 px targets, everything doable from the keyboard, state never shown by colour alone.
- **Motion**: only token durations and curves, no bounce, exits a little shorter than entrances.
- **Every component exists in both kits**, written in the same change.

## Repository

```
tokens/              tokens.json (source of truth) and the generator
packages/chanui-web/ Svelte 5 package, website and web gallery (site/)
crates/chanui/       Slint widgets, native gallery, French translation
crates/chanui-example/ small native app that uses the kit like a real one
scripts/             font and icon sync for the native kit
```

Development (needs Node with pnpm, and Rust):

```sh
pnpm install
pnpm tokens            # regenerate tokens.css and tokens.slint
pnpm galerie           # website and web gallery (Vite dev server)
pnpm test:web          # unit tests, then browser tests
pnpm galerie:natif     # native gallery (French demo content)
cargo test -p chanui
```

## License

[MIT](LICENSE). Fonts: Nunito and JetBrains Mono (SIL Open Font License). Icons: Lucide (ISC).
