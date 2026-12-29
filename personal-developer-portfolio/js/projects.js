/**
 * Verified project catalog sourced exclusively from:
 * - https://github.com/Rashmigowda1206
 * - https://rashmigowda1206.github.io/Rashmi.github.io/
 *
 * No fabricated metrics, employers, awards, or broken links are included.
 */

const PORTFOLIO_PROJECTS = [
  {
    id: "sitesphere",
    title: "SiteSphere Bengaluru",
    subtitle: "Location Intelligence Platform",
    categories: ["Full Stack", "AI & Data"],
    primaryCategory: "Full Stack",
    ownership: "Personal Project",
    artwork: "gis",
    accent: "sky",
    shortDescription:
      "Full-stack geospatial business intelligence platform built for Bengaluru, Karnataka, featuring an interactive GIS map and a FastAPI + SQLite backend.",
    overview:
      "SiteSphere is a geospatial location-intelligence web platform designed exclusively for Bengaluru, Karnataka, India. It combines an interactive GIS mapping experience with a structured backend service deployed together via Vercel Services.",
    highlights: [
      "Interactive Bengaluru GIS map route (/map) for spatial exploration",
      "Vite React single-page frontend paired with a Python FastAPI backend",
      "Pre-seeded Bengaluru SQLite database served with an API health check (/api/health)",
      "Deployed end-to-end on Vercel Services with live production endpoints"
    ],
    techStack: ["React", "Vite", "FastAPI", "Python", "SQLite", "GIS", "Vercel"],
    githubUrl:
      "https://github.com/Rashmigowda1206/SiteSphere-Bengaluru-Location-Intelligence-Platform",
    liveUrl: "https://sitesphere-bengaluru.vercel.app",
    featured: true,
    year: "2026"
  },
  {
    id: "cloudledger",
    title: "CloudLedger",
    subtitle: "Cloud Cost Intelligence & FinOps",
    categories: ["AI & Data", "Full Stack"],
    primaryCategory: "AI & Data",
    ownership: "Personal Project",
    artwork: "bars",
    accent: "indigo",
    shortDescription:
      "Full-stack cloud infrastructure cost analytics, forecasting, anomaly detection, and FinOps optimization platform with multi-dimensional slicing.",
    overview:
      "CloudLedger brings executive FinOps KPIs, cost exploration, and service-level breakdowns together in a modern analytics dashboard backed by Python ML forecasting and anomaly detection.",
    highlights: [
      "Executive Overview tracking FinOps KPIs, cost trends, budgets, and automated insights",
      "Multi-dimensional Cost Explorer slicing by region, service, account, and tags with CSV export",
      "Interactive Line, Bar, Stacked Area, and Donut visualizations built with Recharts",
      "ML forecasting and optimization engine using Scikit-learn, Statsmodels, and XGBoost"
    ],
    techStack: [
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Recharts",
      "FastAPI",
      "PostgreSQL",
      "XGBoost"
    ],
    githubUrl: "https://github.com/Rashmigowda1206/CloudLedger-",
    liveUrl: "https://cloudledger-platform.vercel.app",
    featured: true,
    year: "2026"
  },
  {
    id: "volterra",
    title: "VOLTERRA",
    subtitle: "Energy Consumption Intelligence",
    categories: ["AI & Data", "Full Stack"],
    primaryCategory: "AI & Data",
    ownership: "Personal Project",
    artwork: "wave",
    accent: "emerald",
    shortDescription:
      "End-to-end energy intelligence platform combining IoT telemetry simulation, MQTT/Kafka streaming, ML demand forecasting, and anomaly detection.",
    overview:
      "VOLTERRA monitors and forecasts energy consumption by combining simulated IoT telemetry, event streaming architecture, time-series storage, and evidence-backed efficiency recommendations in a dark React interface.",
    highlights: [
      "IoT telemetry simulation designed with MQTT and Apache Kafka event streaming",
      "Time-series analytics workflow using TimescaleDB / PostgreSQL and FastAPI",
      "Machine learning demand forecasting and Isolation Forest anomaly detection",
      "Cloud deployment runs React frontend and FastAPI backend with container-local SQLite fallback"
    ],
    techStack: [
      "React",
      "Vite",
      "FastAPI",
      "PostgreSQL",
      "Kafka",
      "Scikit-learn",
      "Grafana"
    ],
    githubUrl:
      "https://github.com/Rashmigowda1206/Volterra-Energy-Consumption-Intelligence-Platform",
    liveUrl: "https://volterra-energy-platform.vercel.app",
    featured: true,
    year: "2026"
  },
  {
    id: "nagarax",
    title: "NagaraX",
    subtitle: "Bengaluru Smart Mobility Intelligence",
    categories: ["AI & Data", "Full Stack"],
    primaryCategory: "AI & Data",
    ownership: "Personal Project",
    artwork: "corridor",
    accent: "cyan",
    shortDescription:
      "Geospatial traffic analytics and smart-mobility command platform for Bengaluru featuring an OpenStreetMap corridor map and live alarms.",
    overview:
      "NagaraX delivers urban traffic analytics centered on Bengaluru (12.9716, 77.5946), blending a light SaaS Command Centre UI with a FastAPI REST API, interactive Swagger docs, and machine learning mobility insights.",
    highlights: [
      "Command Centre overview with Bengaluru KPIs and a Traffic Index gauge",
      "Interactive OpenStreetMap corridor map paired with trend analytics",
      "Real-time alarm table for corridor monitoring and congestion visibility",
      "FastAPI backend exposing interactive Swagger documentation (/api/docs) and health endpoint"
    ],
    techStack: [
      "Python",
      "FastAPI",
      "OpenStreetMap",
      "Machine Learning",
      "GIS",
      "Vercel"
    ],
    githubUrl: "https://github.com/Rashmigowda1206/NagaraX",
    liveUrl: "https://nagarax.vercel.app",
    featured: true,
    year: "2026"
  },
  {
    id: "insightiq",
    title: "InsightIQ",
    subtitle: "AI-Powered BI Assistant",
    categories: ["AI & Data", "Full Stack"],
    primaryCategory: "AI & Data",
    ownership: "Personal Project",
    artwork: "nodes",
    accent: "violet",
    shortDescription:
      "AI-powered business intelligence assistant with natural-language-to-SQL querying, charting, analytics studio, and ML time-series forecasting.",
    overview:
      "InsightIQ bridges conversational data exploration with high-speed local analytics. It ships both as a live web application and as a standalone Windows desktop app built with Tauri 2 (Rust) and a Python FastAPI + DuckDB engine.",
    highlights: [
      "Ask InsightIQ natural-language-to-SQL interface with instant chart generation",
      "Dedicated Analytics Studio and Business Overview KPI dashboards",
      "ML time-series forecasting powered by Scikit-learn and DuckDB",
      "Dual distribution: live Vercel web app and Tauri 2 standalone Windows desktop build"
    ],
    techStack: [
      "Tauri 2",
      "React",
      "TypeScript",
      "Apache ECharts",
      "FastAPI",
      "DuckDB",
      "Scikit-learn"
    ],
    githubUrl:
      "https://github.com/Rashmigowda1206/InsightIQ-Desktop-BI-Assistant",
    liveUrl: "https://insightiq-bi-assistant.vercel.app",
    featured: true,
    year: "2026"
  },
  {
    id: "finguard",
    title: "FinGuard",
    subtitle: "Financial Fraud Detection System",
    categories: ["AI & Data"],
    primaryCategory: "AI & Data",
    ownership: "Personal Project",
    artwork: "shield",
    accent: "amber",
    shortDescription:
      "Desktop financial fraud detection and AI investigation platform featuring a 12-table relational store, DuckDB engine, SHAP explainability, and Gemini.",
    overview:
      "FinGuard combines a Tauri 2 + React + TypeScript interface with a Python FastAPI analytical backend to monitor suspicious financial activity, explain ML predictions with SHAP, and support analyst investigations.",
    highlights: [
      "Dual Obsidian Analytics and frosted glassmorphism investigation views",
      "12-table SQLAlchemy relational schema with SQLite dev mode and PostgreSQL support",
      "Embedded DuckDB engine for fast transactional fraud analysis",
      "Explainable risk scoring with Scikit-learn, SHAP, and Gemini investigation copilot"
    ],
    techStack: [
      "Tauri 2",
      "React",
      "TypeScript",
      "FastAPI",
      "DuckDB",
      "SHAP",
      "Gemini"
    ],
    githubUrl: "https://github.com/Rashmigowda1206/FinGuard",
    liveUrl: null,
    featured: true,
    year: "2026"
  },
  {
    id: "transitiq",
    title: "TransitIQ",
    subtitle: "Smart City Public Transport Centre",
    categories: ["Full Stack", "AI & Data"],
    primaryCategory: "Full Stack",
    ownership: "Personal Project",
    artwork: "radar",
    accent: "sky",
    shortDescription:
      "Smart-city public transit monitoring and GIS visualization command centre built with React, Leaflet, FastAPI, PostgreSQL, Redis, and Kafka.",
    overview:
      "TransitIQ models a smart-city public transport operations dashboard with a dark GIS map, status-coded vehicle markers, glowing route corridors, and a collapsible multi-panel analytics tray.",
    highlights: [
      "Dark GIS map with route corridor overlays and status-coded live vehicle markers",
      "Collapsible 5-panel bottom analytics tray built for rapid operations triage",
      "FastAPI + SQLAlchemy + Alembic backend paired with PostgreSQL, Redis, and Kafka",
      "Swagger UI API documentation and live health monitoring endpoint"
    ],
    techStack: [
      "React",
      "TypeScript",
      "Leaflet",
      "FastAPI",
      "PostgreSQL",
      "Redis",
      "Kafka"
    ],
    githubUrl: "https://github.com/Rashmigowda1206/TransitIQ",
    liveUrl: "https://transitiq-sable.vercel.app",
    featured: false,
    year: "2026"
  },
  {
    id: "cg-surface-inspection",
    title: "3D Component Surface Inspection",
    subtitle: "Polygon Normals in Blender",
    categories: ["AR/VR & 3D"],
    primaryCategory: "AR/VR & 3D",
    ownership: "Academic Microproject",
    artwork: "cube",
    accent: "violet",
    shortDescription:
      "Computer Graphics microproject at Alliance University automating surface orientation verification on 3D industrial components via polygon normals.",
    overview:
      "Built in the Department of Information Technology (Alliance School of Advanced Computing), this microproject uses Blender's Python API to inspect face normals on industrial meshes before optical or CMM measurement.",
    highlights: [
      "Programmatic 3D mesh inspection using Blender 5.0.1 Python API (bpy, bmesh, mathutils)",
      "Polygon normal orientation verification for quality-assurance workflows",
      "Targeted toward valve bodies, gearbox housings, and flanged pipe connectors",
      "Published documentation and visual renders directly on GitHub"
    ],
    techStack: ["Python", "Blender 5.0", "bpy", "bmesh", "mathutils", "3D Graphics"],
    githubUrl:
      "https://github.com/Rashmigowda1206/Computer_Graphics_Microproject",
    liveUrl: null,
    featured: true,
    year: "2026"
  },
  {
    id: "warehousex",
    title: "WareHouseX",
    subtitle: "Warehouse & Linux Admin Platform",
    categories: ["Systems & Civic"],
    primaryCategory: "Systems & Civic",
    ownership: "Personal Project",
    artwork: "terminal",
    accent: "emerald",
    shortDescription:
      "Dual-engine warehouse management portal fused with Ubuntu Linux server administration, LVM storage pools, TAR backups, and UFW auditing.",
    overview:
      "WareHouseX bridges e-commerce inventory workflows with Linux infrastructure management. Its dual-engine architecture supports live parameter-validated Bash scripts on Linux hosts as well as high-fidelity browser demo emulation.",
    highlights: [
      "Dual-engine design supporting live Linux host execution and interactive demo mode",
      "Inventory cataloging, stock thresholds, order allocations, and personnel views",
      "LVM storage management, POSIX TAR backups, and SHA-256 verification workflows",
      "Hardware telemetry, OpenSSH auditing, and UFW firewall policy inspection"
    ],
    techStack: ["HTML", "Linux", "Bash", "LVM", "OpenSSH", "UFW", "GitHub Pages"],
    githubUrl: "https://github.com/Rashmigowda1206/WareHouseX",
    liveUrl: "https://rashmigowda1206.github.io/WareHouseX/",
    featured: true,
    year: "2026"
  },
  {
    id: "civicai",
    title: "CivicAI",
    subtitle: "Smart Public Issue Resolution",
    categories: ["Systems & Civic", "Full Stack"],
    primaryCategory: "Systems & Civic",
    ownership: "Team Project · UI/UX & Frontend",
    artwork: "map",
    accent: "cyan",
    shortDescription:
      "Hackathon 2026 civic-tech platform connecting Bengaluru citizens, field officers, and admins to report, prioritize, and verify infrastructure issues.",
    overview:
      "Built for Track 1 — AI for Digital Public Infrastructure & Governance (Bengaluru Smart City Challenge), CivicAI pairs citizen issue reporting with priority scoring and role-based verification. My role: UI/UX & Frontend Development.",
    highlights: [
      "Team contribution: Rashmi (UI/UX & Frontend) & Panchaksharayya (Full-Stack & AI)",
      "AI Defect Scanner interface and smart Bengaluru location picker across 35+ areas",
      "Weighted priority engine combining severity, duplicates, location, and public impact",
      "Role-based Citizen, Field Officer, and Admin portals with interactive Leaflet map"
    ],
    techStack: ["TypeScript", "React", "Leaflet", "UI/UX", "Civic Tech", "Vercel"],
    githubUrl: "https://github.com/Rashmigowda1206/civicai",
    liveUrl: "https://civicai-neon.vercel.app",
    featured: false,
    year: "2026"
  },
  {
    id: "global-logistics",
    title: "Global Logistics Control Tower",
    subtitle: "Supply Chain Performance Analytics",
    categories: ["Full Stack", "AI & Data"],
    primaryCategory: "Full Stack",
    ownership: "Personal Project",
    artwork: "corridor",
    accent: "indigo",
    shortDescription:
      "Operational dashboard analyzing delivery performance, delay risk, and logistics efficiency across global supply chain operations.",
    overview:
      "A deployed supply chain analytics portal hosted on both Vercel and GitHub Pages, providing an interactive operational dashboard and a centralized reports and deliverables view.",
    highlights: [
      "Focus on delivery performance tracking, delay risk, and logistics efficiency",
      "Interactive operational dashboard with dedicated reports and deliverables center",
      "Dual deployment: live Vercel production app and GitHub Pages mirror",
      "Structured documentation and academic report deliverables checked into the repo"
    ],
    techStack: ["TypeScript", "Web Analytics", "Data Visualization", "Vercel"],
    githubUrl: "https://github.com/Rashmigowda1206/Global-logistics",
    liveUrl: "https://global-logistic-control.vercel.app",
    featured: false,
    year: "2026"
  },
  {
    id: "recoverai",
    title: "Razorpay RecoverAI",
    subtitle: "AI Payment Recovery System",
    categories: ["AI & Data"],
    primaryCategory: "AI & Data",
    ownership: "Academic Project",
    artwork: "arcs",
    accent: "amber",
    shortDescription:
      "AI-powered payment recovery system that detects revenue at risk, analyzes failure root causes, predicts recovery probability, and logs automated actions.",
    overview:
      "Featured on my earlier portfolio alongside its GitHub repository, Razorpay RecoverAI explores automated payment failure recovery with ML-based probability scoring, retry safety controls, and audit logging.",
    highlights: [
      "Real-time detection of revenue at risk and payment failure root-cause analysis",
      "ML recovery probability prediction with automated action recommendations",
      "Razorpay payment gateway integration with retry limits and safety controls",
      "Real-time recovery dashboard with AI decision and audit trail logs"
    ],
    techStack: ["JavaScript", "Python", "AI/ML", "Razorpay API", "Dashboard"],
    githubUrl: "https://github.com/Rashmigowda1206/RecoverAI",
    liveUrl: null,
    featured: true,
    year: "2026"
  }
];
