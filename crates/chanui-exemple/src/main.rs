//! `cargo run -p chanui-exemple` : une petite fenêtre construite avec ChanUI depuis une autre crate.
slint::include_modules!();

fn main() -> Result<(), slint::PlatformError> {
    let app = App::new()?;
    app.on_saved(|| println!("Enregistré."));
    app.run()
}
