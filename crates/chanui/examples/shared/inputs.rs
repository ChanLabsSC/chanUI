// Saisies de la galerie (incluses par galerie.rs et verifier.rs) : l'app tient les étiquettes et l'ordre.
fn wire_inputs(galerie: &Galerie) {
    let tags = Rc::new(VecModel::<SharedString>::from(vec!["production".into(), "panel".into()]));
    galerie.set_tags(tags.clone().into());
    galerie.on_tag_added({
        let tags = tags.clone();
        move |name| {
            let name = name.trim().trim_end_matches(',').trim().to_string();
            // Pas de doublon, sans tenir compte des majuscules.
            if !name.is_empty() && !tags.iter().any(|t| t.to_lowercase() == name.to_lowercase()) {
                tags.push(name.into());
            }
        }
    });
    galerie.on_tag_removed(move |i| {
        if (i as usize) < tags.row_count() {
            tags.remove(i as usize);
        }
    });
    let order = Rc::new(VecModel::<SharedString>::from(
        ["Panel de comptes", "Serveur MCP", "Journal de vie", "Photos"].map(SharedString::from).to_vec(),
    ));
    galerie.set_order(order.clone().into());
    galerie.on_order_moved(move |from, to| {
        let (from, to) = (from as usize, to as usize);
        if from < order.row_count() && to < order.row_count() {
            let item = order.remove(from);
            order.insert(to, item);
        }
    });
}
