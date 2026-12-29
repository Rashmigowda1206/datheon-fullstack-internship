# Personal Developer Portfolio & Project Showcase

**DATHEON Full-Stack Internship — Week 1 (Task 1)**  
A responsive, accessible, zero-framework personal developer portfolio built with **HTML5, CSS3, and Vanilla JavaScript (ES6+)** for **Rashmi Gowda**.

- **GitHub Profile:** [github.com/Rashmigowda1206](https://github.com/Rashmigowda1206)
- **Previous Portfolio (Reference):** [rashmigowda1206.github.io/Rashmi.github.io/](https://rashmigowda1206.github.io/Rashmi.github.io/)
- **LinkedIn:** [linkedin.com/in/rashmi-gowda-38066133b](https://www.linkedin.com/in/rashmi-gowda-38066133b)

---

## Features

- **Modern Dark Navy Design System & Light Theme Toggle** — Deep navy background with selective glassmorphism, cyan/indigo accents, clean typography (`Space Grotesk`, `Inter`, `JetBrains Mono`), and a persistent dark/light theme switch (`localStorage`).
- **Responsive Mobile-First Navigation** — Sticky translucent header, active-section scroll highlighting, smooth scrolling, and an accessible hamburger drawer with `Escape` key support.
- **Hero Section with Animated Background** — Subtle geometric canvas constellation & soft drifting aurora gradients (respects `prefers-reduced-motion`), verified portrait headshot with graceful fallback, and clear primary actions.
- **About, Education, Certifications & Activities** — Verified academic record (Alliance University B.Tech IT AR/VR, 2024–2028, CGPA 8.6; PU 92.5%; SSLC 94%), career goals, six areas of interest, four certifications, and campus/creative activities.
- **Categorized Technical Skills** — Six clean domain cards (Programming Languages, Frontend, Backend, AI & Data, AR/VR & 3D, Tools & Core CS) with **no invented proficiency percentages**.
- **Interactive Featured Projects Showcase** — 12 verified public repositories rendered dynamically from `js/projects.js`, with category filtering, Show More/Less toggle, live demo links (verified HTTP 200), GitHub repository links, and accessible **Project Detail Modals** with keyboard focus trapping.
- **Honest Resume Placeholder** — Clearly marks the PDF resume as pending upload (no fabricated PDF) while offering a printable verified summary preview modal and a one-line switch in `js/main.js` once the PDF is added.
- **Validated Contact Form** — Accessible client-side validation with inline error messaging, clipboard email copy, and a pre-filled `mailto:` draft action (honestly documenting that this static site has no mail backend).

---

## Project Structure

```text
personal-developer-portfolio/
├── index.html                  # Semantic HTML5 markup & accessible modals
├── css/
│   └── styles.css              # Design system, dark/light themes, responsive Grid/Flexbox, print styles
├── js/
│   ├── projects.js             # Verified GitHub project catalog
│   └── main.js                 # Theme, nav, canvas, filters, modals, resume, form validation
├── assets/
│   ├── rashmi-portrait.jpg     # Portrait sourced from Rashmi.github.io
│   ├── favicon.svg             # Custom RG monogram favicon
│   └── README-assets.md        # Guide for attaching Rashmi_Gowda_Resume.pdf
├── screenshots/                # Verification screenshots (desktop, light, modal, mobile)
├── vercel.json                 # Vercel static config & security/cache headers
├── .env.example                # Notes optional environment configuration (none required)
├── .gitignore                  # Clean Git ignore rules
└── README.md
```

---

## Verified Data & Honesty Note

All profile facts, education scores, certifications, activities, project summaries, repository URLs, and live URLs were sourced directly from:
1. Provided internship task details.
2. Public GitHub repositories under [`Rashmigowda1206`](https://github.com/Rashmigowda1206) and their READMEs.
3. Public portfolio HTML at [`rashmigowda1206.github.io/Rashmi.github.io/`](https://rashmigowda1206.github.io/Rashmi.github.io/) (including public email `1206rashmigowda@gmail.com` and LinkedIn URL).

- No fabricated achievements, fake work experience, fake skill percentages, or lorem ipsum text are used.
- Team projects (such as `CivicAI`) explicitly credit team roles (`UI/UX & Frontend Development`).
- No resume PDF was fabricated; see **Adding Your Resume PDF** below.

---

## Screenshots

| Desktop — Dark Mode | Desktop — Light Mode |
| --- | --- |
| ![Desktop Dark Mode](screenshots/desktop-dark.png) | ![Desktop Light Mode](screenshots/desktop-light.png) |

| Projects & Interactive Modal | Mobile View (390px) |
| --- | --- |
| ![Project Modal](screenshots/project-modal.png) | ![Mobile Dark Mode](screenshots/mobile-dark.png) |

---

## Local Setup & Running

No build step or package installation is required.

### Option 1: Using Python
```bash
cd personal-developer-portfolio
python -m http.server 4173
```
Open `http://localhost:4173` in your browser.

### Option 2: Using Node.js (`npx`)
```bash
cd personal-developer-portfolio
npx --yes serve -l 4173 .
```
Open `http://localhost:4173` in your browser.

### Option 3: VS Code Live Server
Open the folder in VS Code, right-click `index.html`, and select **Open with Live Server**.

---

## Adding Your Resume PDF

1. Save your finalized PDF as `assets/Rashmi_Gowda_Resume.pdf`.
2. In `js/main.js`, update:
   ```js
   const PORTFOLIO_CONFIG = {
     contactEmail: "1206rashmigowda@gmail.com",
     resumePdfUrl: "assets/Rashmi_Gowda_Resume.pdf"
   };
   ```
3. Commit and redeploy. Both the Hero and Resume download buttons will automatically serve the PDF download.

---

## Deployment Instructions

### Deploy to GitHub Pages
1. Create a **public** GitHub repository named `personal-developer-portfolio`.
2. Push this folder's contents to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "feat: initial personal developer portfolio (DATHEON Week 1)"
   git branch -M main
   git remote add origin https://github.com/Rashmigowda1206/personal-developer-portfolio.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, branch `main`, folder `/ (root)`, and click **Save**.
5. Your site will be published at `https://rashmigowda1206.github.io/personal-developer-portfolio/`.

### Deploy to Vercel
1. Push the repository to GitHub (steps 1–2 above).
2. Log in to [Vercel](https://vercel.com) and click **Add New… → Project**.
3. Import `personal-developer-portfolio`.
4. Leave Framework Preset as **Other** and Output Directory empty (root contains `index.html` and `vercel.json`).
5. Click **Deploy**.

---

## Verification Checklist

- [x] Zero console errors and zero broken local assets
- [x] Verified HTTP 200 across all 9 live demo links
- [x] Dark / Light theme toggle persists via `localStorage`
- [x] Mobile hamburger navigation opens/closes cleanly and responds to `Escape`
- [x] Project category filters & Show All 12 Projects toggle work dynamically
- [x] Project Detail Modal & Resume Summary Modal support focus trapping, backdrop close, and `Escape`
- [x] Contact form validates empty/invalid fields and builds a pre-filled `mailto:` draft
- [x] Zero horizontal overflow on mobile (`375px` & `390px`) and desktop (`1280px` & `1440px`)

---

## License

Personal portfolio source code © 2026 Rashmi Gowda.
