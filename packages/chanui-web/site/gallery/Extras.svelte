<script lang="ts">
  import { Download, Heart, ListMusic, MoreHorizontal, Play, Plus, Trash2 } from '@lucide/svelte';
  import {
    AlphabetRail, Button, Card, ChatBubble, Checkbox, Heatmap, HeroBanner, InlineEdit, MarqueeText, Menu, MessageComposer, MonthCalendar, PinInput, RequestStatus, RuleBuilder,
    Segmented, SelectionBar, SplitButton, SplitPane, Switch, TrackList, VirtualList, Waveform, addDays, letterOf, newRule, toast,
    type CalendarEvent, type RequestState, type Rule, type RuleModule, type Track,
  } from '../../src/lib';
  import Section from './Section.svelte';

  type Album = { id: string; title: string; subtitle: string; cover: string };
  type Props = { albums: Album[]; cover: (hue: number, shape: number, w?: number, h?: number) => string };
  let { albums, cover }: Props = $props();

  // svelte-ignore state_referenced_locally
  const slides = [
    { id: 'way', title: 'The Long Way Up', subtitle: '2024 · 1 h 52 · Documentary', description: 'Three climbers, one winter, and a mountain nobody had tried from the north side.', image: cover(265, 0, 1200, 600) },
    { id: 'ferry', title: 'Night Ferry', subtitle: '2025 · 8 episodes · Mystery', description: 'The last crossing of the season leaves with one passenger too many.', image: cover(205, 1, 1200, 600) },
    { id: 'garden', title: 'Slow Garden', subtitle: '2023 · 1 h 34 · Drama', description: 'Two sisters inherit a greenhouse and everything that grows in it.', image: cover(130, 2, 1200, 600) },
  ];

  // svelte-ignore state_referenced_locally
  let tracks = $state<Track[]>([
    { id: 't1', title: 'Harbour Lights', subtitle: albums[0].subtitle, length: 214, cover: albums[0].cover, favourite: true },
    { id: 't2', title: 'Paper Planes at Dusk', subtitle: albums[1].subtitle, length: 187, cover: albums[1].cover },
    { id: 't3', title: 'Copper Sky', subtitle: albums[2].subtitle, length: 305, cover: albums[2].cover },
    { id: 't4', title: 'Untitled demo', subtitle: 'File missing', length: 96, cover: albums[3].cover, disabled: true },
  ]);
  let current = $state('t2');
  let playing = $state(true);
  function play(id: string) {
    playing = id === current ? !playing : true;
    current = id;
  }

  const peaks = Array.from({ length: 60 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.23)));
  let heard = $state(14);

  let request = $state<RequestState>('downloading');
  const details: Record<RequestState, string> = {
    requested: 'Asked by Mira, 2 h ago', approved: 'Approved by Sam', downloading: '4 min left', available: 'In the library since this morning',
    declined: 'Already on another service', failed: 'No source found',
  };

  let messages = $state([{ id: 0, mine: false, text: 'Are the covers ready?' }]);
  let draft = $state('');
  let files = $state<File[]>([]);

  let width = $state(35);
  let picked = $state<string[]>([]);
  const names = ['Harbour Lights', 'Slow Garden', 'Copper Sky', 'Night Ferry'];

  const artists = ['Ada Quill', 'Aster', 'Blue Kiosk', 'Cassia', 'Corvid', 'Dune Parade', 'Éloïse Marchand', 'Fern & Co', 'Gale', 'Halcyon', 'Iris Vane', 'Juno Park', 'Kestrel',
    'The Lanterns', 'Low Tide', 'Mira Sol', 'North Pier', 'Owen Hart Trio', 'Palisade', 'Quiet Hours', 'Ruska', 'Saffron', 'Tern', 'Umber', 'Velvet Mile', 'Wren', 'Yarrow', '7 Rivers']
    .sort((a, b) => a.localeCompare(b, 'en'));
  let list: ReturnType<typeof VirtualList<string>>;
  let letter = $state('#');
  function jump(l: string) {
    letter = l;
    list.scrollToIndex(artists.findIndex((a) => letterOf(a) === l));
  }

  let scrolling = $state(true);
  const end = '2026-12-27';
  const activity = Object.fromEntries(Array.from({ length: 371 }, (_, i) => [addDays(end, -i), Math.max(0, Math.round(6 * Math.sin(i * 0.21) + 5 * Math.sin(i * 1.7)))]));

  const releases: CalendarEvent[] = [
    { id: 'r1', day: '2026-12-04', title: 'Night Ferry', detail: 'Season 2, episode 1', tone: 'info' },
    { id: 'r2', day: '2026-12-11', title: 'Night Ferry', detail: 'Season 2, episode 2', tone: 'info' },
    { id: 'r3', day: '2026-12-18', title: 'The Long Way Up', detail: 'Film', tone: 'accent' },
    { id: 'r4', day: '2026-12-18', title: 'Night Ferry', detail: 'Season 2, episode 3', tone: 'info' },
    { id: 'r5', day: '2026-12-18', title: 'Copper Sky', detail: 'Album', tone: 'success' },
    { id: 'r6', day: '2026-12-18', title: 'Slow Garden', detail: 'Film', tone: 'accent' },
    { id: 'r7', day: '2026-12-25', title: 'Harbour Lights', detail: 'Album', tone: 'success' },
    { id: 'r8', day: '2027-01-08', title: 'Night Ferry', detail: 'Season 2, episode 4', tone: 'info' },
  ];
  let day = $state('2026-12-18');

  const modules: RuleModule[] = [
    { id: 'library', name: 'Film library', events: [{ id: 'added', name: 'A film is added', fields: ['Title', 'Year', 'Genre'] }, { id: 'scan', name: 'A scan ends' }], actions: [{ id: 'scan', name: 'Scan the folders' }] },
    { id: 'chat', name: 'Chat', actions: [
      { id: 'send', name: 'Send a message', params: [{ key: 'room', label: 'Room', help: 'Without the #.' }, { key: 'text', label: 'Message' }] },
      { id: 'mute', name: 'Mute a room', params: [{ key: 'room', label: 'Room' }, { key: 'time', label: 'Minutes', optional: true }] },
    ] },
  ];
  let rule = $state<Rule>({ ...newRule(modules)!, toModule: 'chat', action: 'send' });

  let code = $state('');
  let pin = $state('');
  let playlist = $state('Sunday morning');
</script>

<Section title="Music and requests">
  <h3>Hero banner</h3>
  <HeroBanner label="Featured" {slides} headingLevel={3}>
    {#snippet actions(slide)}
      <Button icon={Play} onclick={() => toast({ title: `Playing ${slide.title}` })}>Watch</Button>
      <Button variant="secondary" icon={Plus}>My list</Button>
    {/snippet}
  </HeroBanner>
  <h3>Track list</h3>
  <TrackList label="Songs of the album" {tracks} {current} {playing} onplay={play}
    onfavourite={(id) => (tracks = tracks.map((x) => (x.id === id ? { ...x, favourite: !x.favourite } : x)))}>
    {#snippet actions(track)}<Menu label="More actions on {track.title}" icon={MoreHorizontal} align="end" items={[{ label: 'Play next', icon: ListMusic, onselect: () => toast({ title: 'Added to the queue' }) }]} />{/snippet}
  </TrackList>
  <h3>Waveform</h3>
  <Waveform label="Voice message position" {peaks} position={heard} length={42} onseek={(s) => (heard = s)} />
  <h3>Request status</h3>
  <div class="scroll"><Segmented label="Request state" bind:value={request} options={[
    { value: 'requested', label: 'Requested' }, { value: 'approved', label: 'Approved' }, { value: 'downloading', label: 'Downloading' }, { value: 'available', label: 'Available' }, { value: 'declined', label: 'Declined' }, { value: 'failed', label: 'Failed' },
  ]} /></div>
  <RequestStatus label="Request for Night Ferry" state={request} progress={62} detail={details[request]} />
</Section>

<Section title="Messages, panels and long lists">
  <h3>Message composer</h3>
  <Card>
    {#each messages as m (m.id)}<ChatBubble author={m.mine ? 'You' : 'Mira'} mine={m.mine} time="10:42">{m.text}</ChatBubble>{/each}
    <MessageComposer label="Message to Mira" bind:value={draft} bind:files attachments typing={['Mira']}
      onsend={(text, sent) => { messages = [...messages, { id: messages.length, mine: true, text: [text, ...sent.map((f) => f.name)].filter(Boolean).join('\n') }]; }} />
  </Card>
  <h3>Split pane</h3>
  <div class="split">
    <SplitPane label="Width of the list" bind:size={width} min={20} max={70}>
      {#snippet first()}<div class="pane">Library</div>{/snippet}
      {#snippet second()}<div class="pane">Album detail, {Math.round(width)}% for the list</div>{/snippet}
    </SplitPane>
  </div>
  <h3>Alphabet rail</h3>
  <div class="artists">
    <VirtualList bind:this={list} label="Artists" items={artists} key={(a) => a} itemHeight={44} height="405px">
      {#snippet item(a)}<a class="artist" href="#artist-{letterOf(a)}">{a}</a>{/snippet}
    </VirtualList>
    <AlphabetRail letters={artists.map(letterOf)} current={letter} onselect={jump} />
  </div>
  <h3>Selection bar</h3>
  <div>
    <div class="row">
      {#each names as name (name)}
        <Checkbox bind:checked={() => picked.includes(name), (on) => (picked = on ? [...picked, name] : picked.filter((n) => n !== name))}>{name}</Checkbox>
      {/each}
    </div>
    <SelectionBar count={picked.length} total={names.length} onclear={() => (picked = [])} onselectall={() => (picked = [...names])}>
      <Button size="s" variant="secondary" icon={Heart}>Favourite</Button>
      <Button size="s" variant="danger" icon={Trash2}>Delete</Button>
    </SelectionBar>
  </div>
</Section>

<Section title="Planning and automations">
  <h3>Month calendar</h3>
  <MonthCalendar label="Releases" events={releases} bind:day today="2026-12-29" onselect={(e) => toast({ title: `Opening ${e.title}` })} />
  <h3>Rule builder</h3>
  <form onsubmit={(e) => { e.preventDefault(); toast({ title: 'Automation saved', tone: 'success' }); }}>
    <RuleBuilder label="New automation" {modules} bind:rule />
    <div class="row" style="margin-top: 16px"><Button type="submit">Save the automation</Button></div>
  </form>
</Section>

<Section title="Activity and quick input">
  <h3>Heatmap</h3>
  <Heatmap title="Hours listened, by day" values={activity} {end} format={(v) => `${v} h`} />
  <h3>Split button</h3>
  <div class="row">
    <SplitButton icon={Download} menuLabel="Other formats" onclick={() => toast({ title: 'Downloading FLAC' })} items={[
      { label: 'MP3 320', onselect: () => toast({ title: 'Downloading MP3' }) }, { label: 'Opus', onselect: () => toast({ title: 'Downloading Opus' }) },
    ]}>Download FLAC</SplitButton>
    <SplitButton variant="secondary" menuLabel="Other ways to add" onclick={() => {}} items={[{ label: 'Play next', onselect: () => {} }]}>Add to queue</SplitButton>
  </div>
  <h3>Code in cells</h3>
  <div class="grid">
    <PinInput label="Pairing code" bind:value={code} letters help="Shown on the TV." oncomplete={(v) => toast({ title: `Code ${v}` })} />
    <PinInput label="Profile code" bind:value={pin} length={4} secret error={pin.length === 4 && pin !== '1234' ? 'Wrong code.' : undefined} />
  </div>
  <h3>Inline edit</h3>
  <div class="playlist"><InlineEdit label="playlist name" bind:value={playlist} maxlength={60} onsave={(name) => toast({ title: `Renamed to ${name}`, tone: 'success' })} /></div>
  <h3>Marquee text</h3>
  <div class="marquee"><MarqueeText active={scrolling} text="Paper Planes at Dusk (Live from the Harbour, 20th anniversary edition)" /></div>
  <Switch bind:checked={scrolling}>Scroll the title</Switch>
</Section>

<style>
  .scroll { margin: -6px; padding: 6px; overflow-x: auto; scrollbar-width: none; }
  .split { height: 200px; border: 1px solid var(--chanui-color-border); border-radius: var(--chanui-radius-card); background: var(--chanui-color-surface); overflow: hidden; }
  .pane { padding: var(--chanui-space-16); }
  .artists { display: grid; grid-template-columns: 1fr auto; gap: var(--chanui-space-8); max-width: 480px; }
  .artist { display: flex; align-items: center; height: 100%; padding: 0 var(--chanui-space-8); border-radius: var(--chanui-radius-field); color: inherit; text-decoration: none; }
  .artist:hover { background: var(--chanui-color-active); }
  .artist:focus-visible { outline: none; box-shadow: var(--chanui-focus-ring); }
  .playlist { font: var(--chanui-typography-title3); }
  .marquee { max-width: 260px; font: var(--chanui-typography-body-bold); }
</style>
