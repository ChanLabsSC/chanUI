<script lang="ts">
  import { Copy, MoreHorizontal } from '@lucide/svelte';
  import {
    Alert, Avatar, Badge, Button, Card, ChatBubble, DatePicker, Gauge, LogViewer, Menu, ProgressBar, Segmented, StatCard,
    Switch, Tabs, TextField, TimeField, Toaster, toast, type LogEntry,
  } from '../src/lib';
  import { REPO_URL } from './links';

  let theme = $state('system');
  $effect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-chanui-theme');
    else document.documentElement.setAttribute('data-chanui-theme', theme);
  });

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Copied', tone: 'success' });
    } catch {
      toast({ title: 'Could not copy', description: 'Select the text and copy it by hand.', tone: 'error' });
    }
  }

  // Sign-in card
  let email = $state('');
  let signingIn = $state(false);
  function signIn(e: SubmitEvent) {
    e.preventDefault();
    signingIn = true;
    setTimeout(() => {
      signingIn = false;
      toast({ title: 'Signed in', description: email || 'Welcome back.', tone: 'success' });
    }, 800);
  }

  // Notification settings
  let notify = $state({ deploys: true, failures: true, digest: false });

  // Team
  const team = [
    { name: 'Alice Martin', email: 'alice@example.com', role: 'Owner', tone: 'accent' as const },
    { name: 'Bruno Costa', email: 'bruno@example.com', role: 'Admin', tone: 'info' as const },
    { name: 'Chloé Durand', email: 'chloe@example.com', role: 'Viewer', tone: 'neutral' as const },
  ];

  // Maintenance window
  let day = $state<string>();
  let time = $state('03:00');

  const logs: LogEntry[] = [
    { time: '09:12:04', level: 'info', source: 'deploy', message: 'Building image api:2.4.0' },
    { time: '09:12:31', level: 'debug', source: 'deploy', message: 'Layer 3/7 reused from cache' },
    { time: '09:13:02', level: 'info', source: 'deploy', message: 'Image pushed to the registry' },
    { time: '09:13:40', level: 'warn', source: 'proxy', message: 'Certificate valid for 6 more days' },
    { time: '09:14:05', level: 'error', source: 'db', message: 'Connection refused (timed out after 30 s)' },
  ];

  let platform = $state('web');
  const install = {
    web: {
      cmd: 'npm install @chanlabs/chanui',
      code: `<script>
  import '@chanlabs/chanui/style.css';
  import { Button, TextField, Toaster, toast } from '@chanlabs/chanui';
  let name = $state('');
<\/script>

<Toaster />
<TextField label="Service name" bind:value={name} />
<Button onclick={() => toast({ title: 'Saved', tone: 'success' })}>
  Save
</Button>`,
    },
    rust: {
      cmd: 'cargo add chanui slint && cargo add --build slint-build',
      code: `import { ChanTheme, Button, TextField } from "@chanui";

export component App inherits Window {
    default-font-family: "Nunito";
    background: ChanTheme.background;
    VerticalLayout {
        padding: 32px;
        spacing: 16px;
        TextField { label: "Service name"; }
        Button { text: "Save"; }
    }
}`,
    },
    cpp: {
      cmd: 'git submodule add https://git.shtrdchs.fr/ChanLabs/chanUI third_party/chanui',
      code: `# CMakeLists.txt
find_package(Slint 1.19 REQUIRED)
add_executable(my_app main.cpp)
target_link_libraries(my_app PRIVATE Slint::Slint)
slint_target_sources(my_app ui/app.slint
    LIBRARY_PATHS chanui=\${CMAKE_CURRENT_SOURCE_DIR}/third_party/chanui/crates/chanui/ui/index.slint)`,
    },
    js: {
      cmd: 'npm install slint-ui',
      code: `import * as slint from "slint-ui";

const ui = slint.loadFile("ui/app.slint", {
  libraryPaths: { chanui: "third_party/chanui/crates/chanui/ui/index.slint" },
});
const app = new ui.App();
await app.run();`,
    },
    python: {
      cmd: 'pip install slint',
      code: `import slint

ui = slint.load_file(
    "ui/app.slint",
    library_paths={"chanui": "third_party/chanui/crates/chanui/ui/index.slint"},
)
app = ui.App()
app.run()`,
    },
  } as const;

  const families = [
    ['Actions and input', 'Button, TextField, TextArea, Select, Checkbox, Radio, Switch'],
    ['Feedback', 'Toasts, Alert, Badge, ProgressBar, Skeleton, Tooltip, EmptyState'],
    ['Navigation', 'TopBar, Sidebar, Tabs, Segmented, Breadcrumb, Pagination, Menu, Modal, CommandPalette'],
    ['Content', 'Card, List, Avatar, AvatarGroup, Table, Accordion, ChatBubble, AudioPlayer'],
    ['Data', 'LogViewer, StatCard, Gauge, FileTree, DiffViewer'],
    ['Advanced input', 'DatePicker, TimeField, Stepper, Slider, TagInput, SortableList, DropZone'],
    ['Library', 'MediaCard, Combobox, FilterChips, VirtualList'],
    ['Structure', 'AppShell, Form, ConfirmDialog, SettingGroup, SettingRow'],
    ['Media', 'NowPlayingBar, Lyrics, Lightbox'],
    ['Pages and mobile', 'StatusPage, WelcomeScreen, ContextMenu, BottomTabs, BottomSheet, Tour, QrPairing'],
  ];
</script>

<Toaster />

<header class="nav">
  <a class="brand" href="./"><img src="./chanui.png" alt="" width="32" height="32" />ChanUI</a>
  <nav aria-label="Site">
    <a href="#start">Docs</a>
    <a href="./gallery/">Gallery</a>
    <a href={REPO_URL}>Source</a>
  </nav>
  <Segmented label="Theme" bind:value={theme}
    options={[{ value: 'system', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
</header>

<main>
  <section class="hero" aria-labelledby="hero-title">
    <h1 id="hero-title">One component kit for Svelte and Slint.</h1>
    <p class="lead">
      The same components in the browser with Svelte 5, and in native apps with Slint: Rust, C++, JavaScript or
      Python. Both read one tokens file, so a button is the same button everywhere.
    </p>
    <div class="cta">
      <a class="link-btn primary" href="#start">Get started</a>
      <a class="link-btn" href="./gallery/">Browse components</a>
    </div>
    <div class="install">
      <code>npm install @chanlabs/chanui</code>
      <Button variant="ghost" size="s" icon={Copy} label="Copy npm install @chanlabs/chanui" onclick={() => copy('npm install @chanlabs/chanui')} />
      <span class="sep" aria-hidden="true"></span>
      <code>cargo add chanui</code>
      <Button variant="ghost" size="s" icon={Copy} label="Copy cargo add chanui" onclick={() => copy('cargo add chanui')} />
    </div>
  </section>

  <section class="showcase" aria-label="Examples built with ChanUI">
    <div class="col">
      <Card title="Sign in">
        <form class="stack" onsubmit={signIn}>
          <TextField label="Email" type="email" placeholder="you@example.com" bind:value={email} />
          <TextField label="Password" type="password" />
          <Button type="submit" loading={signingIn}>{signingIn ? 'Signing in' : 'Sign in'}</Button>
        </form>
      </Card>

      <Card title="Notifications">
        <div class="settings">
          <div class="setting">
            <div><strong>Deployments</strong><p>When a new version goes live.</p></div>
            <Switch bind:checked={notify.deploys}><span class="chanui-sr-only">Deployments</span></Switch>
          </div>
          <div class="setting">
            <div><strong>Failures</strong><p>When a build or a health check fails.</p></div>
            <Switch bind:checked={notify.failures}><span class="chanui-sr-only">Failures</span></Switch>
          </div>
          <div class="setting">
            <div><strong>Weekly digest</strong><p>Every Monday at 9 am.</p></div>
            <Switch bind:checked={notify.digest}><span class="chanui-sr-only">Weekly digest</span></Switch>
          </div>
        </div>
      </Card>

      <Card title="Team">
        <ul class="team">
          {#each team as m (m.email)}
            <li>
              <Avatar name={m.name} size="s" decorative />
              <div class="who"><strong>{m.name}</strong><span>{m.email}</span></div>
              <Badge tone={m.tone}>{m.role}</Badge>
              <Menu label="Actions for {m.name}" icon={MoreHorizontal} align="end" items={[
                { label: 'Change role', onselect: () => toast({ title: `Role menu for ${m.name}`, tone: 'info' }) },
                { label: 'Remove', danger: true, separator: true, onselect: () => toast({ title: `${m.name} removed`, tone: 'success' }) },
              ]} />
            </li>
          {/each}
        </ul>
      </Card>
    </div>

    <div class="col">
      <div class="stats">
        <StatCard label="Requests" value="1.2M" delta="+8% this week" direction="up" tone="success" trend={[30, 34, 31, 40, 42, 45, 51]} />
        <StatCard label="p95 latency" value="182 ms" delta="+40 ms" direction="up" tone="error" trend={[120, 130, 125, 140, 150, 170, 182]} />
      </div>

      <Card title="Server">
        <div class="gauges">
          <Gauge label="CPU" value={42} detail="4 cores" />
          <Gauge label="Disk" value={91} detail="1.8 TB of 2" />
        </div>
        <ProgressBar label="Nightly backup" value={72} />
      </Card>

      <LogViewer label="api: deployment logs" entries={logs} height="210px" />
    </div>

    <div class="col">
      <Card title="Support">
        <div class="chat" role="log" aria-label="Support conversation">
          <ChatBubble author="Alice" time="14:30">Did this morning’s deploy go through? I see an alert on the panel.</ChatBubble>
          <ChatBubble author="You" mine time="14:32" status="Read">Yes. The alert came from an old certificate, it’s renewed now.</ChatBubble>
          <ChatBubble author="Alice" time="14:33">Great, thanks!</ChatBubble>
        </div>
      </Card>

      <Alert tone="warning" title="Certificate expires in 6 days">Renew it before Friday to avoid downtime.</Alert>

      <Card title="Maintenance window">
        <div class="stack">
          <DatePicker label="Day" bind:value={day} />
          <TimeField label="Start" bind:value={time} help="Users get notified one hour before." />
          <Button variant="secondary" onclick={() => toast({ title: 'Maintenance scheduled', description: `${day ?? 'Date not set'} at ${time}`, tone: 'success' })}>Schedule</Button>
        </div>
      </Card>
    </div>
  </section>

  <p class="facts">
    100 components · Svelte 5, Rust, C++, JavaScript, Python · light and dark themes · every page checked with axe and keyboard-only tests ·
    fonts and icons bundled, no CDN · MIT licensed
  </p>

  <section id="start" aria-labelledby="start-title">
    <h2 id="start-title">Get started</h2>
    <Tabs label="Platform" bind:selected={platform} tabs={[
      { id: 'web', label: 'Svelte 5' }, { id: 'rust', label: 'Rust' }, { id: 'cpp', label: 'C++' },
      { id: 'js', label: 'JavaScript' }, { id: 'python', label: 'Python' },
    ]}>
      {#snippet children(id)}
        {@const p = install[id as keyof typeof install]}
        <div class="code-block">
          <pre><code>{p.cmd}</code></pre>
          <Button variant="ghost" size="s" icon={Copy} label="Copy the install command" onclick={() => copy(p.cmd)} />
        </div>
        <div class="code-block">
          <pre><code>{p.code}</code></pre>
          <Button variant="ghost" size="s" icon={Copy} label="Copy the example" onclick={() => copy(p.code)} />
        </div>
        <p class="note">
          {#if id === 'rust'}
            The Rust kit also needs a five-line <code>build.rs</code>. See the <a href="{REPO_URL}#rust">README</a>.
          {:else if id !== 'web'}
            Your <code>.slint</code> files import <code>@chanui</code> exactly like in the Rust tab. See the <a href="{REPO_URL}#native-slint">README</a>.
          {:else}
            Theme, translations and the full component list are in the <a href="{REPO_URL}#web-svelte-5">README</a>.
          {/if}
        </p>
      {/snippet}
    </Tabs>
  </section>

  <section aria-labelledby="list-title">
    <h2 id="list-title">Same names on both sides</h2>
    <ul class="families">
      {#each families as [name, list] (name)}
        <li><strong>{name}</strong><span>{list}</span></li>
      {/each}
    </ul>
  </section>
</main>

<footer>
  <p>MIT license. Fonts: Nunito and JetBrains Mono (OFL). Icons: Lucide (ISC).</p>
  <p><a href={REPO_URL}>Source</a> · <a href="./gallery/">Gallery</a></p>
</footer>

<style>
  .nav {
    display: flex;
    align-items: center;
    gap: var(--chanui-space-24);
    max-width: 1200px;
    margin: 0 auto;
    padding: var(--chanui-space-16) var(--chanui-space-24);
    flex-wrap: wrap;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--chanui-space-8);
    font: var(--chanui-typography-title3);
    color: var(--chanui-color-text);
    text-decoration: none;
    border-radius: var(--chanui-radius-pill);
  }
  .brand img { border-radius: 50%; }
  nav { display: flex; gap: var(--chanui-space-4); margin-right: auto; }
  nav a, footer a, .note a {
    color: var(--chanui-color-text-muted);
    font: var(--chanui-typography-label);
    border-radius: var(--chanui-radius-pill);
  }
  nav a {
    display: inline-flex;
    align-items: center;
    min-height: var(--chanui-size-touch-min);
    padding: 0 var(--chanui-space-12);
    text-decoration: none;
  }
  nav a:hover, footer a:hover, .note a:hover { color: var(--chanui-color-text); }
  a:focus-visible { outline: none; box-shadow: var(--chanui-focus-ring); }

  main {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 var(--chanui-space-24) var(--chanui-space-48);
    display: flex;
    flex-direction: column;
    gap: 80px;
  }

  .hero { padding-top: 56px; max-width: 760px; }
  h1 {
    margin: 0;
    font-family: var(--chanui-font-family-sans);
    font-weight: var(--chanui-font-weight-bold);
    font-size: clamp(32px, 4.6vw, 48px);
    line-height: 1.12;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }
  .lead {
    margin: var(--chanui-space-16) 0 0;
    font-size: 18px;
    line-height: 1.6;
    color: var(--chanui-color-text-muted);
    max-width: 60ch;
  }
  .cta { display: flex; flex-wrap: wrap; gap: var(--chanui-space-12); margin-top: var(--chanui-space-24); }
  /* Links that look like ChanUI buttons: they navigate, so they stay links. */
  .link-btn {
    display: inline-flex;
    align-items: center;
    height: var(--chanui-size-control-m);
    padding: 0 20px;
    border-radius: var(--chanui-radius-pill);
    border: 1px solid var(--chanui-color-border-strong);
    background: var(--chanui-color-surface);
    color: var(--chanui-color-text);
    font: var(--chanui-typography-body-bold);
    text-decoration: none;
    transition: background var(--chanui-motion-duration-press) var(--chanui-motion-easing-soft);
  }
  .link-btn:hover { background: var(--chanui-color-active); }
  .link-btn.primary { border-color: transparent; background: var(--chanui-color-accent); color: var(--chanui-color-on-accent); }
  .link-btn.primary:hover { background: var(--chanui-color-accent-hover); }
  .install {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--chanui-space-4);
    margin-top: var(--chanui-space-24);
    padding: var(--chanui-space-4) var(--chanui-space-4) var(--chanui-space-4) var(--chanui-space-16);
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-field);
    background: var(--chanui-color-sunken);
  }
  .install code { font: var(--chanui-typography-mono); }
  .sep { width: 1px; height: 20px; margin: 0 var(--chanui-space-12); background: var(--chanui-color-border-strong); }

  .showcase {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--chanui-space-16);
    align-items: start;
  }
  .col { display: flex; flex-direction: column; gap: var(--chanui-space-16); min-width: 0; }
  .stack { display: flex; flex-direction: column; gap: var(--chanui-space-16); }
  .settings { display: flex; flex-direction: column; }
  .setting {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--chanui-space-16);
    padding: var(--chanui-space-12) 0;
    border-top: 1px solid var(--chanui-color-border);
  }
  .setting:first-child { border-top: 0; padding-top: 0; }
  .setting p, .who span {
    margin: 2px 0 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .team { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--chanui-space-12); }
  .team li { display: flex; align-items: center; gap: var(--chanui-space-12); }
  .who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .who strong, .who span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .who span { margin: 0; }
  .stats { display: grid; grid-template-columns: 1fr 1fr; gap: var(--chanui-space-16); }
  .gauges { display: flex; justify-content: space-around; gap: var(--chanui-space-16); }
  .chat { display: flex; flex-direction: column; }

  .facts {
    margin: -32px 0 0;
    text-align: center;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }

  h2 { margin: 0 0 var(--chanui-space-16); font: var(--chanui-typography-title2); }
  .code-block { position: relative; margin-top: var(--chanui-space-16); }
  .code-block :global(.chanui-btn) { position: absolute; top: var(--chanui-space-8); right: var(--chanui-space-8); }
  pre {
    margin: 0;
    padding: var(--chanui-space-16) 56px var(--chanui-space-16) var(--chanui-space-16);
    overflow-x: auto;
    border-radius: var(--chanui-radius-field);
    background: var(--chanui-color-sunken);
    border: 1px solid var(--chanui-color-border);
    line-height: 1.6;
  }
  code { font: var(--chanui-typography-mono); }
  .note { margin: var(--chanui-space-16) 0 0; color: var(--chanui-color-text-muted); }

  .families { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--chanui-color-border); }
  .families li {
    display: grid;
    grid-template-columns: 200px 1fr;
    gap: var(--chanui-space-16);
    padding: var(--chanui-space-12) 0;
    border-bottom: 1px solid var(--chanui-color-border);
  }
  .families span { color: var(--chanui-color-text-muted); }

  footer {
    max-width: 1200px;
    margin: 0 auto;
    padding: var(--chanui-space-32) var(--chanui-space-24) var(--chanui-space-48);
    border-top: 1px solid var(--chanui-color-border);
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  footer p { margin: 0 0 var(--chanui-space-8); }

  @media (max-width: 1000px) {
    .showcase { grid-template-columns: 1fr 1fr; }
    .col:last-child { grid-column: 1 / -1; }
  }
  @media (max-width: 680px) {
    .showcase { grid-template-columns: 1fr; }
    .families li { grid-template-columns: 1fr; gap: var(--chanui-space-4); }
    .hero { padding-top: var(--chanui-space-24); }
    main { gap: 56px; }
    .facts { margin-top: -16px; }
  }
</style>
