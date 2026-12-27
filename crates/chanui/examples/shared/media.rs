// Library, player and accent of the gallery (included by galerie.rs, verifier.rs and capture.rs). Covers are drawn on the spot.
fn cover_pixels(rgb: [u8; 3], shape: usize) -> slint::SharedPixelBuffer<slint::Rgba8Pixel> {
    const N: usize = 240;
    let soft = rgb.map(|v| v + (255 - v) / 2);
    let mut buffer = slint::SharedPixelBuffer::<slint::Rgba8Pixel>::new(N as u32, N as u32);
    for (i, px) in buffer.make_mut_slice().iter_mut().enumerate() {
        let (x, y) = ((i % N) as f32 / N as f32, (i / N) as f32 / N as f32);
        let inside = match shape % 3 {
            0 => (x - 0.65).powi(2) + (y - 0.6).powi(2) < 0.14,
            1 => y > 0.25 + (x - 0.55).abs() * 1.4,
            _ => (0.2..0.8).contains(&x) && (0.2..0.55).contains(&y),
        };
        let [r, g, b] = if inside { soft } else { rgb };
        *px = slint::Rgba8Pixel { r, g, b, a: 255 };
    }
    buffer
}

fn wire_media(galerie: &Galerie) {
    let names = [("Lumières du port", "Les Lanternes"), ("Avions en papier", "Mira Sol"), ("Jardin lent", "Trio Hart"), ("Ciel de cuivre", "Les Lanternes")];
    let colors = [[40, 125, 190], [190, 40, 95], [45, 150, 70], [190, 110, 40]];
    let covers: Vec<_> = colors.iter().enumerate().map(|(i, c)| cover_pixels(*c, i)).collect();
    let images: Vec<slint::Image> = covers.iter().map(|c| slint::Image::from_rgba8(c.clone())).collect();

    galerie.set_albums(Rc::new(VecModel::from_iter((0..5000).map(|i| MediaItem {
        title: format!("{} {}", names[i % 4].0, i + 1).into(),
        subtitle: names[i % 4].1.into(),
        cover: images[i % 4].clone(),
        ..Default::default()
    }))).into());
    galerie.set_songs(Rc::new(VecModel::from_iter((0..5000).map(|i| VirtualRow {
        title: format!("Titre {}", i + 1).into(),
        subtitle: names[i % 4].1.into(),
        cover: images[i % 4].clone(),
        detail: format!("3:{:02}", i % 60).into(),
    }))).into());
    galerie.set_queue(Rc::new(VecModel::from_iter((0..4).map(|i| QueueEntry { title: names[i].0.into(), subtitle: names[i].1.into(), cover: images[i].clone() }))).into());
    galerie.set_pictures(Rc::new(VecModel::from_iter((0..3).map(|i| LightboxImage {
        source: images[i].clone(),
        alt: format!("Image d’exemple {}", i + 1).into(),
        caption: ["Port", "Collines", "Fenêtre"][i].into(),
    }))).into());

    let lrc = "[00:04]Les bateaux rentrent quand le soir descend\n[00:09]Les fenêtres s’allument une à une\n[00:14]Compte les lumières le long du quai\n[00:19]Chacune m’attendait\n[00:25]\n[00:28]La mer s’en va, les cordes se détendent\n[00:33]Quelqu’un siffle toujours en retour\n[00:38]Compte les lumières le long du quai";
    let lines = chanui::media::parse_lrc(lrc).unwrap_or_default();
    galerie.set_lyrics(Rc::new(VecModel::from_iter(lines.into_iter().map(|(time, text)| LyricEntry { time: time.as_millis() as i64, text: text.into() }))).into());

    let genres = Rc::new(VecModel::from_iter([("Jazz", "128", true), ("Rock", "342", false), ("Électro", "87", false)].map(|(label, count, selected)| ChipEntry { label: label.into(), count: count.into(), selected })));
    galerie.set_genres(genres.clone().into());
    galerie.on_genre_toggled(move |i| {
        if let Some(mut chip) = genres.row_data(i as usize) {
            chip.selected = !chip.selected;
            genres.set_row_data(i as usize, chip);
        }
    });

    // Combobox: the app filters, and marks the chosen option.
    let artists = [("Les Lanternes", "12 albums"), ("Mira Sol", "4 albums"), ("Trio Hart", "7 albums"), ("Éloïse Marchand", "2 albums"), ("Nadir", "1 album"), ("Ondes", "3 albums"), ("Quai Nord", "5 albums"), ("Sable", "2 albums")];
    let search = {
        let weak = galerie.as_weak();
        move |query: &str| {
            let app = weak.unwrap();
            let (query, chosen) = (chanui::media::search_key(query), app.get_artist());
            app.set_artists(Rc::new(VecModel::from_iter(artists.iter().filter(|(name, _)| chanui::media::search_key(name).contains(&query)).map(|(name, hint)| ComboOption {
                label: (*name).into(),
                hint: (*hint).into(),
                selected: chosen == *name,
            }))).into());
        }
    };
    search("");
    galerie.on_artist_search(move |q| search(&q));
    let weak = galerie.as_weak();
    galerie.on_artist_chosen(move |i| {
        let app = weak.unwrap();
        if let Some(o) = app.get_artists().row_data(i as usize) {
            app.set_artist(o.label);
        }
    });

    let weak = galerie.as_weak();
    galerie.on_accent_wanted(move |on, track, dark| {
        let color = chanui::accent::dominant(covers[track as usize].as_bytes()).filter(|_| on);
        weak.unwrap().global::<ChanTheme>().set_custom_accent(color.map(|c| chanui::accent::readable(c, dark)).unwrap_or_default());
    });
    let weak = galerie.as_weak();
    galerie.on_move_focus(move |forward| chanui::remote::move_focus(&weak.unwrap(), forward));
}
