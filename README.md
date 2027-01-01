# Aarya Singh — personal website

Static GitHub Pages site with a research portfolio and two browser games.

## Local preview

Run this from the repository root and open http://localhost:8000/.

```sh
python3 -m http.server 8000
```

## Repository layout

| Path | Contents |
| --- | --- |
| `index.html`, `portfolio.html` | Homepage and legacy homepage URL |
| `binder.html`, `mappo.html`, `sparse-vision.html`, `quant.html` | Research and quantitative work |
| `writing.html`, `notes-mappo.html`, `blog.html` | Writing index, research note, and blog archive |
| `resume.pdf`, `covissparsevggt.pdf` | Public résumé and project paper |
| `assets/site/` | Portfolio styles, scripts, and illustrations |
| `assets/fonts/` | Self-hosted typefaces and shared font declarations |
| `mixtape.html`, `assets/mixtape/` | Midnight Mixtape and its local WAV tracks |
| `city.html`, `assets/city/` | Pirate Radio City |
| `city-study/` | Historical City graphics study, screenshots, and prototype patch |

## Maintenance

- Apply homepage edits to both `index.html` and `portfolio.html` so old bookmarks and section links work.
- Verify attribution and reported results before adding public project write-ups.
- Check keyboard navigation, light and dark mode, internal links, and PDF downloads in the local preview.

See [DESIGN.md](DESIGN.md) for visual conventions, [Midnight Mixtape](docs/midnight-mixtape.md) for soundtrack and play checks, and [Pirate Radio City](docs/pirate-radio-city.md) for the City code map and play checks.
