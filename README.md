# Cyprus in Figures 2026, as a story

An interactive page about how Cyprus changed between 2020 and 2025, built from the Statistical Service's pocket book *Cyprus in Figures, 2026 edition* (released 29 December 2026).

**Live page: https://karimcy.github.io/cyprus-in-figures/**

## What is here

| File | What it does |
|---|---|
| `index.html`, `style.css`, `app.js` | The page. Plain HTML, CSS and JavaScript, no libraries and no build step |
| `visits.js` | Counts visits and clicks, without cookies or stored IP addresses |
| `data.js` | 611 indicators, EU comparison, trade partners and temperatures, generated from the publication |
| `geo.js` | Island outline and contour rings |
| `tools/build_data.py` | Reads the PDF's text layer and writes `data.js` |
| `tools/check_data.py` | Adds up the parts and compares them with the 214 totals the publication prints |
| `tools/check_story.js` | Recalculates every number in the page's text from the data |

## Rebuild the data

```bash
curl -O https://library.cystat.gov.cy/NEW/CYPRUS_IN_FIGURES-2026-EN-291226.pdf
pdftotext -layout CYPRUS_IN_FIGURES-2026-EN-291226.pdf fig26.txt
python3 tools/build_data.py fig26.txt
python3 tools/check_data.py
node tools/check_story.js
```

`check_data.py` reports one mismatch. It is in the publication: page 28 prints petroleum as 25.6% of imports in 2025, while its own totals give 25.3%.

## Run it locally

```bash
python3 -m http.server 8000
```

## Source and terms

Data: © Republic of Cyprus, Statistical Service. The EU comparison is from Eurostat, as printed in the same publication. CYSTAT allows reuse with acknowledgement of the source.

This is an unofficial, independent page. Labels were shortened, figures rearranged and some values calculated from the published ones. The Statistical Service is not responsible for this page or for any changes made here.

Island outline: Natural Earth (public domain). Typeface: Commissioner, SIL Open Font License (`fonts/OFL.txt`).
