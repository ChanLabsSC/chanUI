//! Vérifie l'entrée et la sortie des toasts natifs : rend quelques images dans captures/toasts-*.png.
//! `cargo run -p chanui --example capture_toasts`
use std::rc::Rc;
use std::time::Duration;

use slint::platform::software_renderer::{MinimalSoftwareWindow, RepaintBufferType};
use slint::platform::{Platform, WindowAdapter};
use slint::{ComponentHandle, Model, PhysicalSize, Rgb8Pixel, VecModel};

slint::include_modules!();

struct CapturePlatform(Rc<MinimalSoftwareWindow>);

impl Platform for CapturePlatform {
    fn create_window_adapter(&self) -> Result<Rc<dyn WindowAdapter>, slint::PlatformError> {
        Ok(self.0.clone())
    }
}

fn toast(id: i32, title: &str) -> ToastData {
    ToastData { id, title: title.into(), tone: Tone::Success, progress: -1.0, auto_dismiss: false, ..Default::default() }
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let (width, height) = (1100u32, 900u32);
    let window = MinimalSoftwareWindow::new(RepaintBufferType::NewBuffer);
    slint::platform::set_platform(Box::new(CapturePlatform(window.clone())))?;
    let galerie = Galerie::new()?;
    // The gallery demo text is French: show the components in French too.
    slint::select_bundled_translation("fr").expect("French translation is bundled");
    window.set_size(PhysicalSize::new(width, height));
    galerie.show()?;

    let toasts = Rc::new(VecModel::from(vec![
        toast(1, "Premier toast"),
        ToastData { auto_dismiss: true, ..toast(2, "Deuxième toast") },
    ]));
    galerie.set_toasts(toasts.clone().into());
    galerie.on_dismiss_toast({
        let toasts = toasts.clone();
        move |id| {
            if let Some(i) = toasts.iter().position(|t| t.id == id) {
                toasts.remove(i);
            }
        }
    });

    let out = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("captures");
    std::fs::create_dir_all(&out)?;
    let frame = |name: &str| -> Result<(), Box<dyn std::error::Error>> {
        slint::platform::update_timers_and_animations();
        window.request_redraw();
        let mut buffer = vec![Rgb8Pixel::default(); (width * height) as usize];
        window.draw_if_needed(|r| {
            r.render(&mut buffer, width as usize);
        });
        let bytes: Vec<u8> = buffer.iter().flat_map(|p| [p.r, p.g, p.b]).collect();
        let img = image::RgbImage::from_raw(width, height, bytes).ok_or("tampon invalide")?;
        img.save(out.join(name))?;
        Ok(())
    };
    let wait = |ms: u64| {
        let end = std::time::Instant::now() + Duration::from_millis(ms);
        while std::time::Instant::now() < end {
            slint::platform::update_timers_and_animations();
            std::thread::sleep(Duration::from_millis(5));
        }
    };

    frame("toasts-0-debut.png")?;
    wait(500);
    frame("toasts-1-entres.png")?;
    // Le second se ferme seul au bout du délai : on suit sa sortie.
    wait(6650);
    for i in 0..8 {
        frame(&format!("toasts-sortie-{i}.png"))?;
        wait(60);
    }
    wait(400);
    frame("toasts-fin.png")?;
    println!("{}", out.display());
    Ok(())
}
