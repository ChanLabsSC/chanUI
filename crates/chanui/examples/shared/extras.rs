// Tracks, requests, messages, long list and activity of the gallery (included by galerie.rs, verifier.rs and capture.rs).
fn wire_extras(galerie: &Galerie) {
    let cover = |i: i32| galerie.get_albums().iter().nth(i as usize).map(|a| a.cover).unwrap_or_default();
    let tracks = Rc::new(VecModel::from_iter(
        [("Lumières du port", "Les Lanternes", 214, true, false), ("Avions en papier", "Mira Sol", 187, false, false), ("Ciel de cuivre", "Trio Hart", 305, false, false), ("Démo sans titre", "Fichier absent", 96, false, true)]
            .into_iter()
            .enumerate()
            .map(|(i, (title, subtitle, seconds, favourite, disabled))| TrackEntry { title: title.into(), subtitle: subtitle.into(), cover: cover(i as i32), length: seconds * 1000, favourite, disabled }),
    ));
    galerie.set_tracks(tracks.clone().into());
    galerie.on_track_favourite(move |i| {
        if let Some(mut track) = tracks.row_data(i as usize) {
            track.favourite = !track.favourite;
            tracks.set_row_data(i as usize, track);
        }
    });

    let samples: Vec<f32> = (0..6000).map(|i| (i as f32 * 0.09).sin() * (i as f32 * 0.0023).cos()).collect();
    galerie.set_wave_peaks(Rc::new(VecModel::from(chanui::media::peaks(&samples, 60))).into());

    let slides = [
        ("Le long chemin", "2024 · 1 h 52 · Documentaire", "Trois grimpeurs, un hiver, et une montagne que personne n’avait tentée par le nord."),
        ("Le ferry de nuit", "2025 · 8 épisodes · Mystère", "La dernière traversée de la saison part avec un passager de trop."),
        ("Jardin lent", "2023 · 1 h 34 · Drame", "Deux sœurs héritent d’une serre et de tout ce qui y pousse."),
    ];
    let slides = slides.into_iter().enumerate().map(|(i, (title, subtitle, description))| HeroEntry { title: title.into(), subtitle: subtitle.into(), description: description.into(), image: cover(i as i32) });
    galerie.set_hero_slides(Rc::new(VecModel::from_iter(slides)).into());

    let files = Rc::new(VecModel::<slint::SharedString>::default());
    galerie.set_draft_files(files.clone().into());
    galerie.on_draft_attach({
        let files = files.clone();
        move || files.push(format!("pochette-{}.png", files.row_count() + 1).into())
    });
    galerie.on_draft_file_removed({
        let files = files.clone();
        move |i| {
            files.remove(i as usize);
        }
    });
    let messages = Rc::new(VecModel::from(vec![slint::SharedString::from("Les pochettes sont prêtes ?")]));
    galerie.set_messages(messages.clone().into());
    galerie.on_message_sent(move |text| {
        let names: Vec<String> = files.iter().map(|f| f.to_string()).collect();
        messages.push(std::iter::once(text.trim().to_string()).chain(names).filter(|t| !t.is_empty()).collect::<Vec<_>>().join("\n").into());
        files.set_vec(Vec::new());
    });

    let artists = [
        "7 Rivières", "Ada Quill", "Aster", "Blue Kiosk", "Cassia", "Corvid", "Dune", "Éloïse Marchand", "Fougère", "Gale", "Halcyon", "Iris Vane", "Juno Park", "Kestrel", "Les Lanternes", "Marée basse", "Mira Sol",
        "Nord", "Owen Hart", "Palissade", "Quiétude", "Ruska", "Safran", "Tern", "Umber", "Velours", "Wren", "Yarrow",
    ];
    galerie.set_rail_artists(Rc::new(VecModel::from_iter(artists.map(|title| VirtualRow { title: title.into(), ..Default::default() }))).into());
    galerie.set_artist_letters(Rc::new(VecModel::from(chanui::text::letters(artists).to_vec())).into());
    galerie.on_artist_at(move |letter| artists.iter().position(|a| chanui::text::letter_index(a) == letter as usize).unwrap_or(0) as i32);

    // 53 weeks from Monday 22 December 2025.
    let values: Vec<f32> = (0..371).map(|i| ((i as f32 * 0.21).sin() * 6.0 + (i as f32 * 1.7).sin() * 5.0).round().max(0.0)).collect();
    let months = [("déc.", 31), ("janv.", 31), ("févr.", 28), ("mars", 31), ("avril", 30), ("mai", 31), ("juin", 30), ("juil.", 31), ("août", 31), ("sept.", 30), ("oct.", 31), ("nov.", 30), ("déc.", 31)];
    let mut dates = months.iter().flat_map(|(name, days)| (1..=*days).map(move |d| (d, *name))).skip(21);
    let levels = chanui::data::heat_levels(&values);
    let mut starts = Vec::new();
    let days: Vec<HeatEntry> = values
        .iter()
        .zip(levels)
        .enumerate()
        .map(|(i, (value, level))| {
            let (day, month) = dates.next().expect("one date per value");
            if day == 1 {
                starts.push(HeatMonth { label: month.into(), week: (i as i32 + 6) / 7 });
            }
            HeatEntry { label: format!("{day} {month} : {value} h").into(), level: level as i32 }
        })
        .collect();
    galerie.set_heat_days(Rc::new(VecModel::from(days)).into());
    galerie.set_heat_months(Rc::new(VecModel::from(starts)).into());

    // Releases of the shown month: the app gives one entry per day.
    let show_month = {
        let weak = galerie.as_weak();
        move |year: i32, month: i32| {
            let releases = [
                (12, 4, "Le ferry de nuit", "Saison 2, épisode 1", Tone::Info),
                (12, 11, "Le ferry de nuit", "Saison 2, épisode 2", Tone::Info),
                (12, 18, "Le long chemin", "Film", Tone::Accent),
                (12, 18, "Le ferry de nuit", "Saison 2, épisode 3", Tone::Info),
                (12, 18, "Nuit blanche", "Album", Tone::Success),
                (12, 18, "Serre chaude", "Film", Tone::Accent),
                (12, 25, "Lumières du port", "Album", Tone::Success),
                (1, 8, "Le ferry de nuit", "Saison 2, épisode 4", Tone::Info),
            ];
            let days = (1..=31).map(|day| {
                let events = releases.iter().filter(|r| (r.0, r.1) == (month, day) && year == if month == 12 { 2026 } else { 2027 });
                let events = events.map(|(_, _, title, detail, tone)| CalendarEntry { title: (*title).into(), detail: (*detail).into(), tone: *tone });
                CalendarDay { events: Rc::new(VecModel::from_iter(events)).into() }
            });
            weak.unwrap().set_releases(Rc::new(VecModel::from_iter(days)).into());
        }
    };
    show_month(2026, 12);
    galerie.on_releases_month(show_month);

    // Rule: the choices follow the app, the event and the action.
    fn list<const N: usize>(texts: [&str; N]) -> slint::ModelRc<slint::SharedString> {
        Rc::new(VecModel::from_iter(texts.map(slint::SharedString::from))).into()
    }
    let source = {
        let weak = galerie.as_weak();
        move |i: i32| {
            let app = weak.unwrap();
            app.set_rule_events(if i == 0 { list(["Un film est ajouté", "Une analyse se termine"]) } else { list(["Un album est ajouté"]) });
            app.set_rule_fields(if i == 0 { list(["Titre", "Année", "Genre"]) } else { list(["Titre", "Artiste"]) });
        }
    };
    source(0);
    galerie.on_rule_source(source);
    let weak = galerie.as_weak();
    galerie.on_rule_event(move |i| weak.unwrap().set_rule_fields(if i == 0 { list(["Titre", "Année", "Genre"]) } else { list([]) }));
    let action = {
        let weak = galerie.as_weak();
        move |target: i32, action: i32| {
            let field = |label: &str, help: &str, optional: bool| RuleField { label: label.into(), help: help.into(), optional, ..Default::default() };
            let params = match (target, action) {
                (0, 0) => vec![field("Salon", "Sans le #.", false), field("Texte du message", "", false)],
                (0, _) => vec![field("Salon", "", false), field("Durée en minutes", "", true)],
                _ => vec![],
            };
            weak.unwrap().set_rule_params(Rc::new(VecModel::from(params)).into());
        }
    };
    galerie.on_rule_action(action.clone());
    let weak = galerie.as_weak();
    galerie.on_rule_target({
        move |target| {
            weak.unwrap().set_rule_actions(if target == 0 { list(["Envoyer un message", "Couper un salon"]) } else { list(["Analyser les dossiers"]) });
            action(target, 0);
        }
    });
    galerie.invoke_rule_target(0);
}
