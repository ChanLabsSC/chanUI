fn main() {
    // ChanUI publie le chemin de ses composants ; « @chanui » devient importable dans nos .slint.
    let chanui = std::path::PathBuf::from(std::env::var("DEP_CHANUI_UI").expect("ajoute chanui aux [dependencies]"));
    let config = slint_build::CompilerConfiguration::new()
        .with_library_paths(std::collections::HashMap::from([("chanui".to_string(), chanui.join("index.slint"))]));
    slint_build::compile_with_config("ui/app.slint", config).expect("ui/app.slint ne compile pas");
}
