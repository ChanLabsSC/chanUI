<script lang="ts">
  import { Bell, Clapperboard, Heart, Palette, Play, Rocket, Trash2, User } from '@lucide/svelte';
  import {
    Badge, Button, Carousel, Chart, Checkbox, CodeBlock, ConnectionBanner, CopyField, DetailPage, Drawer, JobQueue, Kbd, LibraryView, MediaCard,
    NotificationCenter, NumberField, OnScreenKeyboard, PasswordField, PasswordGate, Popover, ProfilePicker, Rating, Segmented, ServiceStatus, SettingGroup, SettingRow,
    SettingsPage, ShortcutsDialog, Switch, Table, TextField, Timeline, VideoPlayer, WelcomeScreen, toast, toastUndo,
    type Job, type ServiceState, type Tone,
  } from '../../src/lib';
  import Section from './Section.svelte';

  type Album = { id: string; title: string; subtitle: string; cover: string };
  type Track = { id: number; title: string; subtitle: string; cover: string };
  type Props = { albums: Album[]; library: Track[]; cover: (hue: number, shape: number, w?: number, h?: number) => string };
  let { albums, library, cover }: Props = $props();

  let servers = $state([
    { id: 'panel', name: 'Accounts panel', status: 'Online', tone: 'success' as Tone, memory: 212, seen: '2 h ago', minutes: 120 },
    { id: 'mcp', name: 'MCP server', status: 'Running', tone: 'warning' as Tone, memory: 96, seen: 'just now', minutes: 0 },
    { id: 'journal', name: 'Life journal', status: 'Failed', tone: 'error' as Tone, memory: 1040, seen: '3 d ago', minutes: 4320 },
    { id: 'photos', name: 'Photos', status: 'Online', tone: 'success' as Tone, memory: 640, seen: '25 min ago', minutes: 25 },
  ]);
  let picked = $state<(string | number)[]>([]);
  function removeServers(ids: (string | number)[]) {
    const before = servers;
    servers = servers.filter((s) => !ids.includes(s.id));
    picked = [];
    toastUndo(ids.length > 1 ? `${ids.length} services deleted` : 'Service deleted', { undo: () => (servers = before) });
  }

  let drawer = $state(false);
  let onlyFailed = $state(false);
  let replicas = $state<number | null>(2);
  let stars = $state(4);
  let typed = $state('');
  let pin = $state('');
  const code = `import { toast } from '@chanlabs/chanui';

// Tell the user once the service is back.
export async function restart(id: string) {
  const answer = await fetch(\`/api/services/\${id}/restart\`, { method: 'POST' });
  if (!answer.ok) throw new Error('Refused');
  toast({ title: 'Service restarted', duration: 5000 });
}`;

  let chart = $state('bars');
  const hours = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    .map((label, i) => ({ label, value: [42, 38, 51, 47, 63, 58, 72, 69, 54, 61, 80, 94][i] }));
  const past = (bad: Record<number, ServiceState>): ServiceState[] => Array.from({ length: 30 }, (_, i) => bad[i] ?? 'up');
  let jobs = $state<Job[]>([
    { id: 'j1', title: 'Harbour Lights (FLAC)', state: 'running', progress: 64, detail: '12 of 18 tracks, 2 min left' },
    { id: 'j2', title: 'Slow Garden', state: 'paused', progress: 30, detail: '4 of 13 tracks' },
    { id: 'j3', title: 'Copper Sky', state: 'failed', detail: 'The server closed the connection.' },
    { id: 'j4', title: 'Paper Planes at Dusk', state: 'waiting' },
    { id: 'j5', title: 'Night Ferry', state: 'done', detail: '640 MB' },
  ]);
  const setJob = (id: string, patch: Partial<Job>) => (jobs = jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)));

  const covers = Array.from({ length: 12 }, (_, i) => ({ id: i, title: `${albums[i % 4].title} ${i + 1}`, subtitle: albums[i % 4].subtitle, cover: albums[i % 4].cover }));
  const vtt = (lines: string[]) => `data:text/vtt,${encodeURIComponent(`WEBVTT\n\n${lines.map((l, i) => `00:0${i * 3}.000 --> 00:0${i * 3 + 3}.000\n${l}`).join('\n\n')}`)}`;
  let audio = $state(0);

  let screen = $state('profiles');
  let who = $state('');
  let unlocked = $state(false);
  async function unlock(password: string) {
    await new Promise((done) => setTimeout(done, 600));
    return (unlocked = password === 'demo');
  }
  let settingsAt = $state('general');
  let favourite = $state(false);
  let connection = $state('online');
  let shortcuts = $state(false);
  let density = $state('normal');
  $effect(() => {
    if (density === 'normal') document.documentElement.removeAttribute('data-chanui-density');
    else document.documentElement.setAttribute('data-chanui-density', density);
  });
</script>

<Section title="Tables and panels" note="Sort by a header, check rows to act on them. A popover holds quick settings, a drawer shows a detail without leaving the list.">
  <h3>Full table</h3>
  <Table caption="Running services" rows={servers} key={(s) => s.id} selectable bind:selected={picked} columns={[
    { key: 'name', label: 'Service', sortable: true }, { key: 'status', label: 'Status', sortable: true },
    { key: 'memory', label: 'Memory (MB)', align: 'end', sortable: true }, { key: 'seen', label: 'Last seen', muted: true, sortable: true, sortValue: (s) => s.minutes },
  ]}>
    {#snippet cell(row, col)}
      {#if col.key === 'status'}<Badge tone={row.tone}>{row.status}</Badge>{:else}{row[col.key as keyof typeof row]}{/if}
    {/snippet}
    {#snippet actions(ids)}<Button size="s" variant="danger" icon={Trash2} onclick={() => removeServers(ids)}>Delete selected</Button>{/snippet}
  </Table>
  <h3>Popover and drawer</h3>
  <div class="row">
    <Popover label="Quick filters">
      {#snippet children(close)}
        <Checkbox bind:checked={onlyFailed}>Failed only</Checkbox>
        <TextField label="Name contains" />
        <div class="row" style="margin-top: 16px"><Button size="s" onclick={close}>Apply</Button></div>
      {/snippet}
    </Popover>
    <Button variant="secondary" onclick={() => (drawer = true)}>Open the drawer</Button>
  </div>
  <Drawer bind:open={drawer} title="Service detail" description="Version 1.4.2, updated 2 h ago">
    <Timeline label="Service history" items={[
      { id: 'a', title: 'Version 1.4.2 online', time: '2 h ago', tone: 'success' },
      { id: 'b', title: 'Image built', time: '2 h ago', tone: 'neutral', icon: Rocket },
    ]} />
    {#snippet actions()}<Button variant="secondary" onclick={() => (drawer = false)}>Done</Button><Button>Restart</Button>{/snippet}
  </Drawer>
</Section>

<Section title="Small components">
  <h3>Fields</h3>
  <div class="grid">
    <PasswordField label="Account password" value="not a real one" />
    <NumberField label="Replicas" bind:value={replicas} min={0} max={8} help="Between 0 and 8." />
    <CopyField label="Invitation link" value="https://chan.example/invite/7f3a21c" />
  </div>
  <h3>On-screen keyboard</h3>
  <div class="grid">
    <TextField label="Film to find" bind:value={typed} inputmode="none" />
    <PasswordField label="Profile PIN" bind:value={pin} maxlength={4} inputmode="none" autocomplete="off" />
  </div>
  <div class="row">
    <OnScreenKeyboard bind:value={typed} submitLabel="Search" onsubmit={(text) => toast({ title: `Search: ${text}` })} />
    <OnScreenKeyboard bind:value={pin} layout="digits" maxlength={4} label="PIN keypad" onsubmit={() => toast({ title: 'PIN entered' })} />
  </div>
  <h3>Rating and keys</h3>
  <div class="row">
    <Rating label="Your rating" bind:value={stars} />
    <Rating label="Average rating" value={3} readonly />
    <Kbd keys={['Ctrl', 'K']} />
  </div>
  <h3>Code</h3>
  <CodeBlock title="restart.ts" {code} lineNumbers />
</Section>

<Section title="Servers and tasks">
  <h3>Chart</h3>
  <Segmented label="Chart type" bind:value={chart} options={[{ value: 'bars', label: 'Bars' }, { value: 'line', label: 'Line' }]} />
  <Chart title="Hours listened, by month" points={hours} type={chart as 'bars' | 'line'} />
  <h3>Timeline</h3>
  <Timeline label="Latest deployments" items={[
    { id: '1', title: 'Accounts panel 1.4.2', time: '2 h ago', description: 'Online after 48 s.', tone: 'success' },
    { id: '2', title: 'Life journal 0.8.1', time: '3 d ago', description: 'The database refused the connection. Version 0.8.0 is back.', tone: 'error' },
    { id: '3', title: 'New account: Mira', time: '5 d ago', icon: User },
  ]} />
  <h3>Service status</h3>
  <div class="grid">
    <ServiceStatus name="Music library" status="up" detail="182 ms" history={past({ 12: 'degraded' })} uptime={99.8} />
    <ServiceStatus name="Live TV" status="down" detail="No answer for 4 min" history={past({ 0: 'unknown', 1: 'unknown', 20: 'down', 28: 'degraded', 29: 'down' })} uptime={96.42} />
  </div>
  <h3>Job queue</h3>
  <JobQueue label="Downloads" {jobs} onpause={(id) => setJob(id, { state: 'paused' })} onresume={(id) => setJob(id, { state: 'running' })}
    onretry={(id) => setJob(id, { state: 'waiting', detail: undefined })} onremove={(id) => (jobs = jobs.filter((j) => j.id !== id))} />
</Section>

<Section title="Video and rows of covers">
  <Carousel title="Recently added" headingLevel={3} items={covers} key={(c) => c.id}>
    {#snippet item(c)}<MediaCard title={c.title} subtitle={c.subtitle} src={c.cover} href="#recent-{c.id}" />{/snippet}
  </Carousel>
  <h3>Video player</h3>
  <VideoPlayer title="Night Ferry" src="../sample.webm" poster={cover(205, 1, 960, 540)}
    chapters={[{ start: 0, title: 'Departure' }, { start: 5, title: 'Open sea' }, { start: 9, title: 'Harbour' }]}
    subtitles={[{ src: vtt(['The ferry leaves at night.', 'Nobody is on deck.']), label: 'English', lang: 'en' }, { src: vtt(['Le ferry part la nuit.', 'Personne sur le pont.']), label: 'Français', lang: 'fr' }]}
    audioTracks={['Original', 'Commentary']} {audio} onaudio={(i) => (audio = i)} />
</Section>

<Section title="Full screens" note="Ready-made screens, filled by the app.">
  <div class="scroll"><Segmented label="Shown screen" bind:value={screen} options={[
    { value: 'profiles', label: 'Profiles' }, { value: 'signin', label: 'Sign in' }, { value: 'gate', label: 'Password' }, { value: 'settings', label: 'Settings' }, { value: 'library', label: 'Library' }, { value: 'detail', label: 'Detail' },
  ]} /></div>
  <div class="screen" class:padded={screen === 'settings' || screen === 'library'}>
    {#if screen === 'profiles'}
      <ProfilePicker heading="h3" title="Who is listening?" onadd={() => (who = 'new')} onselect={(id) => (who = id)} profiles={[
        { id: 'sam', name: 'Sam' }, { id: 'mira', name: 'Mira', image: cover(340, 1) }, { id: 'owen', name: 'Owen', locked: true },
      ]} />
      {#if who}<p class="chosen" role="status">Chosen profile: {who}</p>{/if}
    {:else if screen === 'signin'}
      <WelcomeScreen heading="h3" app="Drome" title="Sign in">
        <TextField label="Username" autocomplete="username" />
        <PasswordField label="Password" />
        <Button>Sign in</Button>
      </WelcomeScreen>
    {:else if screen === 'gate'}
      {#if unlocked}
        <p class="chosen" role="status">Photos is open. <Button variant="ghost" size="s" onclick={() => (unlocked = false)}>Lock again</Button></p>
      {:else}
        <PasswordGate heading="h3" app="Photos" onunlock={unlock}>
          {#snippet footer()}The password of this demo is “demo”.{/snippet}
        </PasswordGate>
      {/if}
    {:else if screen === 'settings'}
      <SettingsPage bind:current={settingsAt} sections={[
        { id: 'general', label: 'Appearance', icon: Palette }, { id: 'alerts', label: 'Alerts', icon: Bell }, { id: 'playback', label: 'Playback', icon: Play },
      ]}>
        {#snippet section(id)}
          {#if id === 'general'}
            <SettingGroup title="Display" headingLevel={4}>
              <SettingRow label="Animated covers"><Switch checked>Animated covers</Switch></SettingRow>
              <SettingRow label="Accent from the album"><Switch>Accent from the album</Switch></SettingRow>
            </SettingGroup>
          {:else if id === 'alerts'}
            <SettingGroup title="Email" headingLevel={4}>
              <SettingRow label="Weekly summary" description="Every Monday morning."><Switch>Weekly summary</Switch></SettingRow>
            </SettingGroup>
          {:else}
            <SettingGroup title="Sound" headingLevel={4}>
              <SettingRow label="Gapless playback"><Switch checked>Gapless playback</Switch></SettingRow>
              <SettingRow label="Même volume partout" description="Evens out the loudness of tracks."><Switch>Même volume partout</Switch></SettingRow>
            </SettingGroup>
          {/if}
        {/snippet}
      </SettingsPage>
    {:else if screen === 'library'}
      <LibraryView label="Library tracks" items={library} key={(i) => i.id} text={(i) => `${i.title} ${i.subtitle}`} cardHeight={(w) => w + 54} height="420px"
        sorts={[{ value: 'title', label: 'Title', by: (i) => i.title }, { value: 'artist', label: 'Artist', by: (i) => i.subtitle }, { value: 'recent', label: 'Most recent', by: (i) => i.id, descending: true }]}
        filters={['The Lanterns', 'Mira Sol', 'Owen Hart Trio'].map((a) => ({ value: a, label: a, match: (i: Track) => i.subtitle === a }))}>
        {#snippet card(i)}<MediaCard title={i.title} subtitle={i.subtitle} src={i.cover} href="#library-{i.id}" />{/snippet}
        {#snippet row(i)}<a class="track" href="#library-{i.id}"><img src={i.cover} alt="" /><span><strong>{i.title}</strong>{i.subtitle}</span></a>{/snippet}
      </LibraryView>
    {:else}
      <DetailPage heading="h3" title="The Long Way Up" subtitle="Mira Sol" backdrop={cover(265, 0, 1200, 480)} cover={cover(265, 1, 300, 450)} ratio="poster"
        facts={['2024', '1 h 52', 'Documentary']} description="Three climbers, one winter, and a mountain nobody had tried from the north side.">
        {#snippet extra()}<Badge tone="success">Available</Badge><Rating label="Average" value={4} readonly />{/snippet}
        {#snippet actions()}
          <Button icon={Clapperboard}>Watch</Button>
          <Button variant="secondary" icon={Heart} aria-pressed={favourite} onclick={() => (favourite = !favourite)}>{favourite ? 'In favourites' : 'Add to favourites'}</Button>
        {/snippet}
        <Carousel title="Similar" headingLevel={4} items={covers.slice(0, 8)} key={(c) => c.id} itemWidth="140px">
          {#snippet item(c)}<MediaCard title={c.title} subtitle={c.subtitle} src={c.cover} href="#similar-{c.id}" />{/snippet}
        </Carousel>
      </DetailPage>
    {/if}
  </div>
</Section>

<Section title="Shared behaviours" note="Density, undo, lost connection, past notifications, list of shortcuts (press “?”).">
  <h3>Density</h3>
  <Segmented label="Density" bind:value={density} options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }, { value: 'tv', label: 'TV' }]} />
  <h3>Connection</h3>
  <Segmented label="Connection" bind:value={connection} options={[{ value: 'online', label: 'Online' }, { value: 'offline', label: 'Offline' }, { value: 'reconnecting', label: 'Reconnecting' }]} />
  <div class="screen"><ConnectionBanner status={connection as 'online'} description="Your changes are kept on this device." onretry={() => (connection = 'reconnecting')} /><p class="page">Page content</p></div>
  <h3>Undo, notifications, shortcuts</h3>
  <div class="row">
    <Button variant="secondary" onclick={() => toastUndo('Playlist deleted', { undo: () => toast({ title: 'Playlist restored', tone: 'success' }) })}>Delete with undo</Button>
    <Button variant="secondary" onclick={() => (shortcuts = true)}>Show shortcuts</Button>
    <NotificationCenter align="start" />
  </div>
  <ShortcutsDialog bind:open={shortcuts} groups={[
    { label: 'Everywhere', items: [{ label: 'Command palette', keys: ['Ctrl', 'K'] }, { label: 'This list', keys: ['?'] }] },
    { label: 'Video', items: [{ label: 'Play or pause', keys: ['Space'] }, { label: 'Full screen', keys: ['F'] }] },
  ]} />
</Section>

<style>
  .screen {
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-window);
    background: var(--chanui-color-background);
    overflow: hidden;
  }
  .scroll { margin: -6px; padding: 6px; overflow-x: auto; scrollbar-width: none; }
  .padded { padding: var(--chanui-space-24); }
  .chosen, .page { margin: 0; padding: var(--chanui-space-16); text-align: center; color: var(--chanui-color-text-muted); }
  .track { display: flex; align-items: center; gap: var(--chanui-space-12); height: 100%; padding: 0 var(--chanui-space-8); box-sizing: border-box; border-radius: var(--chanui-radius-input); color: var(--chanui-color-text-muted); font: var(--chanui-typography-small); text-decoration: none; }
  .track img { width: 44px; height: 44px; border-radius: var(--chanui-radius-field); }
  .track strong { display: block; font: var(--chanui-typography-body-bold); color: var(--chanui-color-text); }
  .track:hover { background: var(--chanui-color-active); }
  .track:focus-visible { outline: none; box-shadow: var(--chanui-focus-ring); }
</style>
