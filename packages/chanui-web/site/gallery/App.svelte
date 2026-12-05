<script lang="ts">
  import { Bell, Copy, FileText, FolderGit2, Image, Layers, Link, Mail, MessageSquare, MoreHorizontal, Music, Pencil, Plus, Rocket, ScrollText, Search, Settings, Trash2, Users, X } from '@lucide/svelte';
  import {
    Alert, Avatar, AvatarGroup, Badge, Breadcrumb, Button, Card, Checkbox, CommandPalette, EmptyState, List, Menu, Modal,
    Pagination, ProgressBar, Radio, Segmented, Select, Sidebar, Skeleton, Switch, Table, Tabs, TextArea, TextField, Toaster,
    Tooltip, TopBar, toast, updateToast, Accordion, AudioPlayer, ChatBubble, DropZone, type Upload,
    DiffViewer, FileTree, Gauge, LogViewer, StatCard, type LogEntry,
    DatePicker, TimeField, Stepper, Slider, TagInput, SortableList,
    StatusPage, WelcomeScreen, ContextMenu, BottomTabs, BottomSheet, Tour, QrPairing, type StatusKind,
  } from '../../src/lib';
  import qrcode from 'qrcode-generator';
  import { Bell as BellIcon, Home, LayoutGrid, User } from '@lucide/svelte';
  import Section from './Section.svelte';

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

  <Section title="Navigation" note="Same top bar in every app. The sidebar collapses from 264 to 76 px.">
    <div class="shell">
      <Sidebar bind:collapsed bind:current heading="Sections" items={[
        { id: 'deploy', label: 'Deployments', icon: Rocket },
        { id: 'photos', label: 'Photos', icon: Image },
        { id: 'music', label: 'Music', icon: Music },
        { id: 'messages', label: 'Messages', icon: MessageSquare },
        { id: 'accounts', label: 'Accounts', icon: Users },
      ]} />
      <div class="shell-main">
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
        <div class="shell-body">
          <Breadcrumb items={[{ label: 'Chan', href: '#' }, { label: 'Deploy', href: '#' }, { label: 'Accounts panel' }]} />
          {#if lastAction}<p class="muted">Last command: {lastAction}</p>{/if}
        </div>
      </div>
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
  .shell { display: flex; height: 560px; border: 1px solid var(--chanui-color-border); border-radius: var(--chanui-radius-card); overflow: hidden; }
  .shell-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .shell-body { padding: var(--chanui-space-24); }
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
  .muted { margin: 0; color: var(--chanui-color-text-muted); }
  h1 {
    margin: 0;
    font: var(--chanui-typography-title1);
  }
</style>
