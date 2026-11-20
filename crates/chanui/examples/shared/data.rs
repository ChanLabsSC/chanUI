// Données d'exemple du lot « Données » (inclus par galerie.rs et verifier.rs).
// La logique vient de `chanui::data`, partagée avec les apps.
fn wire_data(galerie: &Galerie) {
    use chanui::data::{diff_lines, flatten, spark_path, Diff, Node};

    let paths: Vec<SharedString> = [
        &[8.0, 11.0, 9.0, 14.0, 13.0, 17.0, 21.0][..],
        &[120.0, 130.0, 125.0, 140.0, 150.0, 170.0, 182.0],
        &[60.0, 58.0, 57.0, 55.0, 54.0, 52.0, 50.0],
    ]
    .iter()
    .map(|v| spark_path(v).into())
    .collect();
    galerie.set_trend_paths(Rc::new(VecModel::from(paths)).into());

    let logs = [
        ("09:12:04", LogLevel::Info, "deploy", "Construction de l’image panel:1.4.2"),
        ("09:12:31", LogLevel::Debug, "deploy", "Couche 3/7 reprise du cache"),
        ("09:13:02", LogLevel::Info, "deploy", "Image envoyée au registre"),
        ("09:13:40", LogLevel::Warn, "proxy", "Certificat valable encore 6 jours"),
        ("09:14:05", LogLevel::Error, "journal", "Connexion refusée par la base (délai dépassé après 30 s)"),
        ("09:14:06", LogLevel::Info, "journal", "Nouvelle tentative dans 10 s"),
    ];
    let counts: Vec<i32> = [LogLevel::Debug, LogLevel::Info, LogLevel::Warn, LogLevel::Error]
        .iter()
        .map(|l| logs.iter().filter(|e| e.1 == *l).count() as i32)
        .collect();
    let entries: Vec<LogEntry> = logs
        .iter()
        .map(|&(time, level, source, message)| LogEntry { time: time.into(), level, source: source.into(), message: message.into() })
        .collect();
    galerie.set_logs(Rc::new(VecModel::from(entries)).into());
    galerie.set_log_counts(Rc::new(VecModel::from(counts)).into());

    let before = "services:\n  panel:\n    image: panel:1.4.1\n    port: 8080\n    replicas: 1";
    let after = "services:\n  panel:\n    image: panel:1.4.2\n    port: 8080\n    replicas: 2\n    healthcheck: /sante";
    let diff = diff_lines(before, after);
    let num = |n: usize| SharedString::from(n.to_string());
    let rows: Vec<DiffRow> = diff
        .iter()
        .map(|d| match d {
            Diff::Same { text, old, new } => DiffRow { kind: DiffKind::Same, text: text.into(), old: num(*old), new: num(*new) },
            Diff::Add { text, new } => DiffRow { kind: DiffKind::Add, text: text.into(), old: "".into(), new: num(*new) },
            Diff::Del { text, old } => DiffRow { kind: DiffKind::Del, text: text.into(), old: num(*old), new: "".into() },
        })
        .collect();
    galerie.set_diff_added(diff.iter().filter(|d| matches!(d, Diff::Add { .. })).count() as i32);
    galerie.set_diff_removed(diff.iter().filter(|d| matches!(d, Diff::Del { .. })).count() as i32);
    galerie.set_diff(Rc::new(VecModel::from(rows)).into());

    // Arborescence : l'état (dossiers ouverts, choix) reste côté Rust ; Slint reçoit les lignes visibles.
    let leaf = |id: &str, name: &str| Node { id: id.into(), name: name.into(), children: None };
    let tree = Rc::new(vec![
        Node {
            id: "src".into(),
            name: "src".into(),
            children: Some(vec![
                Node { id: "src/lib".into(), name: "lib".into(), children: Some(vec![leaf("src/lib/index.ts", "index.ts"), leaf("src/lib/motion.ts", "motion.ts")]) },
                leaf("src/main.ts", "main.ts"),
            ]),
        },
        Node { id: "docs".into(), name: "docs".into(), children: Some(vec![leaf("docs/tokens.md", "tokens.md")]) },
        leaf("package.json", "package.json"),
    ]);
    let open = Rc::new(std::cell::RefCell::new(vec!["src".to_string()]));
    let chosen = Rc::new(std::cell::RefCell::new("src/main.ts".to_string()));
    let refresh = {
        let (tree, open, chosen, weak) = (tree.clone(), open.clone(), chosen.clone(), galerie.as_weak());
        move || {
            let rows: Vec<TreeRow> = flatten(&tree, &open.borrow())
                .into_iter()
                .map(|r| TreeRow {
                    selected: r.id == *chosen.borrow(),
                    name: r.name.into(),
                    level: r.level as i32,
                    folder: r.folder,
                    expanded: r.expanded,
                    parent: r.parent.map_or(-1, |p| p as i32),
                })
                .collect();
            let g = weak.unwrap();
            g.set_tree_rows(Rc::new(VecModel::from(rows)).into());
            g.set_tree_choice(chosen.borrow().as_str().into());
        }
    };
    refresh();
    let refresh = Rc::new(refresh);
    galerie.on_tree_toggle({
        let (tree, open, refresh) = (tree.clone(), open.clone(), refresh.clone());
        move |i| {
            let id = flatten(&tree, &open.borrow())[i as usize].id.clone();
            let mut o = open.borrow_mut();
            if let Some(k) = o.iter().position(|x| *x == id) {
                o.remove(k);
            } else {
                o.push(id);
            }
            drop(o);
            refresh();
        }
    });
    galerie.on_tree_choose(move |i| {
        *chosen.borrow_mut() = flatten(&tree, &open.borrow())[i as usize].id.clone();
        refresh();
    });
}
