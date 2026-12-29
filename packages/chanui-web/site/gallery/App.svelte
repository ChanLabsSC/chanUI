<script lang="ts">
  import { Bell, Copy, FileText, FolderGit2, Image, Layers, Link, Mail, MessageSquare, MoreHorizontal, Music, Pencil, Play, Plus, Rocket, ScrollText, Search, Settings, Trash2, Users, X } from '@lucide/svelte';
  import {
    Alert, Avatar, AvatarGroup, Badge, Breadcrumb, Button, Card, Checkbox, CommandPalette, EmptyState, List, Menu, Modal,
    Pagination, ProgressBar, Radio, Segmented, Select, Skeleton, Switch, Table, Tabs, TextArea, TextField, Toaster,
    Tooltip, TopBar, toast, updateToast, Accordion, AudioPlayer, ChatBubble, DropZone, type Upload,
    DiffViewer, FileTree, Gauge, LogViewer, StatCard, type LogEntry,
    DatePicker, TimeField, Stepper, Slider, TagInput, SortableList,
    StatusPage, WelcomeScreen, ContextMenu, BottomTabs, BottomSheet, Tour, QrPairing, type StatusKind,
    MediaCard, Combobox, FilterChips, VirtualList, AppShell, Form, ConfirmDialog, confirm, SettingGroup, SettingRow,
    NowPlayingBar, Lyrics, Lightbox, parseLrc, accentFromImage, applyAccent, startSpatialNavigation,
  } from '../../src/lib';
  import qrcode from 'qrcode-generator';
  import { Bell as BellIcon, Home, LayoutGrid, User } from '@lucide/svelte';
  import Section from './Section.svelte';
  import Extras from './Extras.svelte';
  import More from './More.svelte';

  let theme = $state<'system' | 'light' | 'dark'>('system');
  $effect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-chanui-theme');
    else document.documentElement.setAttribute('data-chanui-theme', theme);
  });

  let email = $state('sam@');
  let env = $state('prod');
  let option = $state('a');
  let notify = $state(true);
  let loading = $state(false);
  let tab = $state('overview');
  let period = $state('day');
  let page = $state(1);
  let collapsed = $state(false);
  let navSide = $state('left');
  let navCompact = $state(false);
  let navFloating = $state(false);
  let current = $state('deploy');
  let confirmOpen = $state(false);
  let paletteOpen = $state(false);
  let lastAction = $state('');

  function showProgressToast() {
    let progress = 0;
    const id = toast({ title: 'Deploying', description: 'Building the image…', tone: 'accent', progress, duration: 0 });
    const timer = setInterval(() => {
      progress += 20;
      updateToast(id, { progress });
      if (progress >= 100) {
        clearInterval(timer);
        updateToast(id, { title: 'Deployment finished', description: 'The service is online.', tone: 'success', progress: undefined });
      }
    }, 600);
  }

  // Simulated upload: progress moves in steps; above 5 MB the upload fails.
  let uploads = $state<Upload[]>([]);
  function sendFiles(files: File[]) {
    for (const file of files) {
      const id = crypto.randomUUID();
      uploads.push({ id, name: file.name, size: file.size, progress: 0 });
      const timer = setInterval(() => {
        const u = uploads.find((x) => x.id === id);
        if (!u) return clearInterval(timer);
        if (file.size > 5 * 1024 * 1024 && u.progress >= 40) {
          u.error = 'File too large (5 MB max).';
          return clearInterval(timer);
        }
        u.progress = Math.min(100, u.progress + 10 + Math.random() * 20);
        if (u.progress >= 100) clearInterval(timer);
      }, 300);
    }
  }

  // Sample sound made on the spot (a few soft notes), so no external file is needed.
  function demoSound(): string {
    const rate = 22050;
    const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];
    const each = rate * 0.75;
    const data = new Int16Array(notes.length * each);
    notes.forEach((f, n) => {
      for (let i = 0; i < each; i++) {
        const env = Math.min(1, i / 400) * Math.exp(-i / (rate * 0.35));
        data[n * each + i] = Math.sin((2 * Math.PI * f * i) / rate) * env * 9000;
      }
    });
    const header = new DataView(new ArrayBuffer(44));
    const str = (o: number, v: string) => [...v].forEach((c, i) => header.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); header.setUint32(4, 36 + data.byteLength, true); str(8, 'WAVEfmt ');
    header.setUint32(16, 16, true); header.setUint16(20, 1, true); header.setUint16(22, 1, true);
    header.setUint32(24, rate, true); header.setUint32(28, rate * 2, true); header.setUint16(32, 2, true);
    header.setUint16(34, 16, true); str(36, 'data'); header.setUint32(40, data.byteLength, true);
    return URL.createObjectURL(new Blob([header, data], { type: 'audio/wav' }));
  }
  const sound = demoSound();

  const logs: LogEntry[] = [
    { time: '09:12:04', level: 'info', source: 'deploy', message: 'Building image panel:1.4.2' },
    { time: '09:12:31', level: 'debug', source: 'deploy', message: 'Layer 3/7 reused from cache' },
    { time: '09:13:02', level: 'info', source: 'deploy', message: 'Image pushed to the registry' },
    { time: '09:13:40', level: 'warn', source: 'proxy', message: 'Certificate valid for 6 more days' },
    { time: '09:14:05', level: 'error', source: 'journal', message: 'Connection refused by the database (timed out after 30 s)' },
    { time: '09:14:06', level: 'info', source: 'journal', message: 'Retrying in 10 s' },
  ];
  let gaugeValue = $state(64);
  const tree = [
    { id: 'src', name: 'src', children: [
      { id: 'src/lib', name: 'lib', children: [{ id: 'src/lib/index.ts', name: 'index.ts' }, { id: 'src/lib/motion.ts', name: 'motion.ts' }] },
      { id: 'src/main.ts', name: 'main.ts' },
    ] },
    { id: 'docs', name: 'docs', children: [{ id: 'docs/tokens.md', name: 'tokens.md' }] },
    { id: 'package.json', name: 'package.json' },
  ];
  let treeOpen = $state(['src']);
  let treeSelected = $state('src/main.ts');
  const configBefore = `services:
  panel:
    image: panel:1.4.1
    port: 8080
    replicas: 1`;
  const configAfter = `services:
  panel:
    image: panel:1.4.2
    port: 8080
    replicas: 2
    healthcheck: /health`;

  let day = $state<string>();
  let logPeriod = $state<[string, string] | []>([]);
  let time = $state('14:30');
  let stepNow = $state(1);
  let volume = $state(40);
  let budget = $state<[number, number]>([20, 70]);
  let quality = $state(3);
  let tags = $state(['production', 'panel']);
  let order = $state([
    { id: 'panel', label: 'Accounts panel' },
    { id: 'mcp', label: 'MCP server' },
    { id: 'journal', label: 'Life journal' },
    { id: 'photos', label: 'Photos' },
  ]);

  // Covers drawn on the spot: no external picture needed.
  function cover(hue: number, shape: number, w = 300, h = 300) {
    const c = `hsl(${hue} 65% 45%)`;
    const d = `hsl(${hue} 60% 78%)`;
    const art = [
      `<circle cx="${w * 0.65}" cy="${h * 0.6}" r="${w * 0.38}" fill="${d}"/>`,
      `<path d="M0 ${h} L${w * 0.55} ${h * 0.25} L${w} ${h} Z" fill="${d}"/>`,
      `<rect x="${w * 0.2}" y="${h * 0.2}" width="${w * 0.6}" height="${h * 0.35}" fill="${d}"/>`,
    ][shape % 3];
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${c}"/>${art}</svg>`)}`;
  }
  const albums = [
    { id: 'a1', title: 'Harbour Lights', subtitle: 'The Lanterns', cover: cover(205, 0) },
    { id: 'a2', title: 'Paper Planes at Dusk', subtitle: 'Mira Sol', cover: cover(340, 1) },
    { id: 'a3', title: 'Slow Garden', subtitle: 'Owen Hart Trio', cover: cover(130, 2) },
    { id: 'a4', title: 'Copper Sky', subtitle: 'The Lanterns', cover: cover(28, 1) },
  ];
  const library = Array.from({ length: 5000 }, (_, i) => ({ id: i, title: `Track ${i + 1}`, subtitle: albums[i % 4].subtitle, cover: albums[i % 4].cover }));
  let genres = $state(['jazz']);
  let artist = $state('');
  let platforms = $state(['snes']);
  let profile = $state({ name: 'Sam', email: 'sam@example.com', region: 'eu' });
  let alerts = $state(true);
  let language = $state('en');
  let confirmResult = $state('');
  async function askReset() {
    const ok = await confirm({ title: 'Erase the library?', description: 'Every playlist is deleted. This cannot be undone.', confirmLabel: 'Erase', danger: true, requiredText: 'library' });
    confirmResult = ok ? 'Confirmed' : 'Cancelled';
  }

  let track = $state(0);
  let playing = $state(false);
  let position = $state(14);
  let shuffle = $state(false);
  let repeat = $state<'off' | 'all' | 'one'>('off');
  let favourite = $state(true);
  let level = $state(0.7);
  let lyricsOpen = $state(true);
  let coverAccent = $state(false);
  const playTrack = (i: number) => { track = (i + albums.length) % albums.length; position = 0; };
  $effect(() => {
    if (!playing) return;
    const timer = setInterval(() => (position < 60 ? position++ : playTrack(track + 1)), 1000);
    return () => clearInterval(timer);
  });
  $effect(() => {
    if (!coverAccent) return applyAccent(null);
    let live = true;
    accentFromImage(albums[track].cover).then((color) => live && applyAccent(color));
    return () => (live = false);
  });
  const lyrics = parseLrc(`[00:04]Boats come home when the evening turns
[00:09]One by one the windows burn
[00:14]Count the lights along the quay
[00:19]Every one was left for me
[00:25]
[00:28]Tide goes out and the ropes go slack
[00:33]Someone always whistles back
[00:38]Count the lights along the quay`);
  let boxOpen = $state(false);
  let boxIndex = $state(0);
  const pictures = [0, 1, 2].map((i) => ({ src: cover([205, 28, 130][i], i, 1200, 800), alt: `Sample picture ${i + 1}`, caption: ['Harbour', 'Hills', 'Window'][i] }));

  let remote = $state(false);
  $effect(() => (remote ? startSpatialNavigation() : undefined));

  let statusKind = $state<StatusKind>('not-found');
  let mobileTab = $state('home');
  let sheetOpen = $state(false);
  let tourOpen = $state(false);
  let pairing = $state(makePairing());
  // Sample code: a real app gets it from its server.
  function makePairing() {
    const digits = String(Math.floor(100000 + Math.random() * 900000));
    const qr = qrcode(0, 'M');
    qr.addData(`chan://pair/${digits}`);
    qr.make();
    const n = qr.getModuleCount();
    return {
      code: `${digits.slice(0, 3)} ${digits.slice(3)}`,
      matrix: Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => qr.isDark(y, x))),
    };
  }

  const services = [
    { name: 'Accounts panel', status: 'Online', tone: 'success' as const, version: '1.4.2', updated: '2 h ago' },
    { name: 'MCP server', status: 'Running', tone: 'warning' as const, version: '0.3.0', updated: 'just now' },
    { name: 'Life journal', status: 'Failed', tone: 'error' as const, version: '0.8.1', updated: '3 d ago' },
  ];
</script>

<Toaster />
<ConfirmDialog />
<CommandPalette bind:open={paletteOpen} groups={[
  { label: 'Actions', items: [
    { id: 'new', label: 'New deployment', hint: 'Deploy', icon: Plus, onselect: () => (lastAction = 'New deployment') },
    { id: 'logs', label: 'Open logs', hint: 'Deploy', icon: ScrollText, onselect: () => (lastAction = 'Open logs') },
  ] },
  { label: 'Results', items: [
    { id: 'panel', label: 'Accounts panel', hint: 'Deploy', icon: Rocket, onselect: () => (lastAction = 'Accounts panel') },
    { id: 'settings', label: 'Settings', hint: 'Chan', icon: Settings, onselect: () => (lastAction = 'Settings') },
  ] },
]} />

<main>
  <header>
    <div>
      <a class="home" href="../">ChanUI home</a>
      <h1>ChanUI gallery</h1>
      <p class="intro">Names, versions and figures shown here are sample data.</p>
    </div>
    <Select label="Theme" bind:value={theme}
      options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
  </header>

  <Section title="Buttons" note="Pill shape, bold text. One primary action per area. Hold a button down to see the press.">
    <h3>Variants</h3>
    <div class="row">
      <Button>Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger">Delete</Button>
    </div>
    <h3>Sizes</h3>
    <div class="row">
      <Button size="s">Small</Button>
      <Button>Medium</Button>
      <Button size="l">Large</Button>
    </div>
    <h3>States</h3>
    <div class="row">
      <Button>Normal</Button>
      <Button disabled>Disabled</Button>
      <Button {loading} onclick={() => { loading = true; setTimeout(() => (loading = false), 2000); }}>
        {loading ? 'Sending' : 'Send'}
      </Button>
    </div>
    <h3>With icon</h3>
    <div class="row">
      <Button icon={Plus}>New</Button>
      <Button variant="danger" icon={Trash2}>Delete</Button>
      <Button variant="secondary" icon={Copy}>Copy</Button>
      <Button variant="secondary" icon={Copy} label="Copy" />
      <Button variant="ghost" icon={X} label="Close" />
    </div>
  </Section>

  <Section title="Text fields" note="44 px tall, 14 px radius, soft ring on focus.">
    <div class="grid">
      <TextField label="Service name" placeholder="e.g. accounts-panel" />
      <TextField label="Email address" type="email" bind:value={email} error="Incomplete address." />
      <TextField label="ID" value="chan-001" disabled />
      <TextField label="Search" icon={Search} placeholder="Search everything" />
      <TextField label="Domain" value="int.example.com" help="Used internally over the VPN." />
      <Select label="Environment" bind:value={env}
        options={[{ value: 'prod', label: 'Production' }, { value: 'test', label: 'Test' }, { value: 'local', label: 'Local' }]} />
      <TextArea label="Description" placeholder="Describe the service in one sentence" />
    </div>
  </Section>

  <Section title="Choices">
    <h3>Checkboxes</h3>
    <div class="row">
      <Checkbox>Unchecked</Checkbox>
      <Checkbox checked>Checked</Checkbox>
      <Checkbox disabled>Disabled</Checkbox>
    </div>
    <h3>Radio buttons</h3>
    <div class="row" role="radiogroup" aria-label="Option">
      <Radio name="opt" value="a" bind:group={option}>Option A</Radio>
      <Radio name="opt" value="b" bind:group={option}>Option B</Radio>
      <Radio name="opt-x" value="x" disabled>Disabled</Radio>
    </div>
    <h3>Switches</h3>
    <div class="row">
      <Switch bind:checked={notify}>Notifications</Switch>
      <Switch>Disabled</Switch>
      <Switch checked disabled>Locked</Switch>
    </div>
  </Section>

  <Section title="Feedback" note="Toasts stack at the bottom right: hover the stack to spread it. Auto-dismiss waits meanwhile.">
    <h3>Toasts</h3>
    <div class="row">
      <Button variant="secondary" onclick={() => toast({ title: 'Deployment finished', description: 'Accounts panel is online.', tone: 'success' })}>Success</Button>
      <Button variant="secondary" onclick={() => toast({ title: 'New version available', description: 'An update is ready.', tone: 'info' })}>Info</Button>
      <Button variant="secondary" onclick={() => toast({ title: 'Sync failed', description: 'The server is not responding.', tone: 'error', action: { label: 'Retry', onclick: () => {} } })}>Error with action</Button>
      <Button variant="secondary" onclick={showProgressToast}>With progress</Button>
    </div>
    <h3>Alerts</h3>
    <Alert tone="success" title="Account created">Your friend can now sign in to the panel.</Alert>
    <Alert tone="info" title="Scheduled maintenance">Services restart on Sunday at 3 am.</Alert>
    <Alert tone="warning" title="Certificate expiring soon">It expires in 6 days.</Alert>
    <Alert tone="error" title="Service unreachable">Check that you are connected to the VPN.</Alert>
    <h3>Badges and counters</h3>
    <div class="row">
      <Badge tone="success">Online</Badge>
      <Badge tone="warning">Running</Badge>
      <Badge tone="error">Failed</Badge>
      <Badge tone="info">New</Badge>
      <Badge tone="accent">Beta</Badge>
      <Badge>Draft</Badge>
      <Badge tone="accent" count={3} label="3 notifications" />
      <Badge tone="accent" count={12} label="12 notifications" />
      <Badge count={140} label="140 messages" />
    </div>
    <h3>Progress</h3>
    <div class="grid">
      <ProgressBar label="Importing photos" value={30} />
      <ProgressBar label="Backup" value={72} />
      <ProgressBar label="Preparing" />
    </div>
    <h3>Skeleton</h3>
    <div class="skeleton-row" role="status" aria-busy="true" aria-label="Loading the list">
      <Skeleton circle width="44px" />
      <div class="skeleton-lines"><Skeleton width="60%" /><Skeleton width="90%" /></div>
    </div>
    <h3>Tooltip</h3>
    <div class="row">
      <Tooltip text="Copy link">
        {#snippet children(props)}<Button {...props} variant="secondary" icon={Link} label="Copy link" />{/snippet}
      </Tooltip>
      <Tooltip text="Send by email" placement="bottom">
        {#snippet children(props)}<Button {...props} variant="secondary" icon={Mail} label="Send by email" />{/snippet}
      </Tooltip>
    </div>
    <h3>Empty state</h3>
    <EmptyState icon={FolderGit2} title="No deployments" description="Connect a Forgejo repository to start your first deployment.">
      {#snippet action()}<Button icon={Plus}>Connect a repository</Button>{/snippet}
    </EmptyState>
  </Section>

  <Section title="Navigation" note="App shell: top bar and sidebar, which collapses from 264 to 76 px and becomes bottom tabs on narrow screens.">
    <div class="row">
      <Segmented label="Place of the navigation" bind:value={navSide} options={[{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'top', label: 'Top' }]} />
      <Switch bind:checked={navCompact}>Names under the icons</Switch>
      <Switch bind:checked={navFloating}>Floating</Switch>
    </div>
    <div class="shell">
      <AppShell as="div" height="100%" side={navSide as 'left'} compact={navCompact} floating={navFloating} bind:collapsed bind:current heading="Sections" items={[
        { id: 'deploy', label: 'Deployments', icon: Rocket },
        { id: 'photos', label: 'Photos', icon: Image },
        { id: 'music', label: 'Music', icon: Music },
        { id: 'messages', label: 'Messages', icon: MessageSquare },
        { id: 'accounts', label: 'Accounts', icon: Users },
        { id: 'prefs', label: 'Preferences', icon: Settings },
      ]}>
        {#snippet topbar()}
          <TopBar onsearch={() => (paletteOpen = true)} apps={[
            { label: 'Deploy', href: '#deploy', current: true },
            { label: 'Image', href: '#image' },
            { label: 'Drome', href: '#drome' },
          ]}>
            {#snippet actions()}
              <Button variant="ghost" icon={Bell} label="Notifications" />
              <Avatar name="Sam" size="s" />
            {/snippet}
          </TopBar>
        {/snippet}
        <Breadcrumb items={[{ label: 'Chan', href: '#' }, { label: 'Deploy', href: '#' }, { label: 'Accounts panel' }]} />
        <p class="muted">Section: {current}{lastAction ? `. Last command: ${lastAction}` : ''}</p>
      </AppShell>
    </div>
    <h3>Tabs</h3>
    <Tabs label="Service details" bind:selected={tab} tabs={[
      { id: 'overview', label: 'Overview' }, { id: 'logs', label: 'Logs' }, { id: 'variables', label: 'Variables' }, { id: 'history', label: 'History' },
    ]}>
      {#snippet children(id)}<p class="muted">Content of the “{id}” tab.</p>{/snippet}
    </Tabs>
    <h3>Segmented control</h3>
    <Segmented label="Period" bind:value={period} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
    <h3>Pagination</h3>
    <Pagination bind:page pages={12} />
    <h3>Menu, dialog, palette</h3>
    <div class="row">
      <Menu label="Actions" items={[
        { label: 'Edit', icon: Pencil, shortcut: 'E', onselect: () => (lastAction = 'Edit') },
        { label: 'Duplicate', icon: Copy, shortcut: 'D', onselect: () => (lastAction = 'Duplicate') },
        { label: 'Open logs', icon: FileText, onselect: () => (lastAction = 'Open logs') },
        { label: 'Delete', icon: Trash2, danger: true, separator: true, onselect: () => (confirmOpen = true) },
      ]} />
      <Button variant="danger" icon={Trash2} onclick={() => (confirmOpen = true)}>Delete…</Button>
      <Button variant="secondary" icon={Search} onclick={() => (paletteOpen = true)}>Palette (Ctrl K)</Button>
    </div>
    <Modal bind:open={confirmOpen} icon={Trash2} title="Delete this deployment?"
      description="The “Life journal” service will be stopped. This cannot be undone.">
      {#snippet actions()}
        <Button variant="secondary" onclick={() => (confirmOpen = false)}>Cancel</Button>
        <Button variant="danger" onclick={() => { confirmOpen = false; toast({ title: 'Deployment deleted', tone: 'success' }); }}>Delete</Button>
      {/snippet}
    </Modal>
  </Section>

  <Section title="Content">
    <h3>Cards</h3>
    <div class="grid">
      <Card title="Simple card">
        <p class="muted">Title, text and one action.</p>
        {#snippet footer()}<Button size="s" variant="secondary">Open</Button>{/snippet}
      </Card>
      <Card title="Link card" href="#card">
        <p class="muted">The whole card is clickable and lifts on hover.</p>
      </Card>
      <Card>
        <p class="muted">Photos backed up (sample)</p>
        <p class="stat">12,480</p>
        <div><Badge tone="success">+214 this week</Badge></div>
      </Card>
    </div>
    <h3>List</h3>
    <List label="Services" items={services} key={(s) => s.name}>
      {#snippet row(s)}
        <Avatar name={s.name} decorative />
        <div class="chanui-list-main"><strong>{s.name}</strong><div class="chanui-list-sub">Updated {s.updated}</div></div>
        <Badge tone={s.tone}>{s.status}</Badge>
        <Menu label="More actions on {s.name}" icon={MoreHorizontal} align="end" items={[
          { label: 'Open', icon: Layers, onselect: () => (lastAction = s.name) },
        ]} />
      {/snippet}
    </List>
    <h3>Avatars</h3>
    <div class="row">
      <Avatar name="Sam" size="s" />
      <Avatar name="Sam" />
      <Avatar name="Sam" size="l" />
      <AvatarGroup label="Members" names={['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle']} />
    </div>
    <h3>Table</h3>
    <Table caption="Deployed services" rows={services} key={(s) => s.name} columns={[
      { key: 'name', label: 'Service' }, { key: 'status', label: 'Status' }, { key: 'version', label: 'Version', muted: true }, { key: 'updated', label: 'Updated', muted: true },
    ]}>
      {#snippet cell(row, col)}
        {#if col.key === 'status'}<Badge tone={row.tone}>{row.status}</Badge>{:else}{row[col.key as keyof typeof row]}{/if}
      {/snippet}
    </Table>
  </Section>

  <Section title="Advanced components" note="Hover the toast stack to spread it: auto-dismiss waits.">
    <h3>Accordion</h3>
    <Accordion open={['what']} items={[
      { id: 'what', title: 'What is a deployment?', body: 'Sending one version of a service to a server, with its settings.' },
      { id: 'undo', title: 'Can I roll back?', body: 'Yes: each deployment keeps the previous version, ready to run again.' },
      { id: 'who', title: 'Who gets notifications?', body: 'Project members who turned notifications on in their settings.' },
    ]} />
    <h3>Chat</h3>
    <div class="chat" role="log" aria-label="Sample conversation">
      <ChatBubble author="Alice" time="14:30">Did this morning’s deployment go through?</ChatBubble>
      <ChatBubble author="Alice" continued>I see an alert on the panel.</ChatBubble>
      <ChatBubble author="You" mine time="14:32" status="Read">Yes, it’s fixed. The alert came from an old certificate.</ChatBubble>
    </div>
    <h3>Drop zone</h3>
    <DropZone label="Add photos" help="PNG or JPEG, 5 MB max. The upload is simulated." accept="image/*"
      {uploads} onfiles={sendFiles} onremove={(id) => (uploads = uploads.filter((u) => u.id !== id))} />
    <h3>Audio player</h3>
    <AudioPlayer src={sound} title="Voice memo" subtitle="Recorded yesterday (sample)" />
  </Section>

  <Section title="Data" note="Gauges: under 70% normal, 70 to 90% warning, above that critical. The state is always written, not only coloured.">
    <h3>Stat cards</h3>
    <div class="grid3">
      <StatCard label="Deployments this month" value="128" delta="+12% over a month" direction="up" tone="success" trend={[8, 11, 9, 14, 13, 17, 21]} />
      <StatCard label="Response time" value="182 ms" delta="+40 ms since yesterday" direction="up" tone="error" trend={[120, 130, 125, 140, 150, 170, 182]} />
      <StatCard label="Free space" value="1.8 TB" delta="−3% this week" direction="down" tone="warning" trend={[60, 58, 57, 55, 54, 52, 50]} />
    </div>
    <h3>Gauges</h3>
    <div class="row gauges">
      <Gauge label="CPU" value={42} detail="4 cores" />
      <Gauge label="Memory" value={gaugeValue} detail="Adjust the value below" />
      <Gauge label="Disk" value={94} detail="1.88 TB of 2" />
    </div>
    <label class="slider">Memory: {gaugeValue}%
      <input type="range" min="0" max="100" bind:value={gaugeValue} />
    </label>
    <h3>Logs</h3>
    <LogViewer label="Deployment logs" entries={logs} height="220px" />
    <h3>File tree</h3>
    <div class="grid2">
      <FileTree label="Project files" nodes={tree} bind:expanded={treeOpen} bind:selected={treeSelected} />
      <p class="muted">Selected: <code>{treeSelected}</code><br />Arrows to move, right and left to open and close, Enter to select.</p>
    </div>
    <h3>Diff</h3>
    <DiffViewer label="deploy/panel.yaml" before={configBefore} after={configAfter} />
  </Section>

  <Section title="Inputs" note="Everything works from the keyboard too: arrows in the calendar and sliders, Space to grab a row to move.">
    <h3>Date and time</h3>
    <div class="grid3">
      <DatePicker label="Release date" bind:value={day} today="2026-11-20" />
      <DatePicker label="Log period" mode="range" bind:range={logPeriod} today="2026-11-20" />
      <TimeField label="Maintenance time" bind:value={time} help="Arrows move in 5 min steps." />
    </div>
    <h3>Stepper</h3>
    <Stepper label="New deployment" current={stepNow} steps={[
      { label: 'Source', description: 'Repository and branch' },
      { label: 'Settings', description: 'Variables and ports' },
      { label: 'Review' },
      { label: 'Release' },
    ]} />
    <div class="row">
      <Button variant="secondary" size="s" disabled={stepNow === 0} onclick={() => stepNow--}>Previous</Button>
      <Button size="s" disabled={stepNow === 3} onclick={() => stepNow++}>Next</Button>
    </div>
    <h3>Sliders</h3>
    <div class="grid3">
      <Slider label="Volume" bind:value={volume} format={(v) => `${v}%`} />
      <Slider label="Monthly budget" min={0} max={100} step={5} bind:range={budget} format={(v) => `€${v}`} />
      <Slider label="Quality" min={1} max={5} step={1} ticks bind:value={quality} format={(v) => ['Draft', 'Low', 'Medium', 'High', 'Maximum'][v - 1]} />
    </div>
    <h3>Tags</h3>
    <TagInput label="Service tags" bind:tags placeholder="Add a tag" help="Enter or comma to add, Backspace to remove the last one." />
    <h3>Sortable list</h3>
    <SortableList label="Startup order" bind:items={order} />
  </Section>

  <Section title="Pages and mobile" note="Status pages, first screen, context menu, phone navigation and bottom sheet, guided tour, pairing.">
    <h3>Status pages</h3>
    <Segmented label="Shown page" bind:value={statusKind} options={[
      { value: 'not-found', label: '404' }, { value: 'error', label: '500' }, { value: 'expired', label: 'Session' },
      { value: 'forbidden', label: 'Access' }, { value: 'no-vpn', label: 'VPN' },
    ]} />
    <div class="frame">
      <StatusPage kind={statusKind} heading="h3"
        steps={statusKind === 'no-vpn' ? ['Open your VPN app.', 'Click “Connect”.', 'Come back here and try again.'] : undefined}
        detail={statusKind === 'error' ? 'Incident 7f3a-21c (sample)' : undefined}>
        {#snippet actions()}
          {#if statusKind === 'expired'}<Button>Sign in again</Button>
          {:else if statusKind === 'no-vpn' || statusKind === 'error'}<Button>Try again</Button>
          {:else if statusKind === 'forbidden'}<Button variant="secondary">Back</Button><Button>Request access</Button>
          {:else}<Button>Back to home</Button>{/if}
        {/snippet}
      </StatusPage>
    </div>
    <h3>First sign-in</h3>
    <div class="frame">
      <WelcomeScreen app="Chandeploy" title="Welcome" subtitle="Create your account to get started. You can change everything later." heading="h3">
        <TextField label="Display name" placeholder="Your first name" />
        <TextField label="Password" type="password" help="At least 12 characters." />
        <Button>Create my account</Button>
        {#snippet footer()}Account invited by an administrator (sample).{/snippet}
      </WelcomeScreen>
    </div>
    <h3>Context menu</h3>
    <ContextMenu items={[
      { label: 'Open', icon: Layers, onselect: () => (lastAction = 'Open') },
      { label: 'Copy link', icon: Link, shortcut: 'Ctrl C', onselect: () => (lastAction = 'Copy link') },
      { label: 'Delete', icon: Trash2, danger: true, separator: true, onselect: () => (lastAction = 'Delete') },
    ]}>
      <button type="button" class="context-zone">Right-click here, long-press on touch, or use the Menu key{lastAction ? ` (last choice: ${lastAction})` : ''}</button>
    </ContextMenu>
    <h3>Phone</h3>
    <div class="phone">
      <div class="phone-body">
        <p class="muted">Tab: {mobileTab}</p>
        <Button onclick={() => (sheetOpen = true)}>Open the bottom sheet</Button>
      </div>
      <BottomTabs label="Mobile navigation" fixed={false} bind:current={mobileTab} tabs={[
        { id: 'home', label: 'Home', icon: Home },
        { id: 'apps', label: 'Apps', icon: LayoutGrid },
        { id: 'alerts', label: 'Alerts', icon: BellIcon, badge: 3 },
        { id: 'account', label: 'Account', icon: User },
      ]} />
    </div>
    <BottomSheet bind:open={sheetOpen} title="Share the service">
      <p class="muted">Drag the handle down, tap the backdrop or press Escape to close.</p>
      <div class="row" style="margin-top: 16px">
        <Button variant="secondary" onclick={() => (sheetOpen = false)}>Cancel</Button>
        <Button onclick={() => (sheetOpen = false)}>Copy link</Button>
      </div>
    </BottomSheet>
    <h3>Guided tour</h3>
    <div class="row"><Button variant="secondary" onclick={() => (tourOpen = true)}>Start the tour</Button></div>
    <Tour bind:open={tourOpen} steps={[
      { target: 'header .chanui-field', title: 'The theme', text: 'Pick light, dark, or let the system decide.' },
      { target: '.shell', title: 'Navigation', text: 'The sidebar collapses to make room for the content.' },
      { target: '.phone', title: 'On phones', text: 'Bottom tabs replace the sidebar.' },
    ]} />
    <h3>Pairing</h3>
    <QrPairing matrix={pairing.matrix} code={pairing.code} expiresIn={120} onrenew={() => (pairing = makePairing())}
      instructions="Scan this code with the mobile app, or type the code below." />
  </Section>

  <Section title="Library" note="Covers, search in long lists, quick filters. The grid below holds 5,000 items and only draws the visible ones.">
    <h3>Filters</h3>
    <FilterChips label="Genres" bind:selected={genres} options={[
      { value: 'jazz', label: 'Jazz', count: 128 }, { value: 'rock', label: 'Rock', count: 342 },
      { value: 'electro', label: 'Electro', count: 87 }, { value: 'folk', label: 'Folk', count: 41 },
    ]} />
    <h3>Combobox</h3>
    <div class="grid">
      <Combobox label="Artist" bind:value={artist} placeholder="Type a name" options={[
        { value: 'lanterns', label: 'The Lanterns', hint: '12 albums' }, { value: 'mira', label: 'Mira Sol', hint: '4 albums' },
        { value: 'owen', label: 'Owen Hart Trio', hint: '7 albums' }, { value: 'eloise', label: 'Éloïse Marchand', hint: '2 albums' },
      ]} />
      <Combobox label="Platforms" multiple bind:values={platforms} help="Accents do not matter, Backspace removes the last one." options={[
        { value: 'nes', label: 'NES' }, { value: 'snes', label: 'Super NES' }, { value: 'n64', label: 'Nintendo 64' },
        { value: 'md', label: 'Mega Drive' }, { value: 'ps1', label: 'PlayStation' },
      ]} />
    </div>
    <h3>Media cards</h3>
    <div class="covers">
      <MediaCard title={albums[0].title} subtitle={albums[0].subtitle} src={albums[0].cover} href="#album"
        action={{ label: 'Play', icon: Play, onclick: () => (lastAction = 'Play album') }} />
      <MediaCard title="The Long Way Up" subtitle="2024" ratio="poster" src={cover(265, 1, 300, 450)} badge="Requested" tone="warning" href="#film" />
      <MediaCard title="Episode 4" subtitle="Night Ferry" ratio="wide" src={cover(180, 0, 480, 270)} progress={60} href="#episode" />
      <MediaCard title="No cover yet" subtitle="Unknown artist" fallback={Music} />
    </div>
    <h3>Virtual list</h3>
    <VirtualList label="Tracks" items={library} key={(i) => i.id} minColumn={140} gap={16} itemHeight={(w) => w + 54} height="420px">
      {#snippet item(i)}<MediaCard title={i.title} subtitle={i.subtitle} src={i.cover} href="#track-{i.id}" />{/snippet}
    </VirtualList>
  </Section>

  <Section title="Forms and settings" note="Forms, settings and confirmations.">
    <h3>Form</h3>
    <Form bind:values={profile} warnUnsaved={false} validate={(v) => ({
      name: v.name.trim() ? '' : 'Enter a display name.',
      email: /^\S+@\S+\.\S+$/.test(v.email) ? '' : 'Enter a complete email address.',
    })} onsubmit={async () => { await new Promise((r) => setTimeout(r, 600)); toast({ title: 'Profile saved', tone: 'success' }); }}>
      {#snippet children({ errors })}
        <div class="grid">
          <TextField label="Your display name" name="name" bind:value={profile.name} error={errors.name} />
          <TextField label="Contact email" name="email" bind:value={profile.email} error={errors.email} />
          <Select label="Region" name="region" bind:value={profile.region} options={[{ value: 'eu', label: 'Europe' }, { value: 'us', label: 'America' }]} />
        </div>
      {/snippet}
    </Form>
    <h3>Settings</h3>
    <SettingGroup title="General" headingLevel={4}>
      <SettingRow label="New release alerts" description="One message a week at most." icon={BellIcon}><Switch bind:checked={alerts}>New release alerts</Switch></SettingRow>
      <SettingRow label="Interface language"><Select label="Interface language" bind:value={language} options={[{ value: 'en', label: 'English' }, { value: 'fr', label: 'Français' }]} /></SettingRow>
      <SettingRow label="Library" description="Deletes playlists and history."><Button variant="danger" size="s" onclick={askReset}>Erase…</Button></SettingRow>
    </SettingGroup>
    {#if confirmResult}<p class="muted" role="status">Last answer: {confirmResult}</p>{/if}
  </Section>

  <Section title="Media" note="Playback is simulated. The accent can follow the cover: it is darkened or lightened until text stays readable.">
    <h3>Player</h3>
    <div class="player">
      {#if lyricsOpen}<Lyrics lines={lyrics} {position} onseek={(s) => (position = s)} height="260px" />{/if}
      <NowPlayingBar title={albums[track].title} subtitle={albums[track].subtitle} cover={albums[track].cover} {playing} {position} length={60}
        onplay={() => (playing = !playing)} onseek={(s) => (position = s)} onprevious={() => playTrack(track - 1)} onnext={() => playTrack(track + 1)}
        {shuffle} onshuffle={() => (shuffle = !shuffle)} {repeat} onrepeat={(m) => (repeat = m)} {favourite} onfavourite={() => (favourite = !favourite)}
        volume={level} onvolume={(v) => (level = v)} queue={albums} current={albums[track].id} onqueue={(id) => playTrack(albums.findIndex((a) => a.id === id))}
        {lyricsOpen} onlyrics={() => (lyricsOpen = !lyricsOpen)} />
    </div>
    <Switch bind:checked={coverAccent}>Accent from the cover</Switch>
    <h3>Lightbox</h3>
    <div class="row">
      {#each pictures as picture, i (picture.src)}
        <button type="button" class="thumb" aria-label="Open {picture.alt}" onclick={() => { boxIndex = i; boxOpen = true; }}><img src={picture.src} alt="" /></button>
      {/each}
    </div>
    <Lightbox bind:open={boxOpen} bind:index={boxIndex} images={pictures} />
  </Section>

  <Section title="Remote control and gamepad" note="Arrows move to the nearest element, Enter or A activates, B goes back.">
    <Switch bind:checked={remote}>Navigate this page with arrows or a gamepad</Switch>
  </Section>

  <More {albums} {library} {cover} />
  <Extras {albums} {cover} />
</main>

<style>
  main {
    max-width: 960px;
    margin: 0 auto;
    padding: var(--chanui-space-32) var(--chanui-space-16) var(--chanui-space-48);
    display: flex;
    flex-direction: column;
    gap: var(--chanui-space-32);
  }
  header {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: var(--chanui-space-16);
    flex-wrap: wrap;
  }
  .intro { margin: 4px 0 0; color: var(--chanui-color-text-muted); }
  .home { display: inline-flex; align-items: center; min-height: var(--chanui-size-touch-min); font: var(--chanui-typography-label); color: var(--chanui-color-accent-text); border-radius: var(--chanui-radius-pill); }
  .home:focus-visible { outline: none; box-shadow: var(--chanui-focus-ring); }
  .shell { height: 560px; border: 1px solid var(--chanui-color-border); border-radius: var(--chanui-radius-card); overflow: hidden; }
  .skeleton-row { display: flex; gap: 14px; align-items: center; }
  .skeleton-lines { flex: 1; display: flex; flex-direction: column; gap: var(--chanui-space-8); }
  .stat { margin: 0; font: var(--chanui-typography-title1); font-size: 34px; }
  .grid3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--chanui-space-16); }
  .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--chanui-space-16); align-items: start; }
  .gauges { gap: var(--chanui-space-24); }
  .slider input { accent-color: var(--chanui-color-accent); }
  .slider { display: flex; flex-direction: column; gap: 6px; max-width: 320px; font: var(--chanui-typography-label); }
  .frame { border: 1px solid var(--chanui-color-border); border-radius: var(--chanui-radius-window); background: var(--chanui-color-background); overflow: hidden; }
  .context-zone { width: 100%; min-height: 96px; padding: var(--chanui-space-24); border: 2px dashed var(--chanui-color-border-strong); border-radius: var(--chanui-radius-card); background: var(--chanui-color-sunken); color: var(--chanui-color-text-muted); font: var(--chanui-typography-label); cursor: context-menu; }
  .context-zone:focus-visible { outline: none; box-shadow: var(--chanui-focus-ring); }
  .phone { width: 390px; max-width: 100%; height: 560px; display: flex; flex-direction: column; border: 8px solid var(--chanui-color-border-strong); border-radius: 44px; overflow: hidden; background: var(--chanui-color-background); }
  .phone-body { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--chanui-space-16); }
  .chat { padding: var(--chanui-space-16); border: 1px solid var(--chanui-color-border); border-radius: var(--chanui-radius-card); background: var(--chanui-color-surface); }
  .covers { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: var(--chanui-space-16); align-items: end; }
  .player { border: 1px solid var(--chanui-color-border); border-radius: var(--chanui-radius-card); background: var(--chanui-color-surface); }
  .player > :global(.chanui-now-playing) { border-radius: 0 0 var(--chanui-radius-card) var(--chanui-radius-card); }
  .thumb { padding: 0; border: 0; border-radius: var(--chanui-radius-input); background: none; cursor: zoom-in; }
  .thumb img { display: block; width: 180px; border-radius: var(--chanui-radius-input); }
  .thumb:focus-visible { outline: none; box-shadow: var(--chanui-focus-ring); }
  .muted { margin: 0; color: var(--chanui-color-text-muted); }
  h1 {
    margin: 0;
    font: var(--chanui-typography-title1);
  }
</style>
