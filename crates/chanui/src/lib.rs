// La galerie (ui/galerie.slint) est compilée pour les exemples seulement : les apps importent les composants
// depuis leur propre .slint, avec `import { Button } from "@chanui";` (voir docs/utiliser-chanui.md).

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
