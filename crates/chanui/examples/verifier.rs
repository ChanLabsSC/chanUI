//! Banc d'essai de la galerie native : clics et touches simulés, une image après chaque étape.
//! `cargo run -p chanui --example verifier` écrit captures/verif/*.png (fenêtre 1100 × 900, comme à l'écran).
use std::rc::Rc;
use std::time::Duration;

use i_slint_backend_testing::{ElementHandle, ElementRoot};
use slint::platform::{Key, PointerEventButton, WindowEvent};
use slint::{ComponentHandle, Model, PhysicalSize, SharedString, VecModel};

slint::include_modules!();
include!("shared/uploads.rs");
include!("shared/data.rs");
include!("shared/inputs.rs");
include!("shared/pages.rs");
include!("shared/media.rs");
include!("shared/more.rs");
include!("shared/extras.rs");

const W: u32 = 1100;
const H: u32 = 900;

struct Banc {
    failures: std::cell::Cell<u32>,
    galerie: Galerie,
    out: std::path::PathBuf,
}

impl Banc {
    /// Temps simulé : avance par pas de 10 ms pour que minuteries et animations suivent.
    fn wait(&self, ms: u64) {
        for _ in 0..(ms / 10).max(1) {
            i_slint_backend_testing::mock_elapsed_time(Duration::from_millis(10));
        }
    }

    fn shot(&self, name: &str) {
        let snap = self.galerie.window().take_snapshot().expect("capture impossible");
        let bytes: Vec<u8> = snap.as_slice().iter().flat_map(|p| [p.r, p.g, p.b, p.a]).collect();
        image::RgbaImage::from_raw(snap.width(), snap.height(), bytes).unwrap().save(self.out.join(format!("{name}.png"))).unwrap();
        println!("{name}");
    }

    /// Élément visible portant ce nom ; un contrôle passe avant un simple texte du même nom (étiquette).
    fn try_find(&self, label: &str) -> Option<ElementHandle> {
        let visible: Vec<_> = ElementHandle::find_by_accessible_label(&self.galerie, label)
            .filter(|e| {
                let p = e.absolute_position();
                e.is_valid() && p.y >= 0.0 && p.y + e.size().height <= H as f32
            })
            .collect();
        let is_text = |e: &ElementHandle| e.accessible_role() == Some(i_slint_backend_testing::AccessibleRole::Text);
        visible.iter().find(|e| !is_text(e)).or(visible.first()).cloned()
    }

    /// Cherche un élément visible ; sinon fait défiler la galerie depuis le haut jusqu'à le trouver.
    fn find(&self, label: &str) -> Option<ElementHandle> {
        if let Some(e) = self.try_find(label) {
            return Some(e);
        }
        self.scroll(100_000.0);
        for _ in 0..60 {
            if let Some(e) = self.try_find(label) {
                self.wait(300);
                return Some(e);
            }
            self.scroll(-500.0);
        }
        println!("  ÉCHEC : élément introuvable : {label}");
        self.failures.set(self.failures.get() + 1);
        None
    }

    /// Clic réel au centre de l'élément.
    fn click(&self, label: &str) {
        let Some(e) = self.find(label) else { return };
        let pos = e.absolute_position();
        let size = e.size();
        let at = slint::LogicalPosition::new(pos.x + size.width / 2.0, pos.y + size.height / 2.0);
        let win = self.galerie.window();
        win.dispatch_event(WindowEvent::PointerMoved { position: at });
        win.dispatch_event(WindowEvent::PointerPressed { position: at, button: PointerEventButton::Left });
        self.wait(40);
        win.dispatch_event(WindowEvent::PointerReleased { position: at, button: PointerEventButton::Left });
        win.dispatch_event(WindowEvent::PointerExited);
        self.wait(30);
    }

    fn scroll(&self, delta_y: f32) {
        // Dans la marge : au centre, une liste virtuelle garderait la molette.
        let at = slint::LogicalPosition::new(10.0, H as f32 / 2.0);
        self.galerie.window().dispatch_event(WindowEvent::PointerScrolled { position: at, delta_x: 0.0, delta_y });
        self.wait(30);
    }

    /// Vérifie qu'un élément est visible (taille réelle, opaque) ; note l'échec sinon.
    fn expect(&self, label: &str, visible: bool) {
        let shown = ElementHandle::find_by_accessible_label(&self.galerie, label)
            .any(|e| e.is_valid() && e.size().width > 0.0 && e.size().height > 0.0 && e.computed_opacity() > 0.5);
        if shown != visible {
            println!("  ÉCHEC : « {label} » devrait être {}", if visible { "visible" } else { "absent" });
            self.failures.set(self.failures.get() + 1);
        }
    }

    fn check(&self, ok: bool, what: &str) {
        if !ok {
            println!("  ÉCHEC : {what}");
            self.failures.set(self.failures.get() + 1);
        }
    }

    /// Vérifie la valeur lue par les lecteurs d'écran (jauges, curseurs).
    fn expect_value(&self, label: &str, value: &str) {
        let got: Vec<String> = ElementHandle::find_by_accessible_label(&self.galerie, label)
            .filter_map(|e| e.accessible_value().map(|v| v.to_string()))
            .collect();
        if !got.iter().any(|v| v == value) {
            println!("  ÉCHEC : « {label} » vaut {got:?}, attendu « {value} »");
            self.failures.set(self.failures.get() + 1);
        }
    }

    /// Ordre de la liste réordonnable, lu dans le modèle tenu par l'app.
    fn expect_order(&self, want: &[&str]) {
        let got: Vec<String> = self.galerie.get_order().iter().map(|s| s.to_string()).collect();
        if got != want {
            println!("  ÉCHEC : ordre {got:?}, attendu {want:?}");
            self.failures.set(self.failures.get() + 1);
        }
    }

    fn right_click(&self, label: &str) {
        let Some(e) = self.find(label) else { return };
        let p = e.absolute_position();
        let at = slint::LogicalPosition::new(p.x + e.size().width / 2.0, p.y + e.size().height / 2.0);
        let win = self.galerie.window();
        win.dispatch_event(WindowEvent::PointerMoved { position: at });
        win.dispatch_event(WindowEvent::PointerPressed { position: at, button: PointerEventButton::Right });
        win.dispatch_event(WindowEvent::PointerReleased { position: at, button: PointerEventButton::Right });
        self.wait(30);
    }

    /// Glisse depuis le haut de l'élément `label` (décalé de `dx`), de `dy` pixels, en dix pas.
    fn drag_from(&self, label: &str, dx: f32, dy: f32) {
        let Some(e) = self.try_find(label) else {
            println!("  ÉCHEC : élément introuvable : {label}");
            self.failures.set(self.failures.get() + 1);
            return;
        };
        let p = e.absolute_position();
        let mut at = slint::LogicalPosition::new(p.x + e.size().width / 2.0 + dx, p.y + 12.0);
        let win = self.galerie.window();
        win.dispatch_event(WindowEvent::PointerMoved { position: at });
        win.dispatch_event(WindowEvent::PointerPressed { position: at, button: PointerEventButton::Left });
        for _ in 0..10 {
            at.y += dy / 10.0;
            win.dispatch_event(WindowEvent::PointerMoved { position: at });
            self.wait(20);
        }
        win.dispatch_event(WindowEvent::PointerReleased { position: at, button: PointerEventButton::Left });
        win.dispatch_event(WindowEvent::PointerExited);
    }

    /// Glisse la poignée de la ligne `label` de `dy` pixels (vers le haut si négatif).
    fn drag_handle(&self, label: &str, dy: f32) {
        let Some(row) = self.find(label) else { return };
        let p = row.absolute_position();
        let mut at = slint::LogicalPosition::new(p.x + 28.0, p.y + row.size().height / 2.0);
        let win = self.galerie.window();
        win.dispatch_event(WindowEvent::PointerMoved { position: at });
        win.dispatch_event(WindowEvent::PointerPressed { position: at, button: PointerEventButton::Left });
        for _ in 0..10 {
            at.y += dy / 10.0;
            win.dispatch_event(WindowEvent::PointerMoved { position: at });
            self.wait(20);
        }
        win.dispatch_event(WindowEvent::PointerReleased { position: at, button: PointerEventButton::Left });
        win.dispatch_event(WindowEvent::PointerExited);
    }

    fn expect_selected(&self, label: &str) {
        let selected = ElementHandle::find_by_accessible_label(&self.galerie, label).any(|e| e.accessible_item_selected() == Some(true));
        if !selected {
            println!("  ÉCHEC : « {label} » devrait être choisi");
            self.failures.set(self.failures.get() + 1);
        }
    }

    /// Sideways drag from the middle of an element.
    fn drag_across(&self, label: &str, dx: f32) {
        let Some(e) = self.find(label) else { return };
        let (p, size) = (e.absolute_position(), e.size());
        let mut at = slint::LogicalPosition::new(p.x + size.width / 2.0, p.y + size.height / 2.0);
        let win = self.galerie.window();
        win.dispatch_event(WindowEvent::PointerMoved { position: at });
        win.dispatch_event(WindowEvent::PointerPressed { position: at, button: PointerEventButton::Left });
        for _ in 0..10 {
            at.x += dx / 10.0;
            win.dispatch_event(WindowEvent::PointerMoved { position: at });
            self.wait(20);
        }
        win.dispatch_event(WindowEvent::PointerReleased { position: at, button: PointerEventButton::Left });
        win.dispatch_event(WindowEvent::PointerExited);
        self.wait(30);
    }

    fn hover(&self, label: &str) {
        let Some(e) = self.find(label) else { return };
        let pos = e.absolute_position();
        let size = e.size();
        let at = slint::LogicalPosition::new(pos.x + size.width / 2.0, pos.y + size.height / 2.0);
        self.galerie.window().dispatch_event(WindowEvent::PointerMoved { position: at });
    }

    fn key(&self, key: impl Into<SharedString>) {
        let text: SharedString = key.into();
        let win = self.galerie.window();
        win.dispatch_event(WindowEvent::KeyPressed { text: text.clone() });
        win.dispatch_event(WindowEvent::KeyReleased { text });
        self.wait(30);
    }

    fn ctrl(&self, letter: &str) {
        let win = self.galerie.window();
        win.dispatch_event(WindowEvent::KeyPressed { text: Key::Control.into() });
        self.key(letter);
        win.dispatch_event(WindowEvent::KeyReleased { text: Key::Control.into() });
    }
}

fn main() {
    // Moteur de test officiel : temps simulé, fenêtres surgissantes dans la fenêtre, vrai rendu logiciel.
    slint::platform::set_platform(Box::new(i_slint_backend_testing::TestingBackend::new(
        i_slint_backend_testing::TestingBackendOptions {
            mock_time: true,
            threading: true,
            renderer_name: Some("software".into()),
        },
    )))
    .unwrap();
    let galerie = Galerie::new().unwrap();
    slint::select_bundled_translation("fr").expect("French translation is bundled");
    galerie.window().set_size(PhysicalSize::new(W, H));
    galerie.show().unwrap();

    // Même logique que la galerie (toasts, palette).
    let toasts = Rc::new(VecModel::<ToastData>::default());
    galerie.set_toasts(toasts.clone().into());
    let next = Rc::new(std::cell::Cell::new(1));
    let past = wire_notifications(&galerie);
    galerie.on_show_toast({
        let (toasts, past, weak) = (toasts.clone(), past.clone(), galerie.as_weak());
        move |kind| {
            let id = next.get();
            next.set(id + 1);
            let (title, tone) = match kind {
                0 => ("Déploiement terminé", Tone::Success),
                2 => ("Échec de la synchronisation", Tone::Error),
                5 => ("Liste effacée", Tone::Neutral),
                6 => ("Liste rétablie", Tone::Success),
                _ => ("Nouvelle version disponible", Tone::Info),
            };
            past.insert(0, NotificationEntry { title: title.into(), time: "14:32".into(), tone, unread: true, ..Default::default() });
            weak.unwrap().set_unread(weak.unwrap().get_unread() + 1);
            toasts.push(ToastData {
                id,
                title: title.into(),
                description: "Description d’exemple.".into(),
                tone,
                action: ["", "", "Réessayer", "", "", "Annuler", ""][kind as usize].into(),
                progress: -1.0,
                auto_dismiss: true,
            });
        }
    });
    galerie.on_toast_action({
        let (toasts, weak) = (toasts.clone(), galerie.as_weak());
        move |id| {
            if toasts.iter().any(|t| t.id == id && t.title == "Liste effacée") {
                weak.unwrap().invoke_show_toast(6);
            }
        }
    });
    galerie.on_dismiss_toast({
        let toasts = toasts.clone();
        move |id| {
            if let Some(i) = toasts.iter().position(|t| t.id == id) {
                toasts.remove(i);
            }
        }
    });

    let commands: Vec<CommandEntry> = [("Nouveau déploiement", "Actions"), ("Réglages", "Résultats")]
        .iter()
        .map(|&(label, group)| CommandEntry { label: label.into(), group: group.into(), hint: "Chan".into(), icon: Default::default() })
        .collect();
    galerie.set_commands(Rc::new(VecModel::from(commands.clone())).into());
    galerie.on_palette_query({
        let weak = galerie.as_weak();
        move |q| {
            let q = q.to_lowercase();
            let list: Vec<_> = commands.iter().filter(|c| c.label.to_lowercase().replace('é', "e").contains(&q)).cloned().collect();
            weak.unwrap().set_commands(Rc::new(VecModel::from(list)).into());
        }
    });
    galerie.on_run_command({
        let weak = galerie.as_weak();
        move |i| {
            let g = weak.unwrap();
            let label = g.get_commands().row_data(i as usize).map(|c| c.label).unwrap_or_default();
            g.set_last_action(label);
        }
    });

    wire_uploads(&galerie);
    wire_data(&galerie);
    wire_inputs(&galerie);
    wire_pages(&galerie);
    wire_media(&galerie);
    wire_more(&galerie);
    wire_extras(&galerie);
    let out = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("captures/verif");
    std::fs::create_dir_all(&out).unwrap();
    let b = Banc { failures: Default::default(), galerie, out };
    b.wait(100);
    if std::env::var("LISTER").is_ok() {
        for e in ElementHandle::query_descendants(&b.galerie.root_element()).find_all().iter() {
            if let Some(l) = e.accessible_label() { if !l.is_empty() { println!("{:?} {:?} {:?}", e.accessible_role(), l, e.absolute_position()); } }
        }
        return;
    }
    if std::env::var("DEBUG").is_ok() {
        let show = |what: &str| {
            for l in ["Supprimer…", "Supprimer ce déploiement ?", "Annuler", "Réduire le menu", "Agrandir le menu", "Actions", "Modifier"] {
                for e in ElementHandle::find_by_accessible_label(&b.galerie, l) {
                    println!("[{what}] {l:?} pos={:?} taille={:?} opacité={}", e.absolute_position(), e.size(), e.computed_opacity());
                }
            }
        };
        show("avant");
        b.click("Supprimer…");
        b.wait(500);
        show("après Supprimer…");
        b.click("Réduire le menu");
        b.wait(500);
        show("après Réduire");
        b.click("Actions");
        b.wait(400);
        show("après Actions");
        return;
    }
    b.shot("01-depart");

    // Toasts
    b.click("Succès");
    b.click("Erreur avec action");
    b.wait(400);
    b.shot("02-toasts");
    // Survol : la pile se déploie et les fermetures automatiques attendent.
    b.hover("Échec de la synchronisation");
    b.wait(400);
    b.shot("02b-pile-deployee");
    b.wait(7500);
    b.expect("Déploiement terminé", true);
    b.galerie.window().dispatch_event(WindowEvent::PointerExited);
    b.wait(400);
    b.shot("02c-pile-repliee");

    // Fenêtre de confirmation
    b.click("Supprimer…");
    b.wait(450);
    b.shot("03-fenetre-ouverte");
    b.expect("Supprimer ce déploiement ?", true);
    b.key(Key::Escape);
    b.wait(350);
    b.shot("04-fenetre-fermee-echap");
    b.expect("Supprimer ce déploiement ?", false);
    b.click("Supprimer…");
    b.wait(450);
    b.click("Annuler");
    b.wait(350);
    b.shot("05-fenetre-annuler");

    // Menu
    b.click("Actions");
    b.wait(300);
    b.shot("06-menu-ouvert");
    b.expect("Modifier", true);
    b.key(Key::DownArrow);
    b.key(Key::Return);
    b.wait(300);
    b.shot("07-menu-choix");
    b.expect("Modifier", false);

    // Palette
    b.ctrl("k");
    b.wait(100);
    b.shot("08-palette");
    for c in ["r", "e", "g", "l"] {
        b.key(c);
    }
    b.wait(100);
    b.shot("09-palette-filtre");
    b.expect("Réglages", true);
    b.expect("Nouveau déploiement", false);
    b.key(Key::Return);
    b.wait(200);
    b.shot("10-palette-lancee");

    // Les toasts partent seuls après 7 s.
    b.wait(7500);
    b.shot("10b-toasts-partis");
    b.expect("Déploiement terminé", false);

    // Barre latérale
    b.click("Réduire le menu");
    b.wait(500);
    b.shot("11-barre-repliee");
    b.expect("Agrandir le menu", true);
    b.hover("Photos");
    b.wait(500);
    b.shot("12-barre-infobulle");
    b.click("Agrandir le menu");
    b.wait(500);

    // Liste déroulante
    b.click("Environnement");
    b.wait(300);
    b.shot("13-liste-ouverte");
    b.expect("Local", true);
    b.key(Key::DownArrow);
    b.key(Key::Return);
    b.wait(300);
    b.shot("14-liste-choix");

    // Focus clavier : depuis le bouton « Primaire », deux tabulations.
    b.click("Primaire");
    b.key(Key::Tab);
    b.key(Key::Tab);
    b.wait(100);
    b.shot("15-focus-clavier");

    // Accordéon : une section s'ouvre, l'autre se ferme.
    b.click("Peut-on revenir en arrière ?");
    b.wait(400);
    b.shot("17-accordeon");
    b.expect("Oui : chaque déploiement garde la version précédente, prête à être relancée.", true);
    b.expect("L’envoi d’une version d’un service sur un serveur, avec ses réglages.", false);

    // Zone de dépôt : envoi simulé, la vidéo trop lourde échoue.
    b.click("Ajouter des photos");
    b.wait(2500);
    b.shot("18-depot");
    b.expect("plage.jpg", true);
    b.click("Retirer plage.jpg");
    b.wait(200);
    b.expect("plage.jpg", false);

    // Lecteur audio : lecture puis pause.
    b.click("Lire");
    b.wait(1200);
    b.shot("19-lecteur");
    b.expect("Pause", true);
    b.click("Pause");
    b.expect("Lire", true);

    // Jauges : la mémoire passe de 64 % (normal) à 84 % (attention).
    b.click("+10 %");
    b.click("+10 %");
    b.wait(500);
    b.shot("20-jauges");
    b.expect_value("Mémoire", "84 %, Attention");
    b.expect_value("Disque", "94 %, Critique");

    // Journaux : masquer le niveau Info.
    b.click("Info 3");
    b.wait(200);
    b.find("Journaux du déploiement");
    b.shot("21-journaux");
    b.expect("09:13:02 Info deploy : Image envoyée au registre", false);
    b.expect("09:14:05 Erreur journal: Connexion refusée par la base (délai dépassé après 30 s)", true);
    b.click("Info 3");

    // Arborescence : clic sur « lib », puis clavier : droite ouvre, droite descend, Entrée choisit.
    b.click("lib");
    b.wait(100);
    b.expect("index.ts", true);
    b.click("lib");
    b.key(Key::RightArrow);
    b.key(Key::RightArrow);
    b.key(Key::Return);
    b.wait(300);
    b.shot("22-arborescence");
    b.expect_selected("index.ts");

    // Date : ouverture, flèches, mois suivant, Entrée.
    b.click("Date de mise en ligne");
    b.wait(300);
    b.key(Key::RightArrow);
    b.key(Key::DownArrow);
    b.key(Key::PageDown);
    b.wait(100);
    b.shot("23-calendrier");
    b.key(Key::Return);
    b.wait(300);
    b.expect_value("Date de mise en ligne", "28 déc. 2026");

    // Période : deux jours au clavier.
    b.click("Période des journaux");
    b.wait(300);
    b.key(Key::Return);
    b.key(Key::RightArrow);
    b.key(Key::RightArrow);
    b.wait(100);
    b.shot("24-periode");
    b.key(Key::Return);
    b.wait(300);
    b.expect_value("Période des journaux", "20 nov. 2026 → 22 nov. 2026");

    // Heure : flèche haut sur les heures.
    b.click("Heures");
    b.key(Key::UpArrow);
    b.expect_value("Heures", "15");

    // Curseurs : flèche et Fin ; la poignée basse ne dépasse pas la haute.
    b.click("Volume");
    b.key(Key::RightArrow);
    b.expect_value("Volume", "41 %");
    b.click("Budget mensuel (min)");
    b.key(Key::End);
    b.expect_value("Budget mensuel (min)", "70 €");
    b.click("Qualité");
    b.key(Key::RightArrow);
    b.expect_value("Qualité", "Haute");
    b.shot("25-curseurs");

    // Étiquettes : saisie puis Entrée, Retour arrière retire.
    b.click("Étiquettes du service");
    for c in ["t", "e", "s", "t"] {
        b.key(c);
    }
    b.key(Key::Return);
    b.wait(100);
    b.expect("test", true);
    b.key(Key::Backspace);
    b.wait(100);
    b.expect("test", false);

    // Liste : clavier (Espace, deux fois bas, Espace), puis Échap annule un nouveau déplacement.
    b.click("Panel de comptes");
    b.key(" ");
    b.key(Key::DownArrow);
    b.key(Key::DownArrow);
    b.key(" ");
    b.wait(300);
    b.shot("26-liste-clavier");
    b.expect_order(&["Serveur MCP", "Journal de vie", "Panel de comptes", "Photos"]);
    b.key(" ");
    b.key(Key::UpArrow);
    b.key(Key::Escape);
    b.expect_order(&["Serveur MCP", "Journal de vie", "Panel de comptes", "Photos"]);
    // Souris : « Photos » glissée tout en haut par sa poignée.
    b.drag_handle("Photos", -200.0);
    b.wait(300);
    b.shot("27-liste-souris");
    b.expect_order(&["Photos", "Serveur MCP", "Journal de vie", "Panel de comptes"]);

    // Pages d'état : bascule sur « VPN ».
    b.click("VPN");
    b.wait(200);
    b.expect("Pas de connexion au VPN", true);
    b.shot("28-page-vpn");
    b.click("Session");
    b.wait(200);
    b.expect("Session expirée", true);

    // Menu contextuel : clic droit, flèche bas, Entrée.
    b.right_click("Zone du menu contextuel");
    b.wait(300);
    b.shot("29-menu-contextuel");
    b.expect("Copier le lien", true);
    b.key(Key::DownArrow);
    b.key(Key::Return);
    b.wait(300);
    b.expect("Copier le lien", false);
    if b.galerie.get_last_action() != "Copier le lien" {
        println!("  ÉCHEC : choix du menu contextuel : {:?}", b.galerie.get_last_action());
        b.failures.set(b.failures.get() + 1);
    }

    // Téléphone : onglet « Alertes ».
    b.click("Alertes, 3");
    b.wait(200);
    b.expect("Onglet : alertes", true);

    // Feuille du bas : Échap ferme ; glisser la poignée vers le bas ferme aussi.
    b.click("Ouvrir la feuille du bas");
    b.wait(500);
    b.shot("30-feuille");
    b.expect("Partager le service", true);
    b.key(Key::Escape);
    b.wait(400);
    b.expect("Partager le service", false);
    b.click("Ouvrir la feuille du bas");
    b.wait(500);
    b.drag_from("Partager le service", 0.0, 200.0);
    b.wait(400);
    b.expect("Partager le service", false);

    // Visite guidée : trois étapes à l'Entrée.
    b.click("Lancer la visite");
    b.wait(500);
    b.shot("31-visite");
    b.expect("Les pages d’état", true);
    b.key(Key::Return);
    b.wait(400);
    b.expect("Sur téléphone", true);
    b.key(Key::Return);
    b.key(Key::Return);
    b.wait(300);
    b.expect("L’appairage", false);

    // Appairage : code QR et code à taper.
    b.find("Code QR à scanner");
    b.shot("32-appairage");
    b.expect("Code QR à scanner", true);

    // Library: chips, combobox with search, virtual grid and list from the keyboard.
    b.click("Rock 342");
    b.click("Artiste");
    b.wait(100);
    for c in ["e", "l", "o"] {
        b.key(c);
    }
    b.expect("Éloïse Marchand", true);
    b.expect("Mira Sol", false);
    b.shot("33-combobox");
    b.key(Key::Return);
    b.wait(100);
    b.expect_value("Artiste", "Éloïse Marchand");
    b.click("Lire: Lumières du port 1");
    b.find("Dernier choix : Album lancé"); // expect() ignores what is scrolled out
    b.click("Avions en papier 2, Mira Sol");
    b.key(Key::RightArrow);
    b.shot("34-grille-clavier");
    b.find("Dernier choix : Album 2");
    b.key(Key::Return);
    b.find("Dernier choix : Album 3");
    b.shot("34-bibliotheque");
    b.click("Titre 2, Mira Sol");
    b.expect("Dernier choix : Titre 2", true);
    b.key(Key::DownArrow);
    b.key(Key::DownArrow);
    b.key(Key::Return);
    b.expect("Dernier choix : Titre 4", true);

    // Structure: “More” tab, form, typed confirmation.
    b.click("Largeur de téléphone");
    b.wait(300);
    b.click("Plus");
    b.wait(500);
    b.shot("35-coque");
    b.key(Key::Tab);
    b.key(Key::Tab);
    b.key(Key::Return);
    b.wait(500);
    b.expect("Page de la coque : 5", true);
    b.click("Adresse de contact");
    for _ in 0.."exemple.fr".len() {
        b.key(Key::Backspace);
    }
    b.expect("Modifications non enregistrées", true);
    b.click("Enregistrer");
    b.expect("Vérifie ces champs", true);
    b.shot("36-formulaire");
    b.click("Annuler les modifications");
    b.expect("Vérifie ces champs", false);
    b.expect("Modifications non enregistrées", false);
    b.click("Effacer…");
    b.wait(500);
    b.shot("37-confirmation");
    b.key(Key::Return);
    b.expect("Effacer la bibliothèque ?", true);
    for c in "effacer".chars() {
        b.key(c);
    }
    b.key(Key::Return);
    b.wait(400);
    b.expect("Dernière réponse : effacée", true);
    b.click("Effacer…");
    b.wait(500);
    b.key(Key::Escape);
    b.wait(400);
    b.expect("Dernière réponse : annulée", true);

    // Player: lyrics, queue, repeat, accent; then the pictures.
    b.find("Titre suivant");
    b.click("Chacune m’attendait");
    b.wait(400);
    b.expect_selected("Chacune m’attendait");
    b.expect_value("Position de lecture", "0:19 / 1:00");
    b.click("Répétition : non");
    b.expect("Répétition : tout", true);
    b.click("File d’attente");
    b.wait(100);
    b.shot("38-file");
    b.click("Jardin lent, Trio Hart");
    b.key(Key::Escape);
    b.wait(100);
    b.expect("Jardin lent, Trio Hart", false);
    let theme = b.galerie.global::<ChanTheme>();
    let before = theme.get_accent();
    b.click("Accent de la jaquette");
    b.wait(50);
    b.check(theme.get_accent() != before && theme.get_accent().green() > theme.get_accent().red(), "l’accent suit la jaquette verte");
    b.shot("39-lecteur");
    b.click("Accent de la jaquette");
    b.wait(50);
    b.check(theme.get_accent() == before, "l’accent du thème revient");
    b.click("Voir les images");
    b.wait(100);
    b.expect("2 sur 3", true);
    b.key(Key::RightArrow);
    b.expect("3 sur 3", true);
    b.key("+");
    b.shot("40-images");
    b.key(Key::Escape);
    b.wait(50);
    b.expect("3 sur 3", false);

    // Remote control: arrows go from element to element, OK activates.
    b.click("Télécommande");
    b.click("Adresse de contact");
    b.key(Key::Tab); // to “Enregistrer”
    let press = |button| {
        chanui::remote::press(b.galerie.window(), button);
        b.wait(30);
    };
    let alerts = || ElementHandle::find_by_accessible_label(&b.galerie, "Alertes de sortie").find_map(|e| e.accessible_checked());
    press(chanui::remote::Button::Down);
    press(chanui::remote::Button::Ok);
    b.check(alerts() == Some(false), "bas puis OK éteint l’interrupteur suivant");
    press(chanui::remote::Button::Up);
    press(chanui::remote::Button::Up);
    b.key("x");
    b.expect("Modifications non enregistrées", true);
    b.click("Télécommande");

    // Table: sort, check, delete.
    let first = || b.galerie.get_server_rows().row_data(0).and_then(|r| r.row_data(0)).map(|c| c.text.to_string()).unwrap_or_default();
    b.click("Mémoire (Mo)");
    b.check(first() == "Serveur MCP", "tri croissant par mémoire");
    b.click("Mémoire (Mo)");
    b.check(first() == "Journal de vie", "tri décroissant par mémoire");
    b.click("Sélectionner Photos");
    b.expect("1 sélectionnés", true);
    b.find("Supprimer la sélection");
    b.shot("41-tableau");
    b.click("Supprimer la sélection");
    b.check(b.galerie.get_server_rows().row_count() == 3, "la ligne cochée est supprimée");
    b.expect("1 sélectionnés", false);
    b.click("Tout sélectionner");
    b.check(b.galerie.get_server_checked_count() == 3, "tout est coché");
    b.click("Tout désélectionner");
    b.check(b.galerie.get_server_checked_count() == 0, "plus rien n’est coché");

    // Popover and drawer.
    b.click("Filtres rapides");
    b.wait(100);
    b.expect("Le nom contient", true);
    b.shot("42-bulle");
    b.key(Key::Escape);
    b.wait(100);
    b.expect("Le nom contient", false);
    b.click("Ouvrir le tiroir");
    b.wait(500);
    b.expect("Version 1.4.2 en ligne, il y a 2 h", true);
    b.shot("43-tiroir");
    b.key(Key::Escape);
    b.wait(400);
    b.expect("Version 1.4.2 en ligne, il y a 2 h", false);

    // Small fields.
    b.click("Afficher le mot de passe");
    b.expect("Masquer le mot de passe", true);
    b.click("Augmenter: Répliques");
    b.expect_value("Répliques", "3");
    b.click("Répliques");
    b.key(Key::Backspace);
    b.key("9");
    b.key("9");
    b.key(Key::Return);
    b.expect_value("Répliques", "8");
    b.key(Key::DownArrow);
    b.expect_value("Répliques", "7");
    b.click("Augmenter: Vitesse");
    // Slint writes the decimal sign of the system.
    let speed = ElementHandle::find_by_accessible_label(&b.galerie, "Vitesse").find_map(|e| e.accessible_value()).unwrap_or_default();
    b.check(speed.replace(',', ".") == "1.75", "un pas de 0,25 donne 1,75");
    b.click("Copier");
    b.expect("Copié", true);
    // On-screen keyboard: clicks, then the arrows, like a remote.
    for key in ["a", "Majuscule", "Z", "Espace", "Symboles et accents", "é", "Lettres", "e", "Effacer"] {
        b.click(key);
    }
    b.expect_value("Film à trouver", "aZ é");
    b.shot("44-clavier");
    b.click("Film à trouver");
    b.key(Key::Tab); // password field
    b.key(Key::Tab); // its eye button
    b.key(Key::Tab); // keyboard, on the last clicked key: backspace, row 3
    b.key(Key::Return);
    b.expect_value("Film à trouver", "aZ ");
    b.key(Key::DownArrow);
    b.shot("44-clavier-fleches");
    b.key(Key::LeftArrow); // "."
    b.key(Key::Return);
    b.key(Key::LeftArrow); // space
    b.key(Key::LeftArrow); // "@"
    b.key(Key::Return);
    b.expect_value("Film à trouver", "aZ .@");
    b.key(Key::Tab); // PIN keypad, on "1"
    for _ in 0..5 {
        b.key(Key::Return);
    }
    for _ in 0..3 {
        b.key(Key::DownArrow);
    }
    b.key(Key::Return); // backspace
    b.click("Afficher le mot de passe");
    b.expect_value("Code PIN du profil", "111");
    b.shot("44-clavier-pin");
    b.click("Chercher");
    b.find("Texte validé : aZ .@");
    b.find("Ta note");
    b.shot("44-petits");
    b.expect_value("Ta note", "4 sur 5");
    b.expect_value("Note moyenne", "3 sur 5");

    // Chart, services and tasks.
    b.find("Heures d’écoute par mois");
    b.hover("Mai: 63 h");
    b.wait(200);
    b.shot("45-graphique");
    b.click("Courbe");
    b.find("Mai: 63 h");
    b.wait(200);
    b.shot("46-courbe");
    b.find("Télé en direct: Hors ligne");
    b.click("Pause: Lumières du port (FLAC)");
    b.expect("Reprendre: Lumières du port (FLAC)", true);
    b.shot("47-taches");
    b.click("Réessayer: Ciel de cuivre");
    b.click("Retirer: Le ferry");
    b.check(b.galerie.get_jobs().row_count() == 4, "la tâche retirée disparaît");

    // Row of covers and video.
    b.find("Ajouts récents");
    b.click("Suivant: Ajouts récents");
    b.wait(500);
    b.find("Précédent: Ajouts récents");
    b.shot("48-rangee");
    b.find("Sous-titres et audio");
    b.click("Chapitres");
    b.wait(100);
    b.shot("49-chapitres");
    // From the keyboard: positions in a shifted popup are not those of the window.
    b.key(Key::Tab);
    b.key(Key::Tab);
    b.key(Key::Return);
    b.wait(100);
    b.expect_value("Position de lecture", "0:05 / 0:12");
    b.click("Sous-titres et audio");
    b.wait(100);
    for _ in 0..3 {
        b.key(Key::Tab);
    }
    b.key(Key::Return);
    b.shot("50-pistes");
    b.key(Key::Escape);
    b.wait(100);
    b.expect("The ferry leaves at night.", true);
    b.shot("50-video");

    // Full screens.
    b.click("Owen");
    b.expect("Profil choisi : Owen", true);
    b.shot("51-profils");
    b.click("Connexion");
    b.shot("52-connexion");
    b.click("Réglages");
    b.expect("Jaquettes animées", true);
    b.expect("Même volume partout", false);
    b.click("Rechercher un réglage");
    for c in "meme".chars() {
        b.key(c);
    }
    b.wait(50);
    b.expect("Même volume partout", true);
    b.expect("Jaquettes animées", false);
    b.shot("53-reglages");
    for c in "zz".chars() {
        b.key(c);
    }
    b.wait(50);
    b.find("Aucun résultat");
    b.click("Apparence");
    b.expect("Jaquettes animées", true);
    b.click("Collection");
    b.click("Rechercher");
    for c in "mira".chars() {
        b.key(c);
    }
    b.wait(50);
    b.expect("Éléments : 50", true);
    b.click("Liste");
    b.wait(50);
    b.shot("54-collection");
    b.click("Fiche");
    b.wait(50);
    b.find("Mettre en favori");
    b.shot("55-fiche");
    b.click("Protégé");
    b.click("Déverrouiller"); // empty: the field takes the focus
    b.shot("55-mot-de-passe-vide");
    for c in "non".chars() {
        b.key(c);
    }
    b.key(Key::Return);
    b.wait(50);
    b.expect("Photos est ouvert", false);
    b.shot("55-mot-de-passe-refuse");
    // The refused password is selected: typing replaces it.
    for c in "demo".chars() {
        b.key(c);
    }
    b.key(Key::Return);
    b.wait(50);
    b.expect("Photos est ouvert", true);

    // Shared behaviours.
    b.click("Coupé");
    b.find("Tu es hors ligne");
    b.shot("56-connexion");
    b.click("Réessayer");
    b.expect("Reconnexion…", true);
    b.click("Connecté");
    b.expect("Connexion rétablie", true);
    b.wait(3200);
    b.expect("Connexion rétablie", false);
    b.click("Effacer une liste");
    b.wait(400);
    b.click("Annuler");
    b.wait(400);
    b.expect("Liste rétablie", true);
    b.click(&format!("Notifications, {} non lues", b.galerie.get_unread()));
    b.wait(100);
    b.shot("57-notifications");
    b.key(Key::Escape);
    b.wait(100);
    b.check(b.galerie.get_unread() == 0, "les notifications sont lues");
    b.click("Voir les raccourcis");
    b.wait(500);
    b.expect("Raccourcis clavier", true);
    b.shot("58-raccourcis");
    b.key(Key::Escape);
    b.wait(400);
    b.click("Télé");
    b.wait(200);
    b.find("Tout sélectionner");
    b.shot("59-tele");
    b.click("Normale");
    b.wait(200);

    // Places of the navigation in the shell.
    b.click("Largeur de téléphone");
    b.click("Flottante");
    b.find("Paroles");
    b.shot("80-flottante");
    b.click("Noms sous les icônes");
    b.find("Paroles");
    b.shot("81-compacte");
    b.click("À droite");
    b.click("Paroles");
    b.find("Page de la coque : 3");
    b.shot("82-droite");
    b.click("En haut");
    b.click("Albums");
    b.find("Page de la coque : 1");
    b.shot("83-haut-compacte");
    b.click("Noms sous les icônes");
    b.click("Flottante");
    b.click("Fichiers");
    b.key(Key::RightArrow);
    b.shot("84-haut");
    b.click("À droite");
    b.wait(400);
    b.shot("85-droite-ouverte");
    b.click("À gauche");

    // Music and requests.
    b.find("Arrêter le défilement");
    b.galerie.set_hero_index(0);
    b.wait(8200);
    b.check(b.galerie.get_hero_index() == 1, "la bannière avance toute seule");
    b.click("Arrêter le défilement");
    b.click("Suivant: À la une");
    b.wait(9000);
    b.check(b.galerie.get_hero_index() == 2, "la bannière reste arrêtée après une pause");
    b.shot("60-banniere");
    b.click("Pause: Avions en papier");
    b.click("Lire: Ciel de cuivre");
    b.expect("Pause: Ciel de cuivre", true);
    b.click("Favori: Ciel de cuivre");
    b.check(b.galerie.get_tracks().row_data(2).is_some_and(|t| t.favourite), "le morceau devient favori");
    b.click("Position du message vocal");
    b.check((b.galerie.get_wave_position() - 21_000).abs() < 500, "un clic au milieu de l’onde va au milieu");
    b.find("Demande du ferry de nuit: Téléchargement");
    b.shot("61-morceaux");
    b.click("Refusé");
    b.expect("Demande du ferry de nuit: Refusé", true);
    b.shot("61-refus");

    // Messages, panels and long lists.
    b.click("Message à Mira");
    for c in "ok".chars() {
        b.key(c);
    }
    let win = b.galerie.window();
    win.dispatch_event(WindowEvent::KeyPressed { text: Key::Shift.into() });
    b.key(Key::Return);
    win.dispatch_event(WindowEvent::KeyReleased { text: Key::Shift.into() });
    b.key('b');
    b.shot("62-message");
    b.key(Key::Return);
    let last = || b.galerie.get_messages().iter().last().unwrap_or_default();
    b.check(last() == "ok\nb", "Entrée envoie, Maj+Entrée va à la ligne");
    b.click("Joindre des fichiers");
    b.click("Joindre des fichiers");
    b.shot("62-fichiers");
    b.click("Retirer pochette-1.png");
    b.click("Envoyer");
    b.check(last() == "pochette-2.png", "les fichiers partent avec le message");
    b.drag_across("Largeur de la liste", -400.0);
    b.expect_value("Largeur de la liste", "20");
    b.click("O");
    b.wait(50);
    b.expect_value("Aller à une lettre", "O");
    b.find("Owen Hart");
    b.shot("63-lettres");
    b.click("X");
    b.expect_value("Aller à une lettre", "O");
    b.click("Choisir Jardin lent");
    b.find("1 sélectionnés");
    b.shot("64-selection");
    b.click("Tout sélectionner (3)");
    b.expect("3 sélectionnés", true);
    b.click("Effacer la sélection");
    b.wait(50);
    b.expect("3 sélectionnés", false);

    // Calendar and automations.
    b.find("Serre chaude");
    b.shot("70-calendrier");
    b.click("vendredi 25 décembre 2026, Événements : 1");
    b.check(b.galerie.get_release_day().day == 25, "un clic choisit le jour");
    b.click("Mois suivant");
    b.check(b.galerie.get_releases().row_data(7).is_some_and(|d| d.events.row_count() == 1), "les sorties du nouveau mois arrivent");
    b.find("Rien ce jour-là");
    b.click("Aujourd’hui");
    b.click("vendredi 18 décembre 2026, Événements : 4");
    b.click("Nuit blanche");
    b.check(b.galerie.get_last_action() == "Sortie 18/12 n° 3", "un clic ouvre la sortie");
    b.click("Ajouter une condition");
    b.check(b.galerie.get_rule_field() == 0, "la condition apparaît");
    b.click("Est égal à");
    for c in "Drame".chars() {
        b.key(c);
    }
    b.click("Texte du message");
    for c in "Nouveau ".chars() {
        b.key(c);
    }
    b.click("Titre");
    let message = || b.galerie.get_rule_params().row_data(1).unwrap_or_default().value;
    b.check(message() == "Nouveau {Titre}", "le champ s’ajoute au texte en cours");
    b.wait(30);
    b.key('!');
    b.expect_value("Texte du message", "Nouveau {Titre}!");
    b.shot("71-regle");
    b.click("Faire");
    b.wait(300);
    b.key(Key::Escape);
    b.key(Key::DownArrow);
    b.check(b.galerie.get_rule_params().row_data(1).is_some_and(|p| p.optional && p.value.is_empty()), "une autre action a d’autres paramètres");
    b.click("Il se passe");
    b.wait(300);
    b.key(Key::Escape);
    b.key(Key::DownArrow);
    b.check(b.galerie.get_rule_field() == -1 && b.galerie.get_rule_fields().row_count() == 0, "un autre événement retire la condition");
    b.shot("72-regle");

    // Activity and quick input.
    b.hover("Heures d’écoute par jour");
    b.wait(50);
    b.shot("65-activite");
    b.click("Télécharger en FLAC");
    b.check(b.galerie.get_last_action() == "FLAC", "l’action principale du bouton double");
    b.click("Autres formats");
    b.wait(300);
    b.shot("66-bouton-double");
    b.key(Key::DownArrow);
    b.key(Key::Return);
    b.wait(300);
    b.check(b.galerie.get_last_action() == "Opus", "le menu du bouton double");
    b.click("Code d’appairage");
    for c in "ab12c9z".chars() {
        b.key(c);
    }
    b.check(b.galerie.get_last_action() == "Code AB12C9", "le code complet, en capitales");
    b.expect_value("Code d’appairage", "AB12C9");
    b.click("Code du profil");
    for c in "12x99".chars() {
        b.key(c);
    }
    let described = ElementHandle::find_by_accessible_label(&b.galerie, "Code du profil").any(|e| e.accessible_description().is_some_and(|d| d == "Code incorrect."));
    b.check(described, "le mauvais code est annoncé");
    b.shot("67-code");
    b.click("Modifier le nom de la liste: Dimanche matin");
    b.wait(50);
    for c in "Pluie".chars() {
        b.key(c);
    }
    b.shot("68-modifier");
    b.key(Key::Return);
    b.check(b.galerie.get_last_action() == "Renommé : Pluie", "Entrée enregistre le nouveau nom");
    b.click("Modifier le nom de la liste: Pluie");
    b.wait(50);
    b.key('x');
    b.key(Key::Escape);
    b.expect("Modifier le nom de la liste: Pluie", true);
    b.wait(2500);
    b.shot("69-defilant");

    // Thème sombre
    b.galerie.global::<ChanTheme>().set_dark(true);
    b.wait(300);
    b.shot("16-sombre");
    let failures = b.failures.get();
    if failures > 0 {
        eprintln!("{failures} vérification(s) en échec");
        std::process::exit(1);
    }
    println!("Toutes les vérifications passent.");
}
