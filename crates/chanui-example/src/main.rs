//! `cargo run -p chanui-example`: a small window built with ChanUI from another crate.
slint::include_modules!();

fn main() -> Result<(), slint::PlatformError> {
    let app = App::new()?;
    app.on_saved(|| println!("Saved."));
    app.run()
}
