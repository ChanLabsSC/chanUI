fn main() {
    // Path of the components for apps: `DEP_CHANUI_UI` in their build.rs.
    let ui = std::path::Path::new(&std::env::var("CARGO_MANIFEST_DIR").unwrap()).join("ui");
    println!("cargo::metadata=ui={}", ui.display());

    // In debug builds, Slint debug info lets the test bench (examples/verifier.rs) find elements
    // by their accessible name. Nothing like that in release.
    let debug = std::env::var("PROFILE").as_deref() == Ok("debug");
    // The gallery is in French: it bundles translations/fr, which also checks that the .po file parses.
    let config = slint_build::CompilerConfiguration::new().with_debug_info(debug).with_bundled_translations("translations");
    slint_build::compile_with_config("ui/galerie.slint", config).expect("ui/galerie.slint does not compile");
}
