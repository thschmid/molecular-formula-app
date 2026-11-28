import React, { useState, useEffect, useRef, useMemo } from 'react';

// Curated staples with chemical data and offline SVG fallbacks
const CURATED_MOLECULES = [
  {
    id: 'sodium-citrate',
    name: 'Sodium Citrate',
    cid: 9210,
    formula: 'C6H5Na3O7',
    weight: '258.06 g/mol',
    iupac: 'trisodium; 2-hydroxypropane-1,2,3-tricarboxylate',
    category: 'Salts & Buffers',
    synonyms: ['Trisodium citrate', 'Citrosodine', 'E331'],
    notes: 'Trisodium salt of citric acid. Widely used as an anticoagulant buffer in blood collection, a systemic alkalinizer, and an emulsifying salt in cheese production.',
    elements: [{ sym: 'C', count: 6, color: '#2b2d42' }, { sym: 'H', count: 5, color: '#8d99ae' }, { sym: 'Na', count: 3, color: '#7209b7' }, { sym: 'O', count: 7, color: '#ef233c' }]
  },
  {
    id: 'hydrochloric-acid',
    name: 'Hydrochloric Acid',
    cid: 313,
    formula: 'HCl',
    weight: '36.46 g/mol',
    iupac: 'chlorane (Hydrogen chloride)',
    category: 'Acids & Bases',
    synonyms: ['Muriatic acid', 'Hydrogen chloride aqueous', 'Spirits of salt'],
    notes: 'Strong mineral acid consisting of hydrogen chloride dissolved in water. Major component of gastric acid and widely used in industrial pickling of steel and pH control.',
    elements: [{ sym: 'H', count: 1, color: '#8d99ae' }, { sym: 'Cl', count: 1, color: '#38b000' }]
  },
  {
    id: 'potassium-iodide',
    name: 'Potassium Iodide',
    cid: 4875,
    formula: 'IK',
    weight: '166.00 g/mol',
    iupac: 'potassium; iodide',
    category: 'Salts & Buffers',
    synonyms: ['KI', 'Kalium iodatum', 'Iodide of potash'],
    notes: 'Inorganic salt used as a nutritional iodine supplement in table salt and medicinally to protect the thyroid gland against radioactive iodine contamination.',
    elements: [{ sym: 'K', count: 1, color: '#7209b7' }, { sym: 'I', count: 1, color: '#560bad' }]
  },
  {
    id: 'caffeine',
    name: 'Caffeine',
    cid: 2519,
    formula: 'C8H10N4O2',
    weight: '194.19 g/mol',
    iupac: '1,3,7-trimethylpurine-2,6-dione',
    category: 'Bioactives',
    synonyms: ['Guaranine', '1,3,7-trimethylxanthine', 'Theine'],
    notes: 'Central nervous system stimulant of the methylxanthine class. It reversibly blocks adenosine receptors to stave off drowsiness and improve alertness.',
    elements: [{ sym: 'C', count: 8, color: '#2b2d42' }, { sym: 'H', count: 10, color: '#8d99ae' }, { sym: 'N', count: 4, color: '#0077b6' }, { sym: 'O', count: 2, color: '#ef233c' }]
  },
  {
    id: 'aspirin',
    name: 'Aspirin',
    cid: 2244,
    formula: 'C9H8O4',
    weight: '180.16 g/mol',
    iupac: '2-acetyloxybenzoic acid',
    category: 'Bioactives',
    synonyms: ['Acetylsalicylic acid', 'ASA', 'Polopiryna'],
    notes: 'Prototypical nonsteroidal anti-inflammatory drug (NSAID) that irreversibly inhibits cyclooxygenase enzymes (COX-1 & COX-2) to suppress prostaglandins and thromboxanes.',
    elements: [{ sym: 'C', count: 9, color: '#2b2d42' }, { sym: 'H', count: 8, color: '#8d99ae' }, { sym: 'O', count: 4, color: '#ef233c' }]
  },
  {
    id: 'baking-soda',
    name: 'Sodium Bicarbonate',
    cid: 516892,
    formula: 'CHNaO3',
    weight: '84.01 g/mol',
    iupac: 'sodium; hydrogen carbonate',
    category: 'Household Chemicals',
    synonyms: ['Baking soda', 'Bicarbonate of soda', 'Nahcolite'],
    notes: 'Mild alkaline salt used as a chemical leavening agent in cooking, an antacid to relieve heartburn, and an amphoteric buffering agent in laboratory chemistry.',
    elements: [{ sym: 'Na', count: 1, color: '#7209b7' }, { sym: 'H', count: 1, color: '#8d99ae' }, { sym: 'C', count: 1, color: '#2b2d42' }, { sym: 'O', count: 3, color: '#ef233c' }]
  }
];

export default function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [activeSugIndex, setActiveSugIndex] = useState(-1);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [currentRecord, setCurrentRecord] = useState(CURATED_MOLECULES[0]);
  const [imageError, setImageError] = useState(false);

  // In-memory response caches to prevent redundant network requests
  const autocompleteCache = useRef({});
  const chemicalDataCache = useRef({});
  const lastRequestTime = useRef(0);
  const dropdownRef = useRef(null);

  // Enforce PubChem 5 req/sec limit
  const throttleRequest = async () => {
    const now = Date.now();
    const elapsed = now - lastRequestTime.current;
    if (elapsed < 220) {
      await new Promise((res) => setTimeout(res, 220 - elapsed));
    }
    lastRequestTime.current = Date.now();
  };

  // Debounced Autocomplete
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsDropdownOpen(false);
      return;
    }

    if (autocompleteCache.current[trimmed.toLowerCase()]) {
      setSuggestions(autocompleteCache.current[trimmed.toLowerCase()]);
      setIsDropdownOpen(true);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        await throttleRequest();
        const url = `https://pubchem.ncbi.nlm.nih.gov/rest/autocomplete/compound/${encodeURIComponent(trimmed)}/json?limit=6`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const items = data.dictionary_terms?.compound || [];
          autocompleteCache.current[trimmed.toLowerCase()] = items;
          setSuggestions(items);
          setIsDropdownOpen(items.length > 0);
          setActiveSugIndex(-1);
        }
      } catch (err) {
        // Fallback to searching local staples if offline
        const localMatches = CURATED_MOLECULES.filter((m) =>
          m.name.toLowerCase().includes(trimmed.toLowerCase())
        ).map((m) => m.name);
        setSuggestions(localMatches);
        setIsDropdownOpen(localMatches.length > 0);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Universal 2-Step CID & Property Lookup
  const executeSearch = async (queryName) => {
    const target = (queryName || searchTerm).trim();
    if (!target) return;

    setIsDropdownOpen(false);
    setLoading(true);
    setImageError(false);
    setStatusMessage({ type: 'info', text: `Resolving "${target}" in PubChem database...` });

    const cacheKey = target.toLowerCase();
    if (chemicalDataCache.current[cacheKey]) {
      setCurrentRecord(chemicalDataCache.current[cacheKey]);
      setStatusMessage({ type: '', text: '' });
      setLoading(false);
      return;
    }

    // Check local staples first
    const localMatch = CURATED_MOLECULES.find(
      (m) =>
        m.name.toLowerCase() === cacheKey ||
        m.formula.toLowerCase() === cacheKey ||
        m.synonyms.some((s) => s.toLowerCase() === cacheKey)
    );

    try {
      await throttleRequest();
      // Step 1: Resolve name/synonym to CID
      const cidUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(target)}/cids/JSON`;
      const cidRes = await fetch(cidUrl);

      if (!cidRes.ok) {
        if (localMatch) {
          setCurrentRecord(localMatch);
          setStatusMessage({ type: 'warning', text: `Loaded offline curated record for ${localMatch.name}.` });
          setLoading(false);
          return;
        }
        throw new Error(`Compound "${target}" was not found in PubChem. Check the spelling or try a chemical synonym.`);
      }

      const cidData = await cidRes.json();
      const cid = cidData.IdentifierList?.CID?.[0];
      if (!cid) throw new Error('No compound identifier could be resolved.');

      // Step 2: Fetch bundled chemical properties
      await throttleRequest();
      const propUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/property/MolecularFormula,MolecularWeight,IUPACName/JSON`;
      const propRes = await fetch(propUrl);
      const propData = await propRes.json();
      const props = propData.PropertyTable?.Properties?.[0] || {};

      // Step 3: Fetch top synonyms
      let synonymsList = [];
      try {
        await throttleRequest();
        const synUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/synonyms/JSON`;
        const synRes = await fetch(synUrl);
        if (synRes.ok) {
          const synData = await synRes.json();
          synonymsList = synData.InformationList?.Information?.[0]?.Synonym?.slice(0, 5) || [];
        }
      } catch (e) {
        synonymsList = [];
      }

      const record = {
        id: `cid-${cid}`,
        name: synonymsList[0] || target,
        cid: cid,
        formula: props.MolecularFormula || (localMatch ? localMatch.formula : 'Unknown'),
        weight: props.MolecularWeight ? `${props.MolecularWeight} g/mol` : (localMatch ? localMatch.weight : '—'),
        iupac: props.IUPACName || 'Systematic name not cataloged',
        category: localMatch ? localMatch.category : 'General Chemical',
        synonyms: synonymsList.length > 0 ? synonymsList : (localMatch ? localMatch.synonyms : [target]),
        notes: localMatch ? localMatch.notes : `Data resolved live via PubChem PUG-REST (Compound ID: ${cid}).`,
        elements: localMatch ? localMatch.elements : []
      };

      chemicalDataCache.current[cacheKey] = record;
      setCurrentRecord(record);
      setStatusMessage({ type: '', text: '' });
    } catch (err) {
      if (localMatch) {
        setCurrentRecord(localMatch);
        setStatusMessage({ type: 'warning', text: `Showing offline reference for ${localMatch.name} (Live search: ${err.message})` });
      } else {
        setStatusMessage({ type: 'error', text: err.message });
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper to format formulas with subscript numbers (e.g. C6H5Na3O7)
  const renderFormulaSubscripts = (formulaStr) => {
    if (!formulaStr) return '—';
    const parts = formulaStr.split(/(\d+)/);
    return parts.map((part, i) =>
      /^\d+$/.test(part) ? <sub key={i} style={{ fontSize: '0.7em', bottom: '-0.2em', position: 'relative' }}>{part}</sub> : part
    );
  };

  // Keyboard navigation for autocomplete list
  const handleKeyDown = (e) => {
    if (!isDropdownOpen || suggestions.length === 0) {
      if (e.key === 'Enter') executeSearch();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSugIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSugIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeSugIndex >= 0 && suggestions[activeSugIndex]) {
        const selected = suggestions[activeSugIndex];
        setSearchTerm(selected);
        executeSearch(selected);
      } else {
        executeSearch();
      }
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8f9fa', color: '#212529', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Header */}
      <header style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #dee2e6', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#0d6efd', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
            ⚗️
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700' }}>Everyday Molecules</h1>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#6c757d' }}>Formula & Structure Explorer · PubChem PUG-REST</p>
          </div>
        </div>

        {/* GitHub Repository Button */}
        <a
          href="https://github.com/thschmid/molecular-formula-app"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 14px',
            backgroundColor: '#24292f',
            color: '#ffffff',
            borderRadius: '6px',
            textDecoration: 'none',
            fontSize: '0.85rem',
            fontWeight: '600'
          }}
        >
          <svg height="18" viewBox="0 0 16 16" width="18" fill="currentColor">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          GitHub
        </a>
      </header>

      {/* Main Container */}
      <main style={{ maxWidth: '1080px', margin: '0 auto', padding: '24px 16px' }}>
        {/* Search Bar with Autocomplete */}
        <div style={{ position: 'relative', marginBottom: '20px' }} ref={dropdownRef}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              placeholder="Search by common name (e.g. Hydrochloric Acid), IUPAC name, formula (e.g. HCl), or CID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              style={{
                flex: 1,
                padding: '14px 18px',
                fontSize: '1rem',
                border: '2px solid #ced4da',
                borderRadius: '8px',
                outline: 'none',
                boxShadow: '0 2px 4px rgba(0,0,0,0.03)'
              }}
            />
            <button
              onClick={() => executeSearch()}
              disabled={loading}
              style={{
                padding: '14px 24px',
                fontSize: '1rem',
                fontWeight: '600',
                backgroundColor: '#0d6efd',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>

          {/* Autocomplete Dropdown */}
          {isDropdownOpen && suggestions.length > 0 && (
            <ul
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: '110px',
                margin: '4px 0 0 0',
                padding: '6px 0',
                backgroundColor: '#ffffff',
                border: '1px solid #ced4da',
                borderRadius: '8px',
                boxShadow: '0 6px 16px rgba(0,0,0,0.1)',
                listStyle: 'none',
                zIndex: 100
              }}
            >
              {suggestions.map((item, idx) => (
                <li
                  key={idx}
                  onMouseDown={() => {
                    setSearchTerm(item);
                    executeSearch(item);
                  }}
                  style={{
                    padding: '10px 16px',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    backgroundColor: idx === activeSugIndex ? '#e9ecef' : 'transparent',
                    borderBottom: idx === suggestions.length - 1 ? 'none' : '1px solid #f1f3f5'
                  }}
                >
                  🔍 {item}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Quick-Pick Chips */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '24px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: '#6c757d', fontWeight: '600' }}>Quick Staples:</span>
          {CURATED_MOLECULES.map((mol) => (
            <button
              key={mol.id}
              onClick={() => {
                setSearchTerm(mol.name);
                executeSearch(mol.name);
              }}
              style={{
                padding: '6px 12px',
                backgroundColor: currentRecord.cid === mol.cid ? '#0d6efd' : '#e9ecef',
                color: currentRecord.cid === mol.cid ? '#ffffff' : '#495057',
                border: 'none',
                borderRadius: '20px',
                fontSize: '0.85rem',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              {mol.name}
            </button>
          ))}
        </div>

        {/* Status / Alert Banner */}
        {statusMessage.text && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '8px',
              marginBottom: '20px',
              fontSize: '0.9rem',
              backgroundColor: statusMessage.type === 'error' ? '#f8d7da' : statusMessage.type === 'warning' ? '#fff3cd' : '#d1e7dd',
              color: statusMessage.type === 'error' ? '#842029' : statusMessage.type === 'warning' ? '#664d03' : '#0f5132'
            }}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Compound Detail Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          {/* Left Column: Properties */}
          <div style={{ backgroundColor: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #dee2e6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: '#0d6efd', letterSpacing: '0.5px' }}>
                {currentRecord.category}
              </span>
              <span style={{ fontSize: '0.8rem', backgroundColor: '#e9ecef', padding: '4px 8px', borderRadius: '4px', color: '#495057' }}>
                CID: {currentRecord.cid}
              </span>
            </div>

            <h2 style={{ fontSize: '1.8rem', margin: '4px 0 16px 0', fontWeight: '700' }}>{currentRecord.name}</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div style={{ backgroundColor: '#f8f9fa', padding: '12px 16px', borderRadius: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: '#6c757d', display: 'block', textTransform: 'uppercase' }}>Molecular Formula</span>
                <span style={{ fontSize: '1.4rem', fontWeight: '700', color: '#212529' }}>
                  {renderFormulaSubscripts(currentRecord.formula)}
                </span>
              </div>
              <div style={{ backgroundColor: '#f8f9fa', padding: '12px 16px', borderRadius: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: '#6c757d', display: 'block', textTransform: 'uppercase' }}>Molecular Weight</span>
                <span style={{ fontSize: '1.25rem', fontWeight: '700', color: '#212529' }}>{currentRecord.weight}</span>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '0.9rem', color: '#6c757d', textTransform: 'uppercase', marginBottom: '4px' }}>IUPAC Systematic Name</h3>
              <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: '500', color: '#212529', wordBreak: 'break-word' }}>
                {currentRecord.iupac}
              </p>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '0.9rem', color: '#6c757d', textTransform: 'uppercase', marginBottom: '4px' }}>Known Synonyms</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {currentRecord.synonyms?.map((syn, idx) => (
                  <span key={idx} style={{ fontSize: '0.8rem', backgroundColor: '#e9ecef', padding: '3px 8px', borderRadius: '4px' }}>
                    {syn}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '0.9rem', color: '#6c757d', textTransform: 'uppercase', marginBottom: '4px' }}>About & Applications</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.5', color: '#495057' }}>{currentRecord.notes}</p>
            </div>
          </div>

          {/* Right Column: 2D Chemical Structure */}
          <div style={{ backgroundColor: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #dee2e6', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ alignSelf: 'flex-start', margin: '0 0 16px 0', fontSize: '1.1rem', fontWeight: '700' }}>
              2D Chemical Structure
            </h3>

            <div style={{ width: '100%', height: '320px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fcfcfc', borderRadius: '8px', border: '1px dashed #ced4da', overflow: 'hidden' }}>
              {imageError ? (
                <div style={{ textAlign: 'center', padding: '16px', color: '#6c757d' }}>
                  <p>Structure depiction not available directly via image endpoint.</p>
                  <p style={{ fontSize: '0.85rem' }}>Formula: <strong>{currentRecord.formula}</strong></p>
                </div>
              ) : (
                <img
                  src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${currentRecord.cid}/PNG?image_size=large`}
                  alt={`Structure diagram of ${currentRecord.name}`}
                  onError={() => setImageError(true)}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              )}
            </div>

            <div style={{ alignSelf: 'flex-start', marginTop: '16px', fontSize: '0.8rem', color: '#6c757d' }}>
              <span>Diagram rendered via PubChem PUG-REST (Method A: <code>/compound/cid/{currentRecord.cid}/PNG</code>).</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
