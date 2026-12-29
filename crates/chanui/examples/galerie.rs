//! Galerie native : `cargo run -p chanui --example galerie`
//! Les noms, versions et chiffres affichés sont des données d'exemple.
use std::rc::Rc;

use slint::{ComponentHandle, Model, SharedString, VecModel};

slint::include_modules!();
include!("shared/uploads.rs");
include!("shared/data.rs");
include!("shared/inputs.rs");
include!("shared/pages.rs");
include!("shared/media.rs");
include!("shared/more.rs");
include!("shared/extras.rs");

const COMMANDS: [(&str, &str, &str); 4] = [
    ("Nouveau déploiement", "Deploy", "Actions"),
    ("Ouvrir les journaux", "Deploy", "Actions"),
    ("Panel de comptes", "Deploy", "Résultats"),
    ("Réglages", "Chan", "Résultats"),
];

/// Commandes dont le libellé contient la recherche ; le titre de groupe n'est montré qu'une fois.
fn filter_commands(query: &str) -> Vec<CommandEntry> {
    let q = chanui::media::search_key(query);
    let mut last_group = "";
    COMMANDS
        .iter()
        .filter(|(label, ..)| chanui::media::search_key(label).contains(&q))
        .map(|&(label, hint, group)| {
            let shown = if group == last_group { "" } else { group };
            last_group = group;
            CommandEntry { label: label.into(), hint: hint.into(), group: shown.into(), icon: Default::default() }
        })
        .collect()
}

fn main() -> Result<(), slint::PlatformError> {
    let galerie = Galerie::new()?;
    // The gallery demo text is French: show the components in French too.
    slint::select_bundled_translation("fr").expect("French translation is bundled");
    let toasts = Rc::new(VecModel::<ToastData>::default());
    galerie.set_toasts(toasts.clone().into());
    galerie.set_commands(Rc::new(VecModel::from(filter_commands(""))).into());

    let next_id = Rc::new(std::cell::Cell::new(1));
    let past = wire_notifications(&galerie);
    galerie.on_show_toast({
        let (toasts, past, weak) = (toasts.clone(), past.clone(), galerie.as_weak());
        move |kind| {
            let (title, description, tone, action, progress) = match kind {
                0 => ("Déploiement terminé", "Panel de comptes est en ligne.", Tone::Success, "", -1.0),
                1 => ("Nouvelle version disponible", "Une mise à jour est prête.", Tone::Info, "", -1.0),
                2 => ("Échec de la synchronisation", "Le serveur ne répond pas.", Tone::Error, "Réessayer", -1.0),
                3 => ("Déploiement en cours", "Construction de l’image…", Tone::Accent, "", 64.0),
                5 => ("Liste effacée", "", Tone::Neutral, "Annuler", -1.0),
                6 => ("Liste rétablie", "", Tone::Success, "", -1.0),
                _ => ("Déploiement supprimé", "", Tone::Success, "", -1.0),
            };
            let id = next_id.get();
            next_id.set(id + 1);
            past.insert(0, NotificationEntry { title: title.into(), description: description.into(), time: "à l’instant".into(), tone, unread: true });
            weak.unwrap().set_unread(weak.unwrap().get_unread() + 1);
            toasts.push(ToastData {
                id,
                title: title.into(),
                description: description.into(),
                tone,
                action: action.into(),
                progress,
                auto_dismiss: progress < 0.0,
            });
        }
    });
    // Undo: the app puts the item back. Without a click, the toast leaves and nothing more happens.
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

    let weak = galerie.as_weak();
    galerie.on_palette_query(move |query| {
        if let Some(g) = weak.upgrade() {
            g.set_commands(Rc::new(VecModel::from(filter_commands(&query))).into());
        }
    });
    let weak = galerie.as_weak();
    galerie.on_run_command(move |index| {
        if let Some(g) = weak.upgrade() {
            let label: SharedString = g.get_commands().row_data(index as usize).map(|c| c.label).unwrap_or_default();
            g.set_last_action(label);
        }
    });

    // GALERIE_CAPTURE=fichier.png : capture faite par le vrai moteur de rendu, puis fermeture.
    if let Ok(path) = std::env::var("GALERIE_CAPTURE") {
        if std::env::var("GALERIE_SOMBRE").is_ok() {
            galerie.global::<ChanTheme>().set_dark(true);
        }
        // GALERIE_DEFILER=n[,m…] : défile de n pixels (puis m…) avant la capture, pour voir le bas de la galerie.
        if let Ok(steps) = std::env::var("GALERIE_DEFILER") {
            let weak = galerie.as_weak();
            slint::Timer::single_shot(std::time::Duration::from_millis(300), move || {
                let at = slint::LogicalPosition::new(500.0, 400.0);
                for dy in steps.split(',').filter_map(|v| v.trim().parse::<f32>().ok()) {
                    weak.unwrap().window().dispatch_event(slint::platform::WindowEvent::PointerScrolled { position: at, delta_x: 0.0, delta_y: -dy });
                }
            });
        }
        let weak = galerie.as_weak();
        slint::Timer::single_shot(std::time::Duration::from_millis(1500), move || {
            let g = weak.unwrap();
            let snap = g.window().take_snapshot().expect("capture impossible");
            let bytes: Vec<u8> = snap.as_slice().iter().flat_map(|p| [p.r, p.g, p.b, p.a]).collect();
            image::RgbaImage::from_raw(snap.width(), snap.height(), bytes).unwrap().save(&path).unwrap();
            println!("Capture : {path} ({}x{}, échelle {})", snap.width(), snap.height(), g.window().scale_factor());
            let _ = slint::quit_event_loop();
        });
    }

    wire_uploads(&galerie);
    wire_data(&galerie);
    wire_inputs(&galerie);
    wire_pages(&galerie);
    wire_media(&galerie);
    wire_more(&galerie);
    wire_extras(&galerie);
    galerie.run()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn filtre_sans_accents_et_groupes() {
        let r = filter_commands("regl");
        assert_eq!(r.len(), 1);
        assert_eq!(r[0].label, "Réglages");
        assert_eq!(r[0].group, "Résultats");
        let all = filter_commands("");
        assert_eq!(all.iter().filter(|c| !c.group.is_empty()).count(), 2);
    }
}
