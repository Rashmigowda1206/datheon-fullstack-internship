# Portfolio Assets

- `rashmi-portrait.jpg` — Portrait sourced directly from the existing public portfolio (`https://rashmigowda1206.github.io/Rashmi.github.io/rashmi.jpg`).
- `favicon.svg` — Custom RG geometric monogram favicon.

## Adding Your Resume PDF

No fabricated resume file is included in this repository. Once your final PDF resume is ready:

1. Place it in this directory as:
   ```
   assets/Rashmi_Gowda_Resume.pdf
   ```
2. Open `js/main.js` and update `PORTFOLIO_CONFIG.resumePdfUrl`:
   ```js
   resumePdfUrl: "assets/Rashmi_Gowda_Resume.pdf",
   ```
3. The Hero and Resume section download buttons will automatically switch from the placeholder notice modal to a direct PDF download.
