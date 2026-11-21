# Utiliser ChanUI dans une app

ChanUI est le kit d'interface commun des apps Chan, avec le thème « Douceur ». Il existe en deux versions qui ont le même look et les mêmes composants :

- **web** : Svelte 5, paquet `chanui` dans `packages/chanui-web` ;
- **natif** : Rust et Slint, crate `chanui` dans `crates/chanui`.

Les deux sont générées à partir de `tokens/tokens.json` (couleurs, tailles, rayons, typographie, mouvement). Ce fichier est la seule source de vérité.

**Exemples de référence**

- La galerie montre chaque composant avec ses options :
  - web : `packages/chanui-web/gallery/App.svelte`, lancée avec `npm run galerie` ;
  - natif : `crates/chanui/ui/galerie.slint`, lancée avec `npm run galerie:natif`.
- Quand un doute porte sur les propriétés d'un composant, la galerie et le fichier du composant font foi.

---

## 1. Brancher ChanUI

### Web (Svelte 5 + Vite)

1. **Ajouter le paquet** (il est lu depuis son dossier, rien n'est téléchargé d'un CDN) :

   ```powershell
   pnpm add "chanui@file:D:/PROJET/chanUI/packages/chanui-web"
   ```

   Le projet doit déjà utiliser Svelte 5, Vite et `@sveltejs/vite-plugin-svelte`.

2. **Charger la base une seule fois**, dans le point d'entrée (`main.ts` ou équivalent). Elle apporte les polices, les tokens, le fond de page et l'anneau de focus :

   ```ts
   import 'chanui/style.css';
   ```

3. **Placer la zone des notifications une seule fois**, près de la racine de l'app :

   ```svelte
   <script>
     import { Toaster } from 'chanui';
   </script>

   <Toaster />
   ```

4. **Utiliser les composants** :

   ```svelte
   <script>
     import { Button, TextField, toast } from 'chanui';
   </script>

   <TextField label="Nom du service" bind:value={name} />
   <Button onclick={() => toast({ title: 'Enregistré', tone: 'success' })}>Enregistrer</Button>
   ```

**Thème.** Par défaut, ChanUI suit le thème du système. Pour forcer un thème, mets `data-chanui-theme="light"` ou `"dark"` sur `<html>`. Retire l'attribut pour revenir au système.

**Mouvement réduit.** Il est géré tout seul : si le système le demande, les durées tombent à zéro.

**Après une mise à jour de ChanUI**, recopie le paquet dans l'app :

```powershell
pnpm install --force
```

### Natif (Rust + Slint)

1. **Dépendances**, dans le `Cargo.toml` de l'app. Slint doit être en **1.19**, comme ChanUI :

   ```toml
   [dependencies]
   chanui = { path = "D:/PROJET/chanUI/crates/chanui" }
   slint = { version = "1.19", default-features = false, features = ["std", "compat-1-2", "accessibility", "backend-winit", "renderer-skia"] }

   [build-dependencies]
   slint-build = "1.19"
   ```

   Le moteur de rendu Skia donne un texte net et régulier sous Windows.

2. **`build.rs`**. ChanUI publie le chemin de ses composants dans la variable `DEP_CHANUI_UI`, et ce fichier le transmet au compilateur Slint :

   ```rust
   fn main() {
       let chanui = std::path::PathBuf::from(std::env::var("DEP_CHANUI_UI").expect("ajoute chanui aux [dependencies]"));
       let config = slint_build::CompilerConfiguration::new()
           .with_library_paths(std::collections::HashMap::from([("chanui".to_string(), chanui.join("index.slint"))]));
       slint_build::compile_with_config("ui/app.slint", config).expect("ui/app.slint ne compile pas");
   }
   ```

3. **Dans les fichiers `.slint` de l'app** :

   ```slint
   import { ChanTheme, ChanType, Button, TextField, Switch } from "@chanui";

   export component App inherits Window {
       default-font-family: "Nunito";
       background: ChanTheme.background;
       // …
   }
   ```

4. **Dans `main.rs`** : `slint::include_modules!();`, comme pour tout projet Slint.

**Exemple complet.** `crates/chanui-exemple` est une mini-app branchée exactement de cette façon. Lance-la avec :

```powershell
cargo run -p chanui-exemple
```

**Thème.** `ChanTheme.dark` suit le thème du système. L'app peut le forcer :

```rust
app.global::<ChanTheme>().set_dark(true);
```

**Mouvement réduit.** Les animations Slint suivent déjà le réglage du système. Les boucles (indicateur de chargement, squelette) s'arrêtent avec `ChanTheme.reduced-motion`.

**Logique partagée.** Le module `chanui::data` contient la logique pure de certains composants : différences de texte, courbe de tendance, arbre aplati.

---

## 2. Adapter une app existante

Le but est de **changer l'apparence sans rien changer d'autre**.

### Ce qui change

Uniquement les éléments d'interface :

- un bouton maison devient `Button` ;
- tout élément cliquable qui sert de bouton sans en être un (texte ou icône cliquable, bloc cliquable, lien qui déclenche une action au lieu d'ouvrir une page) devient aussi un `Button`, même s'il n'est pas cité ailleurs : même place, même action, même texte ;
- un champ devient `TextField`, `Select`, `Checkbox`… ;
- une notification devient `toast(…)` ;
- une fenêtre de confirmation devient `Modal` ;
- les couleurs, tailles, rayons et polices écrits en dur deviennent les tokens ChanUI.

### Ce qui ne change pas

- **La disposition** : l'ordre des éléments, leur placement, les colonnes, les grilles, les marges entre blocs, la structure des écrans et la navigation entre les écrans.
- **Le comportement** : ce que fait chaque bouton, les validations, les appels réseau, les données affichées, les raccourcis clavier existants.
- **Les textes** (libellés, messages), sauf pour corriger une faute évidente.
- **Le fonctionnement interne** : la logique, les modèles de données, l'organisation des fichiers et des modules.

Si un élément n'a pas d'équivalent dans ChanUI, garde-le tel quel et applique-lui seulement les tokens (couleurs, rayons, polices).

### Façon de procéder

1. Brancher ChanUI (partie 1) et vérifier que l'app démarre comme avant.
2. Avancer **écran par écran** : remplacer les éléments, puis lancer l'app.
3. Vérifier chaque écran comme un utilisateur :
   - vrais clics ;
   - navigation au clavier (Tab, Entrée, Échap, flèches) ;
   - thème clair et thème sombre ;
   - fenêtre étroite.
4. Un petit commit par écran, avec un message qui décrit ce qui a changé.

### Correspondances courantes

| Élément maison | ChanUI |
| --- | --- |
| bouton, lien qui agit | `Button` (variantes : principal, secondaire, discret, danger) |
| bouton avec seulement une icône | `Button` sans texte, avec `label` (obligatoire) |
| champ texte, mot de passe, recherche | `TextField` |
| zone de texte | `TextArea` |
| liste déroulante | `Select` |
| case à cocher, bouton radio, interrupteur | `Checkbox`, `Radio`, `Switch` |
| message dans la page | `Alert` |
| notification qui apparaît puis disparaît | `toast(…)` en web, `ToastStack` en natif |
| fenêtre de confirmation | `Modal` |
| menu « … » | `Menu` |
| onglets | `Tabs` ; choix exclusif court : `Segmented` |
| barre du haut, barre latérale | `TopBar`, `Sidebar` |
| tableau, liste | `Table`, `List` (web) / `ListFrame` + `ListRow` (natif) |
| bloc encadré | `Card` |
| étiquette d'état | `Badge` |
| chargement | `Spinner`, `ProgressBar`, `Skeleton` |
| liste vide | `EmptyState` |

---

## 3. Règles à respecter

- **Tokens uniquement** : aucune couleur, taille, rayon, ombre ou durée écrits en dur.
  - Web : variables `--chanui-…`.
  - Natif : globals `ChanTheme`, `ChanSize`, `ChanSpace`, `ChanRadius`, `ChanType`, `ChanMotion`.
- **Textes d'interface en français**, prêts à traduire.
  - Web : les textes internes des composants sont dans `src/lib/i18n` ;
  - Natif : `@tr(…)`.
- **Icônes** : uniquement la famille Lucide, en trait.
  - Web : `@lucide/svelte`.
  - Natif : `ChanIcons` ; pour ajouter une icône, l'inscrire dans `scripts/sync-assets.mjs` puis lancer `npm run assets`.
  - Pas d'émojis.
- **Accessibilité** :
  - de vrais éléments interactifs (jamais un bloc cliquable sans rôle) ;
  - un nom pour chaque bouton icône ;
  - des cibles d'au moins 44 px ;
  - tout faisable au clavier ;
  - un état jamais porté par la seule couleur.
- **Mouvement** : uniquement les durées et courbes des tokens, aucun rebond, et la sortie toujours un peu plus courte que l'entrée.
- **Tout est embarqué** : polices et icônes viennent du kit, rien n'est chargé depuis un CDN.

---

## 4. Catalogue

Même nom en web et en natif, sauf indication contraire.

| Famille | Composants |
| --- | --- |
| Actions et saisie | `Button`, `TextField`, `TextArea`, `Select`, `Checkbox`, `Radio`, `Switch`, `Spinner` |
| Retours | `Toaster` + `toast()` (web) / `ToastStack` (natif), `Alert`, `Badge`, `Counter` (natif), `ProgressBar`, `Skeleton`, `Tooltip`, `EmptyState` |
| Navigation | `TopBar`, `Sidebar`, `Tabs`, `Segmented`, `Breadcrumb`, `Pagination`, `Menu`, `Modal`, `CommandPalette` |
| Contenu | `Card` (+ `CardButton` en natif), `List` (web) / `ListFrame`, `ListRow`, `ListText` (natif), `Avatar`, `AvatarGroup`, `Table` |
| Interactifs | `Accordion`, `ChatBubble`, `DropZone`, `AudioPlayer` |
| Données | `LogViewer`, `StatCard`, `Gauge`, `FileTree`, `DiffViewer` |
| Saisies avancées | `DatePicker` (jour ou période), `TimeField`, `Stepper`, `Slider` (simple, deux poignées, paliers), `TagInput`, `SortableList` |
| Pages et mobile | `StatusPage` (404, 500, session expirée, accès refusé, pas de VPN), `WelcomeScreen`, `ContextMenu`, `BottomTabs`, `BottomSheet`, `Tour`, `QrPairing` |

**Différences en natif**

- **Listes (étiquettes, liste réordonnable, arborescence)** : l'app garde les données et les modifie quand le composant le demande (`added`, `removed`, `moved`, `toggle`…).
- **Fichiers** : la zone de dépôt s'ouvre au clic ou au clavier, car Slint 1.19 ne reçoit pas encore les fichiers glissés depuis le système.
- **Lecteur audio** : il ne fait que l'interface ; l'app lit le son.
- **Code QR** : l'app fournit le tracé du code (`qr-path`) ; un encodeur comme le crate `qrcode` suffit.
