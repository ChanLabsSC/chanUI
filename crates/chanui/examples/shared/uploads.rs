// Envoi simulé de la galerie (inclus par galerie.rs et verifier.rs) : pas de vrai sélecteur de fichiers,
// deux fichiers d'exemple dont un trop lourd, progression par paliers.
fn wire_uploads(galerie: &Galerie) {
    let uploads = Rc::new(VecModel::<UploadData>::default());
    galerie.set_uploads(uploads.clone().into());
    let next = Rc::new(std::cell::Cell::new(1));
    let timer = Rc::new(slint::Timer::default());
    galerie.on_browse_files({
        let uploads = uploads.clone();
        move || {
            for (name, size) in [("plage.jpg", "2,4 Mo"), ("video-vacances.mov", "48 Mo")] {
                let id = next.get();
                next.set(id + 1);
                uploads.push(UploadData { id, name: name.into(), size: size.into(), progress: 0.0, error: "".into() });
            }
            let uploads = uploads.clone();
            timer.start(slint::TimerMode::Repeated, std::time::Duration::from_millis(300), move || {
                for i in 0..uploads.row_count() {
                    let mut u = uploads.row_data(i).unwrap();
                    if u.progress >= 100.0 || !u.error.is_empty() {
                        continue;
                    }
                    // La vidéo dépasse la limite de 5 Mo : l'envoi échoue en cours de route.
                    if u.name.ends_with(".mov") && u.progress >= 40.0 {
                        u.error = "Fichier trop lourd (5 Mo au plus).".into();
                    } else {
                        u.progress = (u.progress + 20.0).min(100.0);
                    }
                    uploads.set_row_data(i, u);
                }
            });
        }
    });
    galerie.on_remove_upload(move |id| {
        if let Some(i) = uploads.iter().position(|u| u.id == id) {
            uploads.remove(i);
        }
    });
}
