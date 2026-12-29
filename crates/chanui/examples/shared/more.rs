// Table, code, chart, tasks and full screens of the gallery (included by galerie.rs, verifier.rs and capture.rs).
fn wire_more(galerie: &Galerie) {
    use std::cell::RefCell;

    // Table: the app keeps the rows, their order and the checked ones.
    #[derive(Clone)]
    struct Server {
        name: &'static str,
        status: &'static str,
        tone: Tone,
        memory: u32,
        seen: &'static str,
        checked: bool,
    }
    let servers = Rc::new(RefCell::new(
        [("Panel de comptes", "En ligne", Tone::Success, 212, "il y a 2 h"), ("Serveur MCP", "En cours", Tone::Warning, 96, "à l’instant"), ("Journal de vie", "Échec", Tone::Error, 1040, "il y a 3 j"), ("Photos", "En ligne", Tone::Success, 640, "il y a 25 min")]
            .map(|(name, status, tone, memory, seen)| Server { name, status, tone, memory, seen, checked: false })
            .to_vec(),
    ));
    let show = {
        let (weak, servers) = (galerie.as_weak(), servers.clone());
        Rc::new(move || {
            let (app, servers) = (weak.unwrap(), servers.borrow());
            let rows = servers.iter().map(|s| {
                let text = |t: &str| TableCell { text: t.into(), ..Default::default() };
                slint::ModelRc::new(VecModel::from(vec![text(s.name), TableCell { text: s.status.into(), badge: true, tone: s.tone }, text(&s.memory.to_string()), text(s.seen)]))
            });
            app.set_server_rows(Rc::new(VecModel::from_iter(rows)).into());
            app.set_server_checked(Rc::new(VecModel::from_iter(servers.iter().map(|s| s.checked))).into());
            app.set_server_checked_count(servers.iter().filter(|s| s.checked).count() as i32);
        })
    };
    show();
    galerie.on_servers_sorted({
        let (servers, show) = (servers.clone(), show.clone());
        move |column, descending| {
            servers.borrow_mut().sort_by(|a, b| {
                let order = match column {
                    0 => chanui::media::search_key(a.name).cmp(&chanui::media::search_key(b.name)),
                    1 => a.status.cmp(b.status),
                    _ => a.memory.cmp(&b.memory),
                };
                if descending { order.reverse() } else { order }
            });
            show();
        }
    });
    galerie.on_server_check({
        let (servers, show) = (servers.clone(), show.clone());
        move |row, on| {
            servers.borrow_mut()[row as usize].checked = on;
            show();
        }
    });
    galerie.on_servers_check_all({
        let (servers, show) = (servers.clone(), show.clone());
        move |on| {
            servers.borrow_mut().iter_mut().for_each(|s| s.checked = on);
            show();
        }
    });
    galerie.on_servers_delete({
        let (servers, show) = (servers.clone(), show.clone());
        move || {
            servers.borrow_mut().retain(|s| !s.checked);
            show();
        }
    });

    let code = "use slint::ComponentHandle;\n\n// Une seule fenêtre, en français.\nfn main() -> Result<(), slint::PlatformError> {\n    let app = App::new()?;\n    app.set_title(\"Bibliothèque\".into());\n    app.set_columns(6);\n    app.run()\n}";
    galerie.set_sample_code(code.into());
    let lines = chanui::code::highlight(code, false).into_iter().map(|line| {
        let spans = line.into_iter().map(|s| CodeSpan {
            column: s.column as i32,
            text: s.text.into(),
            kind: match s.kind {
                chanui::code::Kind::Plain => CodeKind::Plain,
                chanui::code::Kind::Comment => CodeKind::Comment,
                chanui::code::Kind::String => CodeKind::String,
                chanui::code::Kind::Number => CodeKind::Number,
                chanui::code::Kind::Keyword => CodeKind::Keyword,
            },
        });
        slint::ModelRc::new(VecModel::from_iter(spans))
    });
    galerie.set_code_lines(Rc::new(VecModel::from_iter(lines)).into());

    let hours = [42.0, 38.0, 51.0, 47.0, 63.0, 58.0, 72.0, 69.0, 54.0, 61.0, 80.0, 94.0];
    let months = ["Janv.", "Févr.", "Mars", "Avril", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];
    let chart = chanui::data::chart(&hours);
    galerie.set_chart_points(Rc::new(VecModel::from_iter((0..12).map(|i| ChartPoint { label: months[i].into(), value: format!("{} h", hours[i]).into(), level: chart.levels[i] }))).into());
    galerie.set_chart_marks(Rc::new(VecModel::from_iter(chart.marks.iter().map(|(value, level)| ChartPoint { label: value.to_string().into(), level: *level, ..Default::default() }))).into());
    galerie.set_chart_path(chart.path.into());

    let jobs = Rc::new(VecModel::from_iter(
        [
            ("Lumières du port (FLAC)", "12 titres sur 18, encore 2 min", JobState::Running, 64.0),
            ("Jardin lent", "4 titres sur 13", JobState::Paused, 30.0),
            ("Ciel de cuivre", "Le serveur a fermé la connexion.", JobState::Failed, 0.0),
            ("Avions en papier", "", JobState::Waiting, 0.0),
            ("Le ferry", "640 Mo", JobState::Done, 100.0),
        ]
        .map(|(title, detail, state, progress)| JobEntry { title: title.into(), detail: detail.into(), state, progress }),
    ));
    galerie.set_jobs(jobs.clone().into());
    galerie.on_job_changed({
        let jobs = jobs.clone();
        move |i, state| {
            if let Some(mut job) = jobs.row_data(i as usize) {
                job.state = state;
                if state == JobState::Waiting {
                    job.detail = Default::default();
                }
                jobs.set_row_data(i as usize, job);
            }
        }
    });
    galerie.on_job_removed(move |i| {
        jobs.remove(i as usize);
    });

    // Library: the app filters and sorts, the view only shows.
    galerie.global::<ChanKeyboard>().on_without_last(|text| chanui::text::without_last(&text).into());
    galerie.global::<ChanSearch>().on_matches(|text, query| chanui::media::search_key(&text).contains(chanui::media::search_key(&query).trim()));
    let artists = ["Les Lanternes", "Mira Sol", "Trio Hart"];
    let filters = Rc::new(VecModel::from_iter(artists.map(|label| ChipEntry { label: label.into(), ..Default::default() })));
    galerie.set_found_filters(filters.clone().into());
    let all: Vec<MediaItem> = galerie.get_albums().iter().take(200).collect();
    let search = {
        let (weak, filters) = (galerie.as_weak(), filters.clone());
        move |query: &str, sort: i32| {
            let query = chanui::media::search_key(query);
            let chosen: Vec<slint::SharedString> = filters.iter().filter(|f| f.selected).map(|f| f.label).collect();
            let mut found: Vec<MediaItem> = all
                .iter()
                .filter(|a| chosen.is_empty() || chosen.contains(&a.subtitle))
                .filter(|a| chanui::media::search_key(&format!("{} {}", a.title, a.subtitle)).contains(query.trim()))
                .cloned()
                .collect();
            if sort == 1 {
                found.sort_by_key(|a| chanui::media::search_key(&a.subtitle));
            }
            let app = weak.unwrap();
            app.set_found_rows(Rc::new(VecModel::from_iter(found.iter().map(|a| VirtualRow { title: a.title.clone(), subtitle: a.subtitle.clone(), cover: a.cover.clone(), ..Default::default() }))).into());
            app.set_found(Rc::new(VecModel::from(found)).into());
        }
    };
    search("", 0);
    galerie.on_library_changed(move |query, sort| search(&query, sort));
    galerie.on_library_filter(move |i| {
        if let Some(mut chip) = filters.row_data(i as usize) {
            chip.selected = !chip.selected;
            filters.set_row_data(i as usize, chip);
        }
    });
}

/// Past toasts: the app adds one entry per toast, and marks them as read when the list closes.
#[allow(dead_code)] // the capture has no toast
fn wire_notifications(galerie: &Galerie) -> Rc<VecModel<NotificationEntry>> {
    let past = Rc::new(VecModel::<NotificationEntry>::default());
    galerie.set_notifications(past.clone().into());
    let (weak, list) = (galerie.as_weak(), past.clone());
    galerie.on_notifications_seen(move || {
        for i in 0..list.row_count() {
            let mut entry = list.row_data(i).expect("row in range");
            entry.unread = false;
            list.set_row_data(i, entry);
        }
        weak.unwrap().set_unread(0);
    });
    let (weak, list) = (galerie.as_weak(), past.clone());
    galerie.on_notifications_cleared(move || {
        list.set_vec(Vec::new());
        weak.unwrap().set_unread(0);
    });
    past
}
