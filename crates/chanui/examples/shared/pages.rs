// Appairage de la galerie (inclus par galerie.rs et verifier.rs) : code d'exemple et son QR.
// L'app réelle reçoit le code de son serveur.
fn wire_pages(galerie: &Galerie) {
    let make = {
        let weak = galerie.as_weak();
        move |seed: u32| {
            let digits = format!("{:06}", 100_000 + (seed.wrapping_mul(7919) % 900_000));
            let qr = qrcode::QrCode::with_error_correction_level(format!("chan://appairage/{digits}"), qrcode::EcLevel::M).unwrap();
            let n = qr.width();
            // Un carré de 1 × 1 par module foncé, décalé de la marge blanche de 4 modules.
            let path: String = qr
                .to_colors()
                .iter()
                .enumerate()
                .filter(|(_, c)| **c == qrcode::Color::Dark)
                .map(|(i, _)| format!("M{} {}h1v1h-1z", i % n + 4, i / n + 4))
                .collect();
            let g = weak.unwrap();
            g.set_qr_size(n as i32);
            g.set_qr_path(path.into());
            g.set_qr_code(format!("{} {}", &digits[..3], &digits[3..]).into());
        }
    };
    make(1);
    let count = std::cell::Cell::new(1);
    galerie.on_qr_renew(move || {
        count.set(count.get() + 1);
        make(count.get());
    });
}
