# CADS — Complaint Analysis Dashboard System

> A pure front-end web application for visualizing and filtering customer complaint data, built for the **Web Technologies** subject mini-project.

![Dashboard Preview](assets/preview-placeholder.png)

---

## 📌 Project Overview

| Item        | Details                             |
|-------------|-------------------------------------|
| Subject     | Web Technologies                    |
| Topic       | Complaint Analysis Dashboard        |
| Tech Stack  | HTML5 · CSS3 · Vanilla JavaScript   |
| Charts      | Chart.js v4                         |
| Data Source | Static JSON (`data/complaints.json`)|
| Deployment  | GitHub Pages (static, no backend)   |

---

## 🎯 Features

### Primary — Visualization
- **Monthly Trend Line Chart** — Total, Resolved, and Open complaints over time
- **Status Donut Chart** — Open / In Progress / Resolved / Closed breakdown
- **Category Horizontal Bar** — Volume by complaint type (Billing, Technical, Delivery, Product, Support)
- **Priority Bar Chart** — Critical / High / Medium / Low distribution
- **Region Bar Chart** — North / South / East / West geographic spread
- **Department × Category Stacked Bar** — Cross-dimension heatmap view
- **Avg. Resolution Days Bar** — Which categories take longest to resolve
- **Sentiment Donut Chart** — Negative / Neutral / Positive customer tone
- **4 KPI Cards** — Total complaints, Open count, Critical count, Avg. resolution time

### Secondary — Filtering
- **Date Range Picker** — Filter by start and end date
- **6 Dropdown Filters** — Category, Status, Priority, Region, Department, Sentiment
- **Apply / Reset** buttons — Instant chart and table refresh
- **Table Search** — Free-text search across all columns
- **Sortable Columns** — Click any column header to sort ascending/descending
- **Pagination** — 10 records per page with smart page navigator
- **CSV Export** — Download currently filtered records as `.csv`

---

## 🗂 Project Structure

```
complaint-dashboard/
│
├── index.html              # Main dashboard page
├── README.md               # Project documentation
├── .gitignore              # Files excluded from Git
│
├── css/
│   └── style.css           # All styles (custom design system)
│
├── js/
│   └── app.js              # All JS: data loading, filtering, charts, table
│
├── data/
│   └── complaints.json     # 48 sample complaint records (static dataset)
│
└── assets/
    └── (screenshots, favicon, etc.)
```

---

## 🚀 How to Run

### Option 1 — Open Directly (Simplest)
```bash
# Just open index.html in any modern browser
open index.html   # macOS
start index.html  # Windows
```
> ⚠️ If charts don't load, use Option 2 (due to `fetch()` CORS restriction with `file://`)

### Option 2 — Local Server (Recommended)
```bash
# Python 3
python -m http.server 8080

# Node.js (npx)
npx serve .

# VS Code → Install "Live Server" extension → Right-click index.html → Open with Live Server
```
Then open `http://localhost:8080` in your browser.

### Option 3 — GitHub Pages
1. Push this repo to GitHub
2. Go to **Settings → Pages → Source → main branch → / (root)**
3. Access at `https://<your-username>.github.io/<repo-name>/`

---

## 📊 Dataset

The dataset (`data/complaints.json`) contains **48 synthetic complaint records** with these fields:

| Field            | Type    | Description                             |
|------------------|---------|-----------------------------------------|
| `id`             | String  | Unique complaint ID (C001–C048)         |
| `date`           | String  | ISO date (YYYY-MM-DD), Jan–Jun 2024     |
| `category`       | String  | Billing / Technical / Delivery / Product / Support |
| `department`     | String  | Finance / IT / Logistics / Sales / HR  |
| `status`         | String  | Open / In Progress / Resolved / Closed |
| `priority`       | String  | Critical / High / Medium / Low         |
| `region`         | String  | North / South / East / West            |
| `sentiment`      | String  | Negative / Neutral / Positive          |
| `resolution_days`| Number  | Days to resolve (null if unresolved)   |
| `description`    | String  | Short description of the complaint     |

---

## 🧠 Tech Concepts Demonstrated

| Concept                    | Where Used                         |
|----------------------------|------------------------------------|
| Semantic HTML5             | `<header>`, `<aside>`, `<main>`, `<footer>` |
| CSS Custom Properties      | Design tokens (colors, spacing)    |
| CSS Grid & Flexbox         | Dashboard layout                   |
| CSS Animations             | Fade-in, pulse, hover transitions  |
| `fetch()` API              | Loading `complaints.json`          |
| Array methods              | `filter()`, `reduce()`, `sort()`, `map()` |
| DOM Manipulation           | Dynamic table, badges, pagination  |
| Event Handling             | Filters, search, sort, export      |
| Chart.js v4                | 8 different chart types            |
| Blob + URL API             | CSV export                         |
| Responsive Design          | Mobile breakpoints via media queries|

---

## 👨‍💻 Author

**Ashish** — Engineering Student (2027)  
Mini Project · Web Technologies Subject

---

## 📄 License

This project is submitted as an academic mini-project. Feel free to use or modify it for learning purposes.
