# ⚗️ Molecular Formula & Structure Explorer

An interactive chemical exploration web application built with **React** and **Vite**. It enables users to search for everyday chemicals, household compounds, and laboratory reagents to instantly retrieve molecular formulas, systematic IUPAC nomenclature, molecular weights, known synonyms, and dynamic 2D chemical structure diagrams.

Powered by the **National Library of Medicine's PubChem PUG-REST API**.

---

## 🌟 Key Features

- **Live Chemical Autocomplete**: Real-time search suggestions powered by PubChem's compound dictionary with request debouncing.
- **Universal Multi-Input Resolver**: Search by common chemical name (e.g., *Hydrochloric Acid*), formula (e.g., *HCl*), IUPAC name, or PubChem Compound ID (CID).
- **Subscript Chemical Notation**: Formatted molecular formulas with proper chemical subscripts (e.g., C₆H₅Na₃O₇).
- **Dynamic 2D Structure Rendering**: Direct 2D diagram generation using PubChem's PNG depiction service.
- **Curated Offline Reference Staples**: Instant access to common household and laboratory chemicals (Sodium Citrate, Aspirin, Caffeine, Sodium Bicarbonate, Potassium Iodide, Hydrochloric Acid) with offline fallback data.
- **Polite API Rate-Limiting**: Built-in request throttling to ensure compliance with NCBI/PubChem usage policies (<= 5 requests/sec).

---

## 🛠️ Tech Stack

- **Framework**: React 18 / 19
- **Build Tool**: Vite
- **Styling**: Modern responsive CSS with clean flexbox & grid layout
- **Data Source**: [PubChem PUG-REST API](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest)

---

## 🚀 Getting Started Locally

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed (version 18+ recommended).

### Installation

1. Clone the repository:
   ```bash
   git clone [suspicious link removed]
   cd molecular-formula-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the local development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173/`.

### Production Build

To verify and bundle the app for production:

```bash
npm run build
```

---

## 🧪 Chemical Data & API Attribution

Chemical structures, molecular weights, formulas, and nomenclature are retrieved from:
* **PubChem**: Kim S, Chen J, Cheng T, et al. *PubChem in 2021: new data content and improved web interfaces.* Nucleic Acids Res. 2021;49(D1):D1388–D1395.
* **Usage Policy**: Automated requests are throttled to comply with NCBI’s rate limits (< 5 requests per second).

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).