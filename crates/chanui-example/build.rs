fn main() {
    // ChanUI publishes the path of its components; this makes "@chanui" importable from our .slint files.
    let chanui = std::path::PathBuf::from(std::env::var("DEP_CHANUI_UI").expect("add chanui to [dependencies]"));
    let config = slint_build::CompilerConfiguration::new()
        .with_library_paths(std::collections::HashMap::from([("chanui".to_string(), chanui.join("index.slint"))]));
    slint_build::compile_with_config("ui/app.slint", config).expect("ui/app.slint does not compile");
}
