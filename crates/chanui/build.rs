fn main() {
    // Chemin des composants pour les apps : `DEP_CHANUI_UI` dans leur build.rs.
    let ui = std::path::Path::new(&std::env::var("CARGO_MANIFEST_DIR").unwrap()).join("ui");
    println!("cargo::metadata=ui={}", ui.display());

    // En debug, les infos de débogage Slint permettent au banc d'essai (examples/verifier.rs)
    // de retrouver les éléments par leur nom accessible. Rien de tel en release.
    let debug = std::env::var("PROFILE").as_deref() == Ok("debug");
    let config = slint_build::CompilerConfiguration::new().with_debug_info(debug);
    slint_build::compile_with_config("ui/galerie.slint", config).expect("ui/galerie.slint ne compile pas");
}
