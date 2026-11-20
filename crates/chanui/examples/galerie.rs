//! Galerie native : `cargo run -p chanui --example galerie`
//! Les noms, versions et chiffres affichés sont des données d'exemple.
use std::rc::Rc;

use slint::{ComponentHandle, Model, SharedString, VecModel};

slint::include_modules!();

const COMMANDS: [(&str, &str, &str); 4] = [
    ("Nouveau déploiement", "Deploy", "Actions"),
    ("Ouvrir les journaux", "Deploy", "Actions"),
    ("Panel de comptes", "Deploy", "Résultats"),
    ("Réglages", "Chan", "Résultats"),
];

fn sans_accents(s: &str) -> String {
    s.to_lowercase()
        .chars()
        .map(|c| match c {
            'à' | 'â' | 'ä' => 'a',
            'é' | 'è' | 'ê' | 'ë' => 'e',
            'î' | 'ï' => 'i',
            'ô' | 'ö' => 'o',
            'ù' | 'û' | 'ü' => 'u',
            'ç' => 'c',
            other => other,
        })
        .collect()
}

/// Commandes dont le libellé contient la recherche ; le titre de groupe n'est montré qu'une fois.
fn filter_commands(query: &str) -> Vec<CommandEntry> {
    let q = sans_accents(query);
    let mut last_group = "";
    COMMANDS
        .iter()
        .filter(|(label, ..)| sans_accents(label).contains(&q))
        .map(|&(label, hint, group)| {
            let shown = if group == last_group { "" } else { group };
            last_group = group;
            CommandEntry { label: label.into(), hint: hint.into(), group: shown.into(), icon: Default::default() }
        })
        .collect()
}

fn main() -> Result<(), slint::PlatformError> {
    let galerie = Galerie::new()?;
    let toasts = Rc::new(VecModel::<ToastData>::default());
    galerie.set_toasts(toasts.clone().into());
    galerie.set_commands(Rc::new(VecModel::from(filter_commands(""))).into());

    let next_id = Rc::new(std::cell::Cell::new(1));
    galerie.on_show_toast({
        let toasts = toasts.clone();
        move |kind| {
            let (title, description, tone, action, progress) = match kind {
                0 => ("Déploiement terminé", "Panel de comptes est en ligne.", Tone::Success, "", -1.0),
                1 => ("Nouvelle version disponible", "Une mise à jour est prête.", Tone::Info, "", -1.0),
                2 => ("Échec de la synchronisation", "Le serveur ne répond pas.", Tone::Error, "Réessayer", -1.0),
                3 => ("Déploiement en cours", "Construction de l’image…", Tone::Accent, "", 64.0),
                _ => ("Déploiement supprimé", "", Tone::Success, "", -1.0),
            };
            let id = next_id.get();
            next_id.set(id + 1);
            toasts.insert(0, ToastData {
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
