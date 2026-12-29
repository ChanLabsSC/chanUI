//! Rend la galerie native en PNG avec le moteur logiciel de Slint, sans ouvrir de fenêtre.
//! `cargo run -p chanui --example capture` écrit captures/galerie-clair.png et galerie-sombre.png.
use std::rc::Rc;

use slint::platform::software_renderer::{MinimalSoftwareWindow, RepaintBufferType};
use slint::platform::{Platform, WindowAdapter};
use slint::{ComponentHandle, Model, PhysicalSize, Rgb8Pixel, VecModel};

slint::include_modules!();
include!("shared/media.rs");
include!("shared/more.rs");
include!("shared/extras.rs");

struct CapturePlatform(Rc<MinimalSoftwareWindow>);

impl Platform for CapturePlatform {
    fn create_window_adapter(&self) -> Result<Rc<dyn WindowAdapter>, slint::PlatformError> {
        Ok(self.0.clone())
    }
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let width = 1100u32;
    let window = MinimalSoftwareWindow::new(RepaintBufferType::NewBuffer);
    slint::platform::set_platform(Box::new(CapturePlatform(window.clone())))?;

    let galerie = Galerie::new()?;
    // The gallery demo text is French: show the components in French too.
    slint::select_bundled_translation("fr").expect("French translation is bundled");
    wire_media(&galerie);
    wire_more(&galerie);
    wire_extras(&galerie);
    window.set_size(PhysicalSize::new(width, 1000));
    galerie.show()?;
    // As tall as the page, to see all of it.
    let height = galerie.get_page_height().ceil() as u32;
    window.set_size(PhysicalSize::new(width, height));
    let out = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("captures");
    std::fs::create_dir_all(&out)?;

    for (dark, name) in [(false, "galerie-clair.png"), (true, "galerie-sombre.png")] {
        let theme = galerie.global::<ChanTheme>();
        theme.set_dark(dark);
        theme.set_reduced_motion(true);
        slint::platform::update_timers_and_animations();
        window.request_redraw();
        let mut buffer = vec![Rgb8Pixel::default(); (width * height) as usize];
        window.draw_if_needed(|renderer| {
            renderer.render(&mut buffer, width as usize);
        });
        let bytes: Vec<u8> = buffer.iter().flat_map(|p| [p.r, p.g, p.b]).collect();
        image::RgbImage::from_raw(width, height, bytes).ok_or("tampon invalide")?.save(out.join(name))?;
        println!("{}", out.join(name).display());
    }

    // En mouvement réduit, plus rien ne doit redessiner en continu (barres de progression, squelettes).
    let end = std::time::Instant::now() + std::time::Duration::from_millis(800);
    while std::time::Instant::now() < end {
        slint::platform::update_timers_and_animations();
        window.draw_if_needed(|_| {});
        std::thread::sleep(std::time::Duration::from_millis(10));
    }
    assert!(!window.has_active_animations(), "une animation tourne encore en mouvement réduit");
    println!("Aucune animation active en mouvement réduit.");
    Ok(())
}
