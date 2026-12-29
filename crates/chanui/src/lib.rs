// La galerie (ui/galerie.slint) est compilée pour les exemples seulement : les apps importent les composants
// depuis leur propre .slint, avec `import { Button } from "@chanui";` (voir le README).

/// Logique des composants de données, identique à `data.ts` côté web.
pub mod data {
    /// Ligne d'une différence. Numéros de ligne à partir de 1.
    #[derive(Debug, Clone, PartialEq)]
    pub enum Diff {
        Same { text: String, old: usize, new: usize },
        Add { text: String, new: usize },
        Del { text: String, old: usize },
    }

    /// Différence ligne à ligne (plus longue sous-suite commune) ; à égalité, la ligne retirée passe avant.
    pub fn diff_lines(before: &str, after: &str) -> Vec<Diff> {
        let a: Vec<&str> = before.split('\n').collect();
        let b: Vec<&str> = after.split('\n').collect();
        let mut lcs = vec![vec![0usize; b.len() + 1]; a.len() + 1];
        for i in (0..a.len()).rev() {
            for j in (0..b.len()).rev() {
                lcs[i][j] = if a[i] == b[j] { lcs[i + 1][j + 1] + 1 } else { lcs[i + 1][j].max(lcs[i][j + 1]) };
            }
        }
        let (mut i, mut j, mut out) = (0, 0, Vec::new());
        while i < a.len() || j < b.len() {
            if i < a.len() && j < b.len() && a[i] == b[j] {
                i += 1;
                j += 1;
                out.push(Diff::Same { text: a[i - 1].into(), old: i, new: j });
            } else if i < a.len() && (j >= b.len() || lcs[i + 1][j] >= lcs[i][j + 1]) {
                i += 1;
                out.push(Diff::Del { text: a[i - 1].into(), old: i });
            } else {
                j += 1;
                out.push(Diff::Add { text: b[j - 1].into(), new: j });
            }
        }
        out
    }

    /// Tracé de courbe de tendance (commandes de chemin SVG) dans une boîte 100 × 32.
    pub fn spark_path(values: &[f32]) -> String {
        if values.len() < 2 {
            return String::new();
        }
        let min = values.iter().cloned().fold(f32::INFINITY, f32::min);
        let max = values.iter().cloned().fold(f32::NEG_INFINITY, f32::max);
        let span = if max > min { max - min } else { 1.0 };
        values
            .iter()
            .enumerate()
            .map(|(i, v)| {
                let x = i as f32 / (values.len() - 1) as f32 * 100.0;
                let y = 2.0 + (1.0 - (v - min) / span) * 28.0;
                format!("{}{x:.1} {y:.1}", if i == 0 { "M" } else { "L" })
            })
            .collect::<Vec<_>>()
            .join(" ")
    }

    /// Figures of a `Chart`: heights from 0 to 1, marks of the axis with their height, and the path of the line version.
    #[derive(Debug, Clone, PartialEq)]
    pub struct Chart {
        pub levels: Vec<f32>,
        pub marks: Vec<(f32, f32)>,
        pub path: String,
    }

    /// Round axis marks from 0 to at least `max`.
    pub fn axis_ticks(max: f32) -> Vec<f32> {
        if !(max > 0.0 && max.is_finite()) {
            return vec![0.0, 1.0];
        }
        let max = f64::from(max);
        let power = 10f64.powf((max / 4.0).log10().floor());
        let step = [1.0, 2.0, 5.0, 10.0].map(|k| k * power).into_iter().find(|s| max / s <= 5.0).unwrap_or(10.0 * power);
        (0..=(max / step - 1e-6).ceil() as usize).map(|i| (i as f64 * step) as f32).collect()
    }

    /// Prepares one series of values from 0 up; negative values count as 0.
    pub fn chart(values: &[f32]) -> Chart {
        let ticks = axis_ticks(values.iter().cloned().fold(0.0, f32::max));
        let top = ticks[ticks.len() - 1];
        let levels: Vec<f32> = values.iter().map(|v| v.max(0.0) / top).collect();
        let points: Vec<String> = levels
            .iter()
            .enumerate()
            .map(|(i, level)| format!("{}{:.2} {:.2}", if i == 0 { "M" } else { "L" }, (i as f32 + 0.5) / levels.len() as f32 * 100.0, 100.0 - level * 100.0))
            .collect();
        Chart { marks: ticks.iter().map(|t| (*t, t / top)).collect(), path: points.join(" "), levels }
    }

    /// Level of each day of a `Heatmap`: 0 (nothing) to 4 (the highest).
    pub fn heat_levels(values: &[f32]) -> Vec<u8> {
        let top = values.iter().cloned().fold(0.0, f32::max);
        values.iter().map(|v| if *v > 0.0 { (v / top * 4.0).ceil() as u8 } else { 0 }).collect()
    }

    /// Nœud d'arborescence ; sans enfants (`None`), c'est un fichier.
    pub struct Node {
        pub id: String,
        pub name: String,
        pub children: Option<Vec<Node>>,
    }

    /// Ligne visible d'une arborescence aplatie. `parent` : index de la ligne parente.
    #[derive(Debug, Clone, PartialEq)]
    pub struct Row {
        pub id: String,
        pub name: String,
        pub level: usize,
        pub folder: bool,
        pub expanded: bool,
        pub parent: Option<usize>,
    }

    /// Aplatit l'arbre en lignes visibles : les enfants d'un dossier fermé n'apparaissent pas.
    pub fn flatten(nodes: &[Node], expanded: &[String]) -> Vec<Row> {
        fn walk(nodes: &[Node], expanded: &[String], level: usize, parent: Option<usize>, out: &mut Vec<Row>) {
            for n in nodes {
                let open = n.children.is_some() && expanded.contains(&n.id);
                out.push(Row { id: n.id.clone(), name: n.name.clone(), level, folder: n.children.is_some(), expanded: open, parent });
                if open {
                    let me = out.len() - 1;
                    walk(n.children.as_deref().unwrap_or_default(), expanded, level + 1, Some(me), out);
                }
            }
        }
        let mut out = Vec::new();
        walk(nodes, expanded, 1, None, &mut out);
        out
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn differences() {
            let d = diff_lines("a\nb\nc", "a\nB\nc\nd");
            assert_eq!(
                d,
                vec![
                    Diff::Same { text: "a".into(), old: 1, new: 1 },
                    Diff::Del { text: "b".into(), old: 2 },
                    Diff::Add { text: "B".into(), new: 2 },
                    Diff::Same { text: "c".into(), old: 3, new: 3 },
                    Diff::Add { text: "d".into(), new: 4 },
                ]
            );
        }

        #[test]
        fn courbe() {
            assert_eq!(spark_path(&[0.0, 10.0]), "M0.0 30.0 L100.0 2.0");
            assert_eq!(spark_path(&[5.0]), "");
        }

        #[test]
        fn chart_figures() {
            assert_eq!(axis_ticks(94.0), [0.0, 20.0, 40.0, 60.0, 80.0, 100.0]);
            assert_eq!(axis_ticks(0.0), [0.0, 1.0]);
            let mut max = 0.01f32;
            while max < 1e6 {
                let ticks = axis_ticks(max);
                assert!(ticks[ticks.len() - 1] >= max * 0.9999 && ticks.len() <= 7, "{max}: {ticks:?}");
                max *= 1.7;
            }
            let c = chart(&[50.0, 100.0, -3.0]);
            assert_eq!(c.levels, [0.5, 1.0, 0.0]);
            assert_eq!(c.path, "M16.67 50.00 L50.00 0.00 L83.33 100.00");
            assert_eq!(chart(&[]).path, "");
        }

        #[test]
        fn heat() {
            assert_eq!(heat_levels(&[0.0, 1.0, 4.0, 8.0, -2.0]), [0, 1, 2, 4, 0]);
            assert_eq!(heat_levels(&[0.0]), [0]);
        }

        #[test]
        fn arborescence() {
            let leaf = |id: &str| Node { id: id.into(), name: id.into(), children: None };
            let tree = vec![Node { id: "src".into(), name: "src".into(), children: Some(vec![leaf("a"), leaf("b")]) }, leaf("c")];
            assert_eq!(flatten(&tree, &[]).len(), 2);
            let open = flatten(&tree, &["src".into()]);
            assert_eq!(open.iter().map(|r| r.id.as_str()).collect::<Vec<_>>(), ["src", "a", "b", "c"]);
            assert_eq!(open[2].parent, Some(0));
            assert_eq!(open[2].level, 2);
        }
    }
}

/// Accent colour taken from a cover, with its contrast guaranteed. Same logic as `accent.ts` on the web.
pub mod accent {
    use slint::Color;

    const LIGHT: [f32; 3] = [250.0, 247.0, 242.0];
    const DARK: [f32; 3] = [26.0, 22.0, 19.0];

    fn mix(a: [f32; 3], b: [f32; 3], k: f32) -> [f32; 3] {
        std::array::from_fn(|i| (a[i] * k + b[i] * (1.0 - k)).round())
    }

    fn luminance(c: [f32; 3]) -> f32 {
        let [r, g, b] = c.map(|v| {
            let v = v / 255.0;
            if v <= 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) }
        });
        0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    fn contrast(a: [f32; 3], b: [f32; 3]) -> f32 {
        let (a, b) = (luminance(a), luminance(b));
        (a.max(b) + 0.05) / (a.min(b) + 0.05)
    }

    /// Dominant vivid colour of RGBA pixels (a small thumbnail is enough); `None` for a grey, black or white picture.
    pub fn dominant(rgba: &[u8]) -> Option<Color> {
        // 24 hue families, each weighted by how vivid its pixels are.
        let mut bins = [[0f32; 4]; 24];
        let mut total = 0f32;
        for px in rgba.chunks_exact(4).filter(|px| px[3] >= 128) {
            total += 1.0;
            let [r, g, b] = [px[0], px[1], px[2]].map(f32::from);
            let max = r.max(g).max(b);
            let chroma = max - r.min(g).min(b);
            if chroma < 32.0 {
                continue;
            }
            let hue = if max == r {
                ((g - b) / chroma + 6.0) % 6.0
            } else if max == g {
                (b - r) / chroma + 2.0
            } else {
                (r - g) / chroma + 4.0
            };
            let weight = chroma / 255.0;
            let bin = &mut bins[(hue * 4.0) as usize % 24];
            for (slot, v) in bin.iter_mut().zip([1.0, r, g, b]) {
                *slot += v * weight;
            }
        }
        let best = bins.iter().max_by(|a, b| a[0].total_cmp(&b[0]))?;
        if total == 0.0 || best[0] / total < 0.01 {
            return None;
        }
        let c = |i: usize| (best[i] / best[0]).round() as u8;
        Some(Color::from_rgb_u8(c(1), c(2), c(3)))
    }

    /// Darkens (light theme) or lightens (dark theme) a colour until it reads at 4.5:1, even on its own soft background.
    /// Give the result to `ChanTheme.custom-accent`, and call it again when the theme changes.
    pub fn readable(color: Color, dark: bool) -> Color {
        let source = [color.red(), color.green(), color.blue()].map(f32::from);
        let (background, target) = if dark { (DARK, [255.0; 3]) } else { (LIGHT, [0.0; 3]) };
        let found = (0..=50)
            .map(|k| mix(target, source, k as f32 / 50.0))
            .find(|c| contrast(*c, mix(*c, background, 0.2)) >= 4.5)
            .unwrap_or(target);
        Color::from_rgb_u8(found[0] as u8, found[1] as u8, found[2] as u8)
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn dominant_ignores_greys() {
            let mut px = [128u8, 128, 128, 255].repeat(90);
            px.extend([200u8, 30, 40, 255].repeat(10));
            assert_eq!(dominant(&px), Some(Color::from_rgb_u8(200, 30, 40)));
            assert_eq!(dominant(&[90u8, 90, 90, 255].repeat(50)), None);
            assert_eq!(dominant(&[]), None);
        }

        #[test]
        fn readable_in_both_themes() {
            for (r, g, b) in [(255, 255, 0), (0, 0, 80), (255, 0, 0), (0, 255, 180), (250, 250, 250), (5, 5, 5)] {
                for (dark, page) in [(false, LIGHT), (true, DARK)] {
                    let c = readable(Color::from_rgb_u8(r, g, b), dark);
                    assert!(contrast([c.red(), c.green(), c.blue()].map(f32::from), page) >= 4.5, "{r} {g} {b} dark={dark}");
                }
            }
        }

        #[test]
        fn backgrounds_match_the_tokens() {
            let tokens = include_str!("../ui/tokens.slint");
            assert!(tokens.contains("dark ? #1A1613 : #FAF7F2"));
            assert_eq!((DARK, LIGHT), ([0x1A as f32, 0x16 as f32, 0x13 as f32], [0xFA as f32, 0xF7 as f32, 0xF2 as f32]));
        }
    }
}

/// Media and search helpers.
pub mod media {
    use std::time::Duration;

    /// Reads LRC lyrics into lines sorted by time. `None` when the text has no time tag: show it as plain text.
    pub fn parse_lrc(source: &str) -> Option<Vec<(Duration, String)>> {
        let mut offset = 0f64;
        let mut lines = Vec::new();
        for raw in source.lines() {
            let mut rest = raw.trim();
            let mut times = Vec::new();
            while let Some((tag, after)) = rest.strip_prefix('[').and_then(|r| r.split_once(']')) {
                let Some((name, value)) = tag.split_once(':') else { break };
                if let (Ok(m), Ok(s)) = (name.parse::<u32>(), value.replace(':', ".").parse::<f64>()) {
                    times.push(f64::from(m) * 60.0 + s);
                } else if name.eq_ignore_ascii_case("offset") {
                    offset = value.trim().parse::<f64>().unwrap_or(0.0) / 1000.0;
                } else {
                    break;
                }
                rest = after.trim_start();
            }
            lines.extend(times.into_iter().map(|t| (t, rest.to_string())));
        }
        if lines.is_empty() {
            return None;
        }
        lines.sort_by(|a, b| a.0.total_cmp(&b.0));
        // A positive LRC offset makes the lyrics appear sooner. Bad values (NaN, huge) fall back to the start.
        Some(lines.into_iter().map(|(t, text)| (Duration::try_from_secs_f64((t - offset).max(0.0)).unwrap_or_default(), text)).collect())
    }

    /// Loudest point of each of the `count` slices of a sound, from 0 to 1: the bars of a `Waveform`.
    pub fn peaks(samples: &[f32], count: usize) -> Vec<f32> {
        let slice = |i: usize| &samples[i * samples.len() / count..(i + 1) * samples.len() / count];
        let peaks: Vec<f32> = (0..count).map(|i| slice(i).iter().fold(0.0, |top, v| v.abs().max(top))).collect();
        let loudest = peaks.iter().cloned().fold(0.0, f32::max);
        if loudest > 0.0 { peaks.iter().map(|p| p / loudest).collect() } else { peaks }
    }

    /// Lower case without the accents of European languages, for searches typed by hand.
    pub fn search_key(text: &str) -> String {
        text.to_lowercase()
            .chars()
            .map(|c| match c {
                'à'..='å' => 'a',
                'è'..='ë' => 'e',
                'ì'..='ï' => 'i',
                'ò'..='ö' => 'o',
                'ù'..='ü' => 'u',
                'ý' | 'ÿ' => 'y',
                'ç' => 'c',
                'ñ' => 'n',
                other => other,
            })
            .collect()
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn lrc() {
            let lines = parse_lrc("[ar:Someone]\n[offset:500]\n[00:02.50][01:00]Chorus\n[00:10]Verse").unwrap();
            let got: Vec<_> = lines.iter().map(|(t, s)| (t.as_millis(), s.as_str())).collect();
            assert_eq!(got, [(2000, "Chorus"), (9500, "Verse"), (59500, "Chorus")]);
            assert_eq!(parse_lrc("Just\ntext"), None);
        }

        #[test]
        fn wave() {
            assert_eq!(peaks(&[0.0, -0.5, 0.1, 0.25], 2), [1.0, 0.5]);
            assert_eq!(peaks(&[0.0, 0.0], 2), [0.0, 0.0]);
        }

        #[test]
        fn search() {
            assert_eq!(search_key("Éloïse Çà"), "eloise ca");
        }
    }
}

/// Texts typed with `OnScreenKeyboard`, letters of `AlphabetRail`.
pub mod text {
    /// Place of a title in an `AlphabetRail`: 1 to 26 for A to Z, 0 (“#”) for the rest.
    pub fn letter_index(text: &str) -> usize {
        match crate::media::search_key(text.trim()).chars().next() {
            Some(c @ 'a'..='z') => c as usize - 'a' as usize + 1,
            _ => 0,
        }
    }

    /// Letters that have items. For `AlphabetRail.present`.
    pub fn letters<'a>(titles: impl IntoIterator<Item = &'a str>) -> [bool; 27] {
        let mut present = [false; 27];
        for title in titles {
            present[letter_index(title)] = true;
        }
        present
    }

    #[test]
    fn letter_of_a_title() {
        assert_eq!([" Éloïse", "zoo", "7 Rivers", "", "東京"].map(letter_index), [5, 26, 0, 0, 0]);
        assert_eq!(letters(["Bleu", "bis", "7"]).iter().filter(|p| **p).count(), 2);
    }

    /// The text without its last character. For `ChanKeyboard.without-last`.
    pub fn without_last(text: &str) -> &str {
        text.char_indices().next_back().map_or("", |(i, _)| &text[..i])
    }

    #[test]
    fn last_character() {
        assert_eq!([without_last("né"), without_last("a🎬"), without_last("")], ["n", "a", ""]);
    }
}

/// Remote control and gamepad. ChanUI does not read the gamepad: use a crate such as `gilrs` and pass its buttons here.
pub mod remote {
    use slint::platform::{Key, WindowEvent};

    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    pub enum Button {
        Up,
        Down,
        Left,
        Right,
        Ok,
        Back,
    }

    fn tap(window: &slint::Window, key: Key) {
        let text = slint::SharedString::from(key);
        window.dispatch_event(WindowEvent::KeyPressed { text: text.clone() });
        window.dispatch_event(WindowEvent::KeyReleased { text });
    }

    /// A button of the gamepad was pressed: components answer as they do to the keyboard.
    pub fn press(window: &slint::Window, button: Button) {
        let key = match button {
            Button::Up => Key::UpArrow,
            Button::Down => Key::DownArrow,
            Button::Left => Key::LeftArrow,
            Button::Right => Key::RightArrow,
            Button::Ok => Key::Return,
            Button::Back => Key::Escape,
        };
        tap(window, key);
    }

    /// Moves the focus to the next or previous element. For `RemoteScope.move-focus`.
    pub fn move_focus<C: slint::ComponentHandle + 'static>(app: &C, forward: bool)
    where
        slint::Weak<C>: 'static,
    {
        let app = app.as_weak();
        // After the current key event: Slint does not handle a key inside another one.
        slint::Timer::single_shot(std::time::Duration::ZERO, move || {
            if let Some(app) = app.upgrade() {
                tap(app.window(), if forward { Key::Tab } else { Key::Backtab });
            }
        });
    }
}

/// Light syntax colouring, without a parser. Same logic as `code.ts` on the web.
pub mod code {
    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    pub enum Kind {
        Plain,
        Comment,
        String,
        Number,
        Keyword,
    }

    /// `column`: position of the first character in its line, from 0 (tabs count as two spaces and are replaced).
    #[derive(Debug, Clone, PartialEq, Eq)]
    pub struct Span {
        pub kind: Kind,
        pub column: usize,
        pub text: String,
    }

    const KEYWORDS: &str = " as async await break case catch class const continue def default do done elif else enum export extends false fi finally fn for from \
        func function if impl import in interface let loop match mod mut new nil none not null or and package pass pub raise return \
        self static struct super switch then this throw true try type undefined use var where while with yield ";

    /// Lines of coloured spans. `hash`: comments start with `#` (shell, YAML, Python, TOML) instead of `//`.
    pub fn highlight(source: &str, hash: bool) -> Vec<Vec<Span>> {
        let chars: Vec<char> = source.chars().collect();
        let mut lines: Vec<Vec<Span>> = vec![Vec::new()];
        let mut i = 0;
        while i < chars.len() {
            let c = chars[i];
            let next = chars.get(i + 1).copied();
            let until = |from: usize, stop: &dyn Fn(usize) -> bool| (from..chars.len()).find(|&k| stop(k)).unwrap_or(chars.len());
            let (kind, end) = if hash && c == '#' && (i == 0 || chars[i - 1].is_whitespace()) || !hash && c == '/' && next == Some('/') {
                (Kind::Comment, until(i, &|k| chars[k] == '\n'))
            } else if !hash && c == '/' && next == Some('*') {
                (Kind::Comment, until(i + 4, &|k| chars[k - 2] == '*' && chars[k - 1] == '/'))
            } else if matches!(c, '"' | '\'' | '`') {
                match string_end(&chars, i) {
                    Some(end) => (Kind::String, end),
                    None => (Kind::Plain, i + 1),
                }
            } else if c.is_ascii_alphabetic() || c == '_' {
                let end = until(i, &|k| !(chars[k].is_ascii_alphanumeric() || chars[k] == '_'));
                let word: String = chars[i..end].iter().collect();
                (if KEYWORDS.contains(&format!(" {word} ")) { Kind::Keyword } else { Kind::Plain }, end)
            } else if c.is_ascii_digit() {
                (Kind::Number, until(i, &|k| !(chars[k].is_ascii_alphanumeric() || matches!(chars[k], '_' | '.'))))
            } else {
                (Kind::Plain, i + 1)
            };
            for &c in &chars[i..end] {
                push(&mut lines, kind, c);
            }
            i = end;
        }
        lines
    }

    /// Index after the closing quote; `None` when the string is not closed (on its line, for simple quotes).
    fn string_end(chars: &[char], start: usize) -> Option<usize> {
        let quote = chars[start];
        let mut i = start + 1;
        while i < chars.len() {
            match chars[i] {
                '\\' if quote == '`' || chars.get(i + 1) != Some(&'\n') => i += 1,
                '\n' if quote != '`' => return None,
                c if c == quote => return Some(i + 1),
                _ => {}
            }
            i += 1;
        }
        None
    }

    fn push(lines: &mut Vec<Vec<Span>>, kind: Kind, c: char) {
        if c == '\n' {
            lines.push(Vec::new());
            return;
        }
        if c == '\r' {
            return;
        }
        let line = lines.last_mut().expect("there is always a line");
        let column = line.last().map_or(0, |s| s.column + s.text.chars().count());
        if line.last().is_none_or(|s| s.kind != kind) {
            line.push(Span { kind, column, text: String::new() });
        }
        let text = &mut line.last_mut().expect("just added").text;
        if c == '\t' {
            text.push_str("  ");
        } else {
            text.push(c);
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        fn kinds(source: &str, hash: bool) -> Vec<Vec<(Kind, String)>> {
            highlight(source, hash).into_iter().map(|l| l.into_iter().filter(|s| s.kind != Kind::Plain).map(|s| (s.kind, s.text)).collect()).collect()
        }

        #[test]
        fn kinds_of_text() {
            let s = |k, t: &str| (k, t.to_string());
            assert_eq!(
                kinds("const a = 'x // y'; // end\nreturn v2 + 42", false),
                [vec![s(Kind::Keyword, "const"), s(Kind::String, "'x // y'"), s(Kind::Comment, "// end")], vec![s(Kind::Keyword, "return"), s(Kind::Number, "42")]]
            );
            assert_eq!(kinds("port: 80 # web\nurl: a#b", true), [vec![s(Kind::Number, "80"), s(Kind::Comment, "# web")], vec![]]);
            assert_eq!(kinds("/* a\nb */ 1", false), [vec![s(Kind::Comment, "/* a")], vec![s(Kind::Comment, "b */"), s(Kind::Number, "1")]]);
        }

        #[test]
        fn no_character_lost() {
            let source = "let s = \"unclosed\n\n  if (x) { `a\n${b}` } /*";
            let lines = highlight(source, false);
            let text: Vec<String> = lines.iter().map(|l| l.iter().map(|s| s.text.as_str()).collect()).collect();
            assert_eq!(text.join("\n"), source);
            assert_eq!(lines[0][1].column, 3);
        }
    }
}
