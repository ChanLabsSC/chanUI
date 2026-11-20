<script lang="ts">
  import { Bell, Copy, FileText, FolderGit2, Image, Layers, Link, Mail, MessageSquare, MoreHorizontal, Music, Pencil, Plus, Rocket, ScrollText, Search, Settings, Trash2, Users, X } from '@lucide/svelte';
  import {
    Alert, Avatar, AvatarGroup, Badge, Breadcrumb, Button, Card, Checkbox, CommandPalette, EmptyState, List, Menu, Modal,
    Pagination, ProgressBar, Radio, Segmented, Select, Sidebar, Skeleton, Switch, Table, Tabs, TextArea, TextField, Toaster,
    Tooltip, TopBar, toast, updateToast, Accordion, AudioPlayer, ChatBubble, DropZone, type Upload,
    DiffViewer, FileTree, Gauge, LogViewer, StatCard, type LogEntry,
    DatePicker, TimeField, Stepper, Slider, TagInput, SortableList,
    StatusPage, WelcomeScreen, ContextMenu, BottomTabs, BottomSheet, Tour, QrPairing, type StatusKind,
  } from '../src/lib';
  import qrcode from 'qrcode-generator';
  import { Bell as BellIcon, Home, LayoutGrid, User } from '@lucide/svelte';
  import Section from './Section.svelte';

  let theme = $state<'system' | 'light' | 'dark'>('system');
  $effect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-chanui-theme');
    else document.documentElement.setAttribute('data-chanui-theme', theme);
  });

  let email = $state('nathan@');
  let env = $state('prod');
  let option = $state('a');
  let notify = $state(true);
  let loading = $state(false);
  let tab = $state('apercu');
  let period = $state('jour');
  let page = $state(1);
  let collapsed = $state(false);
  let current = $state('deploy');
  let confirmOpen = $state(false);
  let paletteOpen = $state(false);
  let lastAction = $state('');

  function showProgressToast() {
    let progress = 0;
    const id = toast({ title: 'Déploiement en cours', description: 'Construction de l’image…', tone: 'accent', progress, duration: 0 });
    const timer = setInterval(() => {
      progress += 20;
      updateToast(id, { progress });
      if (progress >= 100) {
        clearInterval(timer);
        updateToast(id, { title: 'Déploiement terminé', description: 'Le service est en ligne.', tone: 'success', progress: undefined });
      }
    }, 600);
  }

  // Envoi simulé : la progression avance par paliers ; au-delà de 5 Mo, l'envoi échoue.
  let uploads = $state<Upload[]>([]);
  function sendFiles(files: File[]) {
    for (const file of files) {
      const id = crypto.randomUUID();
      uploads.push({ id, name: file.name, size: file.size, progress: 0 });
      const timer = setInterval(() => {
        const u = uploads.find((x) => x.id === id);
        if (!u) return clearInterval(timer);
        if (file.size > 5 * 1024 * 1024 && u.progress >= 40) {
          u.error = 'Fichier trop lourd (5 Mo au plus).';
          return clearInterval(timer);
        }
        u.progress = Math.min(100, u.progress + 10 + Math.random() * 20);
        if (u.progress >= 100) clearInterval(timer);
      }, 300);
    }
  }

  // Son d'exemple fabriqué sur place (quelques notes douces), pour ne dépendre d'aucun fichier externe.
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
    { time: '09:12:04', level: 'info', source: 'deploy', message: 'Construction de l’image panel:1.4.2' },
    { time: '09:12:31', level: 'debug', source: 'deploy', message: 'Couche 3/7 reprise du cache' },
    { time: '09:13:02', level: 'info', source: 'deploy', message: 'Image envoyée au registre' },
    { time: '09:13:40', level: 'warn', source: 'proxy', message: 'Certificat valable encore 6 jours' },
    { time: '09:14:05', level: 'error', source: 'journal', message: 'Connexion refusée par la base (délai dépassé après 30 s)' },
    { time: '09:14:06', level: 'info', source: 'journal', message: 'Nouvelle tentative dans 10 s' },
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
    healthcheck: /sante`;

  let day = $state<string>();
  let logPeriod = $state<[string, string] | []>([]);
  let time = $state('14:30');
  let stepNow = $state(1);
  let volume = $state(40);
  let budget = $state<[number, number]>([20, 70]);
  let quality = $state(3);
  let tags = $state(['production', 'panel']);
  let order = $state([
    { id: 'panel', label: 'Panel de comptes' },
    { id: 'mcp', label: 'Serveur MCP' },
    { id: 'journal', label: 'Journal de vie' },
    { id: 'photos', label: 'Photos' },
  ]);

  let statusKind = $state<StatusKind>('not-found');
  let mobileTab = $state('accueil');
  let sheetOpen = $state(false);
  let tourOpen = $state(false);
  let pairing = $state(makePairing());
  // Code d'exemple : l'app réelle le reçoit de son serveur.
  function makePairing() {
    const digits = String(Math.floor(100000 + Math.random() * 900000));
    const qr = qrcode(0, 'M');
    qr.addData(`chan://appairage/${digits}`);
    qr.make();
    const n = qr.getModuleCount();
    return {
      code: `${digits.slice(0, 3)} ${digits.slice(3)}`,
      matrix: Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => qr.isDark(y, x))),
    };
  }

  const services = [
    { name: 'Panel de comptes', status: 'En ligne', tone: 'success' as const, version: '1.4.2', updated: 'il y a 2 h' },
    { name: 'Serveur MCP', status: 'En cours', tone: 'warning' as const, version: '0.3.0', updated: 'à l’instant' },
    { name: 'Journal de vie', status: 'Échec', tone: 'error' as const, version: '0.8.1', updated: 'il y a 3 j' },
  ];
</script>

<Toaster />
<CommandPalette bind:open={paletteOpen} groups={[
  { label: 'Actions', items: [
    { id: 'new', label: 'Nouveau déploiement', hint: 'Deploy', icon: Plus, onselect: () => (lastAction = 'Nouveau déploiement') },
    { id: 'logs', label: 'Ouvrir les journaux', hint: 'Deploy', icon: ScrollText, onselect: () => (lastAction = 'Ouvrir les journaux') },
  ] },
  { label: 'Résultats', items: [
    { id: 'panel', label: 'Panel de comptes', hint: 'Deploy', icon: Rocket, onselect: () => (lastAction = 'Panel de comptes') },
    { id: 'reglages', label: 'Réglages', hint: 'Chan', icon: Settings, onselect: () => (lastAction = 'Réglages') },
  ] },
]} />

<main>
  <header>
    <div>
      <h1>Galerie ChanUI</h1>
      <p class="intro">Les noms, versions et chiffres affichés sont des données d’exemple.</p>
    </div>
    <Select label="Thème" bind:value={theme}
      options={[{ value: 'system', label: 'Système' }, { value: 'light', label: 'Clair' }, { value: 'dark', label: 'Sombre' }]} />
  </header>

  <Section title="Boutons" note="Pilule, texte en gras. Une seule action primaire par zone. Maintiens un bouton appuyé pour voir l’appui.">
    <h3>Variantes</h3>
    <div class="row">
      <Button>Primaire</Button>
      <Button variant="secondary">Secondaire</Button>
      <Button variant="ghost">Discret</Button>
      <Button variant="danger">Supprimer</Button>
    </div>
    <h3>Tailles</h3>
    <div class="row">
      <Button size="s">Petit</Button>
      <Button>Moyen</Button>
      <Button size="l">Grand</Button>
    </div>
    <h3>États</h3>
    <div class="row">
      <Button>Normal</Button>
      <Button disabled>Désactivé</Button>
      <Button {loading} onclick={() => { loading = true; setTimeout(() => (loading = false), 2000); }}>
        {loading ? 'Envoi' : 'Envoyer'}
      </Button>
    </div>
    <h3>Avec icône</h3>
    <div class="row">
      <Button icon={Plus}>Nouveau</Button>
      <Button variant="danger" icon={Trash2}>Supprimer</Button>
      <Button variant="secondary" icon={Copy}>Copier</Button>
      <Button variant="secondary" icon={Copy} label="Copier" />
      <Button variant="ghost" icon={X} label="Fermer" />
    </div>
  </Section>

  <Section title="Champs de saisie" note="Hauteur 44 px, rayon 14 px, anneau doux au focus.">
    <div class="grid">
      <TextField label="Nom du service" placeholder="ex. panel-comptes" />
      <TextField label="Adresse e-mail" type="email" bind:value={email} error="Adresse incomplète." />
      <TextField label="Identifiant" value="chan-001" disabled />
      <TextField label="Recherche" icon={Search} placeholder="Rechercher partout" />
      <TextField label="Domaine" value="int.exemple.fr" help="Utilisé en interne via le VPN." />
      <Select label="Environnement" bind:value={env}
        options={[{ value: 'prod', label: 'Production' }, { value: 'test', label: 'Test' }, { value: 'local', label: 'Local' }]} />
      <TextArea label="Description" placeholder="Décris le service en une phrase" />
    </div>
  </Section>

  <Section title="Choix">
    <h3>Cases à cocher</h3>
    <div class="row">
      <Checkbox>Non coché</Checkbox>
      <Checkbox checked>Coché</Checkbox>
      <Checkbox disabled>Désactivé</Checkbox>
    </div>
    <h3>Boutons radio</h3>
    <div class="row" role="radiogroup" aria-label="Option">
      <Radio name="opt" value="a" bind:group={option}>Option A</Radio>
      <Radio name="opt" value="b" bind:group={option}>Option B</Radio>
      <Radio name="opt-x" value="x" disabled>Désactivé</Radio>
    </div>
    <h3>Interrupteurs</h3>
    <div class="row">
      <Switch bind:checked={notify}>Notifications</Switch>
      <Switch>Désactivé</Switch>
      <Switch checked disabled>Verrouillé</Switch>
    </div>
  </Section>

  <Section title="Retours" note="Toasts en bas à droite, empilés : survole la pile pour la déployer. La fermeture automatique attend pendant ce temps.">
    <h3>Toasts</h3>
    <div class="row">
      <Button variant="secondary" onclick={() => toast({ title: 'Déploiement terminé', description: 'Panel de comptes est en ligne.', tone: 'success' })}>Succès</Button>
      <Button variant="secondary" onclick={() => toast({ title: 'Nouvelle version disponible', description: 'Une mise à jour est prête.', tone: 'info' })}>Info</Button>
      <Button variant="secondary" onclick={() => toast({ title: 'Échec de la synchronisation', description: 'Le serveur ne répond pas.', tone: 'error', action: { label: 'Réessayer', onclick: () => {} } })}>Erreur avec action</Button>
      <Button variant="secondary" onclick={showProgressToast}>Avec progression</Button>
    </div>
    <h3>Alertes</h3>
    <Alert tone="success" title="Compte créé">Ton ami peut maintenant se connecter au panel.</Alert>
    <Alert tone="info" title="Maintenance prévue">Les services redémarrent dimanche à 3 h.</Alert>
    <Alert tone="warning" title="Certificat bientôt expiré">Il expire dans 6 jours.</Alert>
    <Alert tone="error" title="Service injoignable">Vérifie que tu es connecté au VPN.</Alert>
    <h3>Badges et compteurs</h3>
    <div class="row">
      <Badge tone="success">En ligne</Badge>
      <Badge tone="warning">En cours</Badge>
      <Badge tone="error">Échec</Badge>
      <Badge tone="info">Nouveau</Badge>
      <Badge tone="accent">Bêta</Badge>
      <Badge>Brouillon</Badge>
      <Badge tone="accent" count={3} label="3 notifications" />
      <Badge tone="accent" count={12} label="12 notifications" />
      <Badge count={140} label="140 messages" />
    </div>
    <h3>Progression</h3>
    <div class="grid">
      <ProgressBar label="Import des photos" value={30} />
      <ProgressBar label="Sauvegarde" value={72} />
      <ProgressBar label="Préparation" />
    </div>
    <h3>Squelette</h3>
    <div class="skeleton-row" role="status" aria-busy="true" aria-label="Chargement de la liste">
      <Skeleton circle width="44px" />
      <div class="skeleton-lines"><Skeleton width="60%" /><Skeleton width="90%" /></div>
    </div>
    <h3>Infobulle</h3>
    <div class="row">
      <Tooltip text="Copier le lien">
        {#snippet children(props)}<Button {...props} variant="secondary" icon={Link} label="Copier le lien" />{/snippet}
      </Tooltip>
      <Tooltip text="Envoyer par e-mail" placement="bottom">
        {#snippet children(props)}<Button {...props} variant="secondary" icon={Mail} label="Envoyer par e-mail" />{/snippet}
      </Tooltip>
    </div>
    <h3>État vide</h3>
    <EmptyState icon={FolderGit2} title="Aucun déploiement" description="Connecte un dépôt Forgejo pour lancer ton premier déploiement.">
      {#snippet action()}<Button icon={Plus}>Connecter un dépôt</Button>{/snippet}
    </EmptyState>
  </Section>

  <Section title="Navigation" note="Barre du haut identique dans toutes les apps. La barre latérale se replie de 264 à 76 px.">
    <div class="shell">
      <Sidebar bind:collapsed bind:current heading="Rubriques" items={[
        { id: 'deploy', label: 'Déploiements', icon: Rocket },
        { id: 'photos', label: 'Photos', icon: Image },
        { id: 'musique', label: 'Musique', icon: Music },
        { id: 'messages', label: 'Messages', icon: MessageSquare },
        { id: 'comptes', label: 'Comptes', icon: Users },
      ]} />
      <div class="shell-main">
        <TopBar onsearch={() => (paletteOpen = true)} apps={[
          { label: 'Deploy', href: '#deploy', current: true },
          { label: 'Image', href: '#image' },
          { label: 'Drome', href: '#drome' },
        ]}>
          {#snippet actions()}
            <Button variant="ghost" icon={Bell} label="Notifications" />
            <Avatar name="Nathan" size="s" />
          {/snippet}
        </TopBar>
        <div class="shell-body">
          <Breadcrumb items={[{ label: 'Chan', href: '#' }, { label: 'Deploy', href: '#' }, { label: 'Panel de comptes' }]} />
          {#if lastAction}<p class="muted">Dernière commande : {lastAction}</p>{/if}
        </div>
      </div>
    </div>
    <h3>Onglets</h3>
    <Tabs label="Détails du service" bind:selected={tab} tabs={[
      { id: 'apercu', label: 'Aperçu' }, { id: 'journaux', label: 'Journaux' }, { id: 'variables', label: 'Variables' }, { id: 'historique', label: 'Historique' },
    ]}>
      {#snippet children(id)}<p class="muted">Contenu de l’onglet « {id} ».</p>{/snippet}
    </Tabs>
    <h3>Segments</h3>
    <Segmented label="Période" bind:value={period} options={[{ value: 'jour', label: 'Jour' }, { value: 'semaine', label: 'Semaine' }, { value: 'mois', label: 'Mois' }]} />
    <h3>Pagination</h3>
    <Pagination bind:page pages={12} />
    <h3>Menu, fenêtre, palette</h3>
    <div class="row">
      <Menu label="Actions" items={[
        { label: 'Modifier', icon: Pencil, shortcut: 'E', onselect: () => (lastAction = 'Modifier') },
        { label: 'Dupliquer', icon: Copy, shortcut: 'D', onselect: () => (lastAction = 'Dupliquer') },
        { label: 'Ouvrir les journaux', icon: FileText, onselect: () => (lastAction = 'Ouvrir les journaux') },
        { label: 'Supprimer', icon: Trash2, danger: true, separator: true, onselect: () => (confirmOpen = true) },
      ]} />
      <Button variant="danger" icon={Trash2} onclick={() => (confirmOpen = true)}>Supprimer…</Button>
      <Button variant="secondary" icon={Search} onclick={() => (paletteOpen = true)}>Palette (Ctrl K)</Button>
    </div>
    <Modal bind:open={confirmOpen} icon={Trash2} title="Supprimer ce déploiement ?"
      description="Le service « Journal de vie » sera arrêté. Cette action est définitive.">
      {#snippet actions()}
        <Button variant="secondary" onclick={() => (confirmOpen = false)}>Annuler</Button>
        <Button variant="danger" onclick={() => { confirmOpen = false; toast({ title: 'Déploiement supprimé', tone: 'success' }); }}>Supprimer</Button>
      {/snippet}
    </Modal>
  </Section>

  <Section title="Contenu">
    <h3>Cartes</h3>
    <div class="grid">
      <Card title="Carte simple">
        <p class="muted">Titre, texte et une action.</p>
        {#snippet footer()}<Button size="s" variant="secondary">Ouvrir</Button>{/snippet}
      </Card>
      <Card title="Carte lien" href="#carte">
        <p class="muted">Toute la carte est cliquable et se soulève au survol.</p>
      </Card>
      <Card>
        <p class="muted">Photos sauvegardées (exemple)</p>
        <p class="stat">12 480</p>
        <div><Badge tone="success">+214 cette semaine</Badge></div>
      </Card>
    </div>
    <h3>Liste</h3>
    <List label="Services" items={services} key={(s) => s.name}>
      {#snippet row(s)}
        <Avatar name={s.name} decorative />
        <div class="chanui-list-main"><strong>{s.name}</strong><div class="chanui-list-sub">Mis à jour {s.updated}</div></div>
        <Badge tone={s.tone}>{s.status}</Badge>
        <Menu label="Plus d’actions sur {s.name}" icon={MoreHorizontal} align="end" items={[
          { label: 'Ouvrir', icon: Layers, onselect: () => (lastAction = s.name) },
        ]} />
      {/snippet}
    </List>
    <h3>Avatars</h3>
    <div class="row">
      <Avatar name="Nathan" size="s" />
      <Avatar name="Nathan" />
      <Avatar name="Nathan" size="l" />
      <AvatarGroup label="Membres" names={['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle']} />
    </div>
    <h3>Tableau</h3>
    <Table caption="Services déployés" rows={services} key={(s) => s.name} columns={[
      { key: 'name', label: 'Service' }, { key: 'status', label: 'Statut' }, { key: 'version', label: 'Version', muted: true }, { key: 'updated', label: 'Mise à jour', muted: true },
    ]}>
      {#snippet cell(row, col)}
        {#if col.key === 'status'}<Badge tone={row.tone}>{row.status}</Badge>{:else}{row[col.key as keyof typeof row]}{/if}
      {/snippet}
    </Table>
  </Section>

  <Section title="Composants avancés" note="Survole la pile de toasts pour la déployer : les fermetures automatiques attendent.">
    <h3>Accordéon</h3>
    <Accordion open={['quoi']} items={[
      { id: 'quoi', title: 'Qu’est-ce qu’un déploiement ?', body: 'L’envoi d’une version d’un service sur un serveur, avec ses réglages.' },
      { id: 'annuler', title: 'Peut-on revenir en arrière ?', body: 'Oui : chaque déploiement garde la version précédente, prête à être relancée.' },
      { id: 'qui', title: 'Qui reçoit les notifications ?', body: 'Les membres du projet qui ont activé les notifications dans leurs réglages.' },
    ]} />
    <h3>Discussion</h3>
    <div class="chat" role="log" aria-label="Conversation d’exemple">
      <ChatBubble author="Alice" time="14:30">Le déploiement de ce matin est passé ?</ChatBubble>
      <ChatBubble author="Alice" continued>Je vois une alerte sur le panel.</ChatBubble>
      <ChatBubble author="Toi" mine time="14:32" status="Lu">Oui, c’est corrigé. L’alerte venait d’un ancien certificat.</ChatBubble>
    </div>
    <h3>Zone de dépôt</h3>
    <DropZone label="Ajouter des photos" help="PNG ou JPEG, 5 Mo au plus. L’envoi est simulé." accept="image/*"
      {uploads} onfiles={sendFiles} onremove={(id) => (uploads = uploads.filter((u) => u.id !== id))} />
    <h3>Lecteur audio</h3>
    <AudioPlayer src={sound} title="Mémo vocal" subtitle="Enregistré hier (exemple)" />
  </Section>

  <Section title="Données" note="Jauges : sous 70 % normal, de 70 à 90 % attention, au-delà critique. L’état est toujours écrit, pas seulement coloré.">
    <h3>Cartes d’état</h3>
    <div class="grid3">
      <StatCard label="Déploiements ce mois" value="128" delta="+12 % sur un mois" direction="up" tone="success" trend={[8, 11, 9, 14, 13, 17, 21]} />
      <StatCard label="Temps de réponse" value="182 ms" delta="+40 ms depuis hier" direction="up" tone="error" trend={[120, 130, 125, 140, 150, 170, 182]} />
      <StatCard label="Espace libre" value="1,8 To" delta="−3 % cette semaine" direction="down" tone="warning" trend={[60, 58, 57, 55, 54, 52, 50]} />
    </div>
    <h3>Jauges</h3>
    <div class="row gauges">
      <Gauge label="Processeur" value={42} detail="4 cœurs" />
      <Gauge label="Mémoire" value={gaugeValue} detail="Valeur réglable ci-dessous" />
      <Gauge label="Disque" value={94} detail="1,88 To sur 2" />
    </div>
    <label class="slider">Mémoire : {gaugeValue} %
      <input type="range" min="0" max="100" bind:value={gaugeValue} />
    </label>
    <h3>Journaux</h3>
    <LogViewer label="Journaux du déploiement" entries={logs} height="220px" />
    <h3>Arborescence</h3>
    <div class="grid2">
      <FileTree label="Fichiers du projet" nodes={tree} bind:expanded={treeOpen} bind:selected={treeSelected} />
      <p class="muted">Choisi : <code>{treeSelected}</code><br />Flèches pour se déplacer, droite et gauche pour ouvrir et fermer, Entrée pour choisir.</p>
    </div>
    <h3>Différences</h3>
    <DiffViewer label="deploy/panel.yaml" before={configBefore} after={configAfter} />
  </Section>

  <Section title="Saisies" note="Tout se fait aussi au clavier : flèches dans le calendrier et les curseurs, Espace pour saisir une ligne à déplacer.">
    <h3>Date et heure</h3>
    <div class="grid3">
      <DatePicker label="Date de mise en ligne" bind:value={day} today="2026-11-20" />
      <DatePicker label="Période des journaux" mode="range" bind:range={logPeriod} today="2026-11-20" />
      <TimeField label="Heure de maintenance" bind:value={time} help="Pas de 5 min aux flèches." />
    </div>
    <h3>Étapes</h3>
    <Stepper label="Nouveau déploiement" current={stepNow} steps={[
      { label: 'Source', description: 'Dépôt et branche' },
      { label: 'Réglages', description: 'Variables et ports' },
      { label: 'Vérification' },
      { label: 'Mise en ligne' },
    ]} />
    <div class="row">
      <Button variant="secondary" size="s" disabled={stepNow === 0} onclick={() => stepNow--}>Précédent</Button>
      <Button size="s" disabled={stepNow === 3} onclick={() => stepNow++}>Suivant</Button>
    </div>
    <h3>Curseurs</h3>
    <div class="grid3">
      <Slider label="Volume" bind:value={volume} format={(v) => `${v} %`} />
      <Slider label="Budget mensuel" min={0} max={100} step={5} bind:range={budget} format={(v) => `${v} €`} />
      <Slider label="Qualité" min={1} max={5} step={1} ticks bind:value={quality} format={(v) => ['Brouillon', 'Basse', 'Moyenne', 'Haute', 'Maximale'][v - 1]} />
    </div>
    <h3>Étiquettes</h3>
    <TagInput label="Étiquettes du service" bind:tags placeholder="Ajouter une étiquette" help="Entrée ou virgule pour valider, Retour arrière pour retirer la dernière." />
    <h3>Liste réordonnable</h3>
    <SortableList label="Ordre de démarrage" bind:items={order} />
  </Section>

  <Section title="Pages et mobile" note="Pages d’état, premier écran, menu contextuel, navigation et feuille du bas pour téléphone, visite guidée, appairage.">
    <h3>Pages d’état</h3>
    <Segmented label="Page affichée" bind:value={statusKind} options={[
      { value: 'not-found', label: '404' }, { value: 'error', label: '500' }, { value: 'expired', label: 'Session' },
      { value: 'forbidden', label: 'Accès' }, { value: 'no-vpn', label: 'VPN' },
    ]} />
    <div class="frame">
      <StatusPage kind={statusKind} heading="h3"
        steps={statusKind === 'no-vpn' ? ['Ouvre l’app NetBird.', 'Clique sur « Se connecter ».', 'Reviens ici et réessaie.'] : undefined}
        detail={statusKind === 'error' ? 'Incident 7f3a-21c (exemple)' : undefined}>
        {#snippet actions()}
          {#if statusKind === 'expired'}<Button>Se reconnecter</Button>
          {:else if statusKind === 'no-vpn' || statusKind === 'error'}<Button>Réessayer</Button>
          {:else if statusKind === 'forbidden'}<Button variant="secondary">Retour</Button><Button>Demander l’accès</Button>
          {:else}<Button>Retour à l’accueil</Button>{/if}
        {/snippet}
      </StatusPage>
    </div>
    <h3>Première connexion</h3>
    <div class="frame">
      <WelcomeScreen app="Chandeploy" title="Bienvenue" subtitle="Crée ton compte pour commencer. Tu pourras tout changer plus tard." heading="h3">
        <TextField label="Nom affiché" placeholder="Ton prénom" />
        <TextField label="Mot de passe" type="password" help="12 caractères au moins." />
        <Button>Créer mon compte</Button>
        {#snippet footer()}Compte invité par un administrateur (exemple).{/snippet}
      </WelcomeScreen>
    </div>
    <h3>Menu contextuel</h3>
    <ContextMenu items={[
      { label: 'Ouvrir', icon: Layers, onselect: () => (lastAction = 'Ouvrir') },
      { label: 'Copier le lien', icon: Link, shortcut: 'Ctrl C', onselect: () => (lastAction = 'Copier le lien') },
      { label: 'Supprimer', icon: Trash2, danger: true, separator: true, onselect: () => (lastAction = 'Supprimer') },
    ]}>
      <button type="button" class="context-zone">Clic droit ici, appui long au doigt, ou touche Menu au clavier{lastAction ? ` (dernier choix : ${lastAction})` : ''}</button>
    </ContextMenu>
    <h3>Téléphone</h3>
    <div class="phone">
      <div class="phone-body">
        <p class="muted">Onglet : {mobileTab}</p>
        <Button onclick={() => (sheetOpen = true)}>Ouvrir la feuille du bas</Button>
      </div>
      <BottomTabs label="Navigation mobile" fixed={false} bind:current={mobileTab} tabs={[
        { id: 'accueil', label: 'Accueil', icon: Home },
        { id: 'apps', label: 'Apps', icon: LayoutGrid },
        { id: 'alertes', label: 'Alertes', icon: BellIcon, badge: 3 },
        { id: 'compte', label: 'Compte', icon: User },
      ]} />
    </div>
    <BottomSheet bind:open={sheetOpen} title="Partager le service">
      <p class="muted">Glisse la poignée vers le bas, touche le fond ou appuie sur Échap pour fermer.</p>
      <div class="row" style="margin-top: 16px">
        <Button variant="secondary" onclick={() => (sheetOpen = false)}>Annuler</Button>
        <Button onclick={() => (sheetOpen = false)}>Copier le lien</Button>
      </div>
    </BottomSheet>
    <h3>Visite guidée</h3>
    <div class="row"><Button variant="secondary" onclick={() => (tourOpen = true)}>Lancer la visite</Button></div>
    <Tour bind:open={tourOpen} steps={[
      { target: 'header .chanui-field', title: 'Le thème', text: 'Choisis clair, sombre, ou laisse le système décider.' },
      { target: '.shell', title: 'La navigation', text: 'La barre latérale se replie pour laisser de la place au contenu.' },
      { target: '.phone', title: 'Sur téléphone', text: 'Les onglets du bas remplacent la barre latérale.' },
    ]} />
    <h3>Appairage</h3>
    <QrPairing matrix={pairing.matrix} code={pairing.code} expiresIn={120} onrenew={() => (pairing = makePairing())}
      instructions="Scanne ce code avec l’app Chanbeep, ou tape le code ci-dessous." />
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
