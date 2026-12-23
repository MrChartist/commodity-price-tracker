/* ═══════════════════════════════════════════════════════════════════════╗
 *  COMMODITY PRICE TRACKER — Core Application Logic                     ║
 *  Author: Mr. Chartist                                                 ║
 *  Commodity table, duty rules, data fetching and the pricing engine.   ║
 *  The interface is in ui.js; animation helpers are in motion.js.       ║
 * ═══════════════════════════════════════════════════════════════════════╝ */

// ── SVG ICON SYSTEM (replaces emojis for premium look) ──
const SVG_ICONS = {
  ship: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h18l-2.5 6h-13z"/><path d="M5 14a3.5 3.5 0 0 1 7 0 3.5 3.5 0 0 1 7 0"/><path d="M12 7V4"/></svg>`,
  fuel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M2.5 21h13"/><path d="M4 10h10"/><path d="M14 13h2a1.5 1.5 0 0 1 1.5 1.5V17a1.75 1.75 0 0 0 3.5 0V9l-3.5-3.5"/></svg>`,
  atom: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1.4"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/></svg>`,
  gold: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3l3 6H2"/><path d="M13 3l-3 6h12"/><path d="M2 9l10 13L22 9"/></svg>`,
  silver: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v12M8 10l4-4 4 4M8 14l4 4 4-4"/></svg>`,
  crudeoil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M6 12h12"/><path d="M6 7h12"/><path d="M6 17h12"/><path d="M4 22h16"/></svg>`,
  brentcrude: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z"/><path d="M12 6v6l4 2"/><path d="M6 12h2M16 12h2M12 6v2M12 16v2"/></svg>`,
  naturalgas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12c-2-2.67-4-4-4-6a4 4 0 0 1 8 0c0 2-2 3.33-4 6z"/><path d="M12 21a8 8 0 0 0 8-8c0-4-4-6-8-10-4 4-8 6-8 10a8 8 0 0 0 8 8z"/></svg>`,
  copper: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/></svg>`,
  aluminium: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><path d="M4 20V10l8-8 8 8v10"/><path d="M9 20v-6h6v6"/></svg>`,
  zinc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M12 22V12"/><path d="M3.3 7L12 12l8.7-5"/></svg>`,
  nickel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`,
  lead: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M6 18h12"/><path d="M6 14h12"/><path d="M10 6h4"/></svg>`,
  platinum: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  palladium: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><rect x="8" y="8" width="8" height="8" rx="1.5"/></svg>`,
  wheat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V8"/><path d="M12 8c-3 0-5-2-5-5 3 0 5 2 5 5z"/><path d="M12 8c3 0 5-2 5-5-3 0-5 2-5 5z"/><path d="M12 15c-3 0-5-2-5-5 3 0 5 2 5 5z"/><path d="M12 15c3 0 5-2 5-5-3 0-5 2-5 5z"/></svg>`,
  corn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c3 0 5 4 5 10s-2 10-5 10-5-4-5-10 2-10 5-10z"/><path d="M12 2v20"/><path d="M7.5 8h9"/><path d="M7 12h10"/><path d="M7.5 16h9"/></svg>`,
  soybean: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="17" r="3"/><circle cx="12" cy="12" r="3"/><circle cx="17" cy="7" r="3"/></svg>`,
  soyoil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7s6.5 7.3 6.5 12a6.5 6.5 0 0 1-13 0c0-4.7 6.5-12 6.5-12z"/></svg>`,
  sugar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/><rect x="8.5" y="4" width="7" height="7" rx="1"/></svg>`,
  cotton: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 1 0-1.1-8.9 6 6 0 1 0-11.4 2A3.5 3.5 0 0 0 6.5 19h11z"/></svg>`,
  coffee: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>`,
  cocoa: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C8 2 5 7 5 12s3 10 7 10 7-5 7-10S16 2 12 2z"/><path d="M12 2v20"/></svg>`,
  tin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10l-1 4H8z"/><path d="M6 7h12v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z"/><path d="M9 12h6"/></svg>`,
  steel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7l4-3h12l4 3"/><path d="M2 7v4h20V7"/><path d="M2 11l4 9h12l4-9"/><path d="M9 11v9M15 11v9"/></svg>`,
  ironore: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 5-2.5 9h-9L5 8z"/><circle cx="12" cy="12" r="2.5"/></svg>`,
  lithium: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="14" height="10" rx="2"/><path d="M18 10h2v4h-2"/><path d="M8 10v4M11 12h-2M14 10v4"/></svg>`,
  cobalt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>`,
  rice: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c-2 3-2 6 0 9 2-3 2-6 0-9z"/><path d="M7 7c-1 3 0 6 3 8-1-3-1-6-3-8z"/><path d="M17 7c1 3 0 6-3 8 1-3 1-6 3-8z"/><path d="M5 21h14"/></svg>`,
  lumber: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="9" width="20" height="6" rx="1"/><circle cx="6" cy="12" r="1.5"/><path d="M3 9l3-4h14l-3 4"/></svg>`,
  citrus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/></svg>`,
  droplet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7s6.5 7.3 6.5 12a6.5 6.5 0 0 1-13 0c0-4.7 6.5-12 6.5-12z"/></svg>`,
  livestock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8c0-1 1-2 2-2s2 1 2 3M20 8c0-1-1-2-2-2s-2 1-2 3"/><path d="M5 9c-1 0-2 1-2 3M19 9c1 0 2 1 2 3"/><path d="M7 9h10v4a5 5 0 0 1-10 0z"/><path d="M10 17v3M14 17v3"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275z"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  ruler: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8L3 8"/><path d="M21 16L3 16"/><path d="M21 4v16"/><path d="M3 4v16"/><path d="M12 4v16"/></svg>`,
};

// ── COMMODITY CONFIGURATION ──
const COMMODITIES = {
  gold: {
    name: 'Gold',
    symbol: 'XAU/USD',
    icon: SVG_ICONS.gold,
    category: 'precious',
    categoryLabel: 'Precious Metal',
    accentColor: 'hsl(45, 93%, 47%)',
    geo: 'Central banks hold it as a reserve. It reacts to war risk, sanctions and real interest rates.',
    yahooSymbol: 'GC=F',
    exchange: 'COMEX',
    intlUnit: 'Troy Oz',
    indiaUnit: 'g',
    conversionDivisor: 31.1035,
    dutyRate: 0.15,
    dutyLabel: 'BCD 10% + AIDC 5% = 15%',
    showPurity: true,
    show10g: true,
    showKg: true,
    miniContracts: [
      { name: 'Gold Mini', lot: '100g', multiplier: 100 },
      { name: 'Gold Guinea', lot: '8g', multiplier: 8 },
      { name: 'Gold Petal', lot: '1g', multiplier: 1 },
    ],
  },
  silver: {
    name: 'Silver',
    symbol: 'XAG/USD',
    icon: SVG_ICONS.silver,
    category: 'precious',
    categoryLabel: 'Precious Metal',
    accentColor: 'hsl(210, 10%, 62%)',
    yahooSymbol: 'SI=F',
    exchange: 'COMEX',
    intlUnit: 'Troy Oz',
    indiaUnit: 'g',
    conversionDivisor: 31.1035,
    dutyRate: 0.15,
    dutyLabel: 'BCD 10% + AIDC 5% = 15%',
    showPurity: true,
    show10g: true,
    showKg: true,
    purityLabels: [
      { label: '999 Fine', ratio: 1.0 },
      { label: '925 Sterling', ratio: 0.925 },
      { label: '900 Coin', ratio: 0.90 },
    ],
    miniContracts: [
      { name: 'Silver (30 kg)', lot: '30kg', multiplier: 30000 },
      { name: 'Silver Mini', lot: '5kg', multiplier: 5000 },
      { name: 'Silver Micro', lot: '1kg', multiplier: 1000 },
    ],
  },
  crudeoil: {
    name: 'Crude Oil (WTI)',
    symbol: 'WTI',
    icon: SVG_ICONS.crudeoil,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(20, 80%, 45%)',
    geo: 'The US benchmark. Follows shale output, strategic reserve moves and sanctions on other producers.',
    yahooSymbol: 'CL=F',
    exchange: 'NYMEX',
    intlUnit: 'Barrel',
    indiaUnit: 'barrel',
    conversionDivisor: 1,
    dutyRate: 0.0,
    dutyLabel: 'BCD Re 1/tonne ≈ 0%',
    showPurity: false,
    show10g: false,
  },
  brentcrude: {
    name: 'Brent Crude',
    keywords: 'oil',
    symbol: 'BRENT',
    icon: SVG_ICONS.brentcrude,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(30, 85%, 42%)',
    geo: 'The global oil benchmark and a close guide to India’s import bill. Reacts to trouble in Hormuz and the Red Sea.',
    yahooSymbol: 'BZ=F',
    exchange: 'ICE',
    intlUnit: 'Barrel',
    indiaUnit: 'barrel',
    conversionDivisor: 1,
    dutyRate: 0.0,
    dutyLabel: 'BCD Re 1/tonne ≈ 0%',
    showPurity: false,
    show10g: false,
  },
  naturalgas: {
    name: 'Natural Gas',
    symbol: 'NG',
    icon: SVG_ICONS.naturalgas,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(200, 70%, 50%)',
    geo: 'US supply that feeds LNG exports to Europe and Asia.',
    yahooSymbol: 'NG=F',
    exchange: 'NYMEX',
    intlUnit: 'MMBtu',
    indiaUnit: 'MMBtu',
    conversionDivisor: 1,
    dutyRate: 0.0275,
    dutyLabel: 'BCD 2.5% + SWS = 2.75%',
    showPurity: false,
    show10g: false,
  },
  lng: {
    name: 'LNG (Asia, JKM)',
    keywords: 'gas liquefied',
    symbol: 'JKM',
    icon: SVG_ICONS.ship,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(190, 75%, 42%)',
    geo: 'The spot price Asian buyers, including India, pay for cargoes. Sensitive to Hormuz and Qatari supply.',
    yahooSymbol: 'JKM=F', // LNG Japan/Korea Marker (Platts): daily settlement only
    exchange: 'NYMEX',
    intlUnit: 'MMBtu',
    indiaUnit: 'MMBtu',
    conversionDivisor: 1,
    dutyRate: 0.0275,
    dutyLabel: 'BCD 2.5% + SWS = 2.75%',
    showPurity: false,
    show10g: false,
  },
  ttfgas: {
    name: 'Natural Gas (Europe, TTF)',
    keywords: 'dutch',
    symbol: 'TTF',
    icon: SVG_ICONS.naturalgas,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(225, 60%, 55%)',
    geo: 'Europe’s gas benchmark. Pipeline cuts there pull LNG cargoes away from Asia.',
    yahooSymbol: 'TTF=F',
    exchange: 'NYMEX',
    intlUnit: 'MWh',
    indiaUnit: 'MMBtu',
    // TTF=F quotes EUR per MWh (converted to USD first); 1 MWh = 3.412142 MMBtu
    conversionDivisor: 3.412142,
    dutyRate: 0.0275,
    dutyLabel: 'BCD 2.5% + SWS = 2.75% (as LNG)',
    note: 'European benchmark, quoted in euros per MWh. India does not import pipeline gas from Europe; the rupee figure is a comparison with LNG.',
    showPurity: false,
    show10g: false,
  },
  petrol: {
    name: 'Petrol (RBOB)',
    keywords: 'gasoline fuel oil',
    symbol: 'RB',
    icon: SVG_ICONS.fuel,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(350, 70%, 52%)',
    yahooSymbol: 'RB=F',
    exchange: 'NYMEX',
    intlUnit: 'US gallon',
    indiaUnit: 'litre',
    conversionDivisor: 3.785412,
    dutyRate: 0.0275,
    // Per-litre levies on imports, PPAC rate table read on 2026-12-23: 1.40 CVD + 3.00 SAD + 2.50 AIDC + 5.00 road cess
    dutySpecific: 11.90,
    dutyLabel: 'BCD 2.5% + SWS + ₹11.90/litre levies',
    note: 'US wholesale petrol before dealer commission and state VAT, so it is not the pump price. Per-litre levies change often; checked against PPAC on 2026-12-23.',
    showPurity: false,
    show10g: false,
  },
  diesel: {
    name: 'Diesel (ULSD)',
    keywords: 'heating oil gasoil fuel',
    symbol: 'HO',
    icon: SVG_ICONS.fuel,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(35, 80%, 45%)',
    geo: 'Freight and farm fuel. Refinery outages and Russian export limits show up here.',
    yahooSymbol: 'HO=F',
    exchange: 'NYMEX',
    intlUnit: 'US gallon',
    indiaUnit: 'litre',
    conversionDivisor: 3.785412,
    dutyRate: 0.0275,
    // PPAC rate table read on 2026-12-23: 1.80 CVD + 4.00 AIDC + 2.00 road cess
    dutySpecific: 7.80,
    dutyLabel: 'BCD 2.5% + SWS + ₹7.80/litre levies',
    note: 'US wholesale diesel before dealer commission and state VAT, so it is not the pump price. Per-litre levies change often; checked against PPAC on 2026-12-23.',
    showPurity: false,
    show10g: false,
  },
  coal: {
    name: 'Thermal Coal (Newcastle)',
    symbol: 'NEWC',
    icon: SVG_ICONS.ironore,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(230, 10%, 42%)',
    geo: 'Asia’s power-station fuel. Demand rises when gas is scarce.',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 161.05, // USD/tonne
    indicativeAsOf: '2026-12-22',
    indicativeSource: 'Trading Economics (Newcastle)',
    intlUnit: 'Metric Ton',
    indiaUnit: 'tonne',
    conversionDivisor: 1,
    dutyRate: 0.0275,
    dutyLabel: 'BCD 1% + AIDC 1.5% + SWS ≈ 2.75% (needs verification)',
    showPurity: false,
    show10g: false,
  },
  uranium: {
    name: 'Uranium (U3O8)',
    keywords: 'nuclear',
    symbol: 'U3O8',
    icon: SVG_ICONS.atom,
    category: 'energy',
    categoryLabel: 'Energy',
    accentColor: 'hsl(95, 50%, 42%)',
    geo: 'Reactor fuel. Mining and enrichment sit in a few countries, led by Kazakhstan and Russia.',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 89.93, // USD/lb
    indicativeAsOf: '2026-12-23',
    indicativeSource: 'metalcharts.org (UxC futures)',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    noLanded: { text: 'Government imports only', tag: 'DAE' },
    dutyLabel: 'Imported only by the government (DAE)',
    note: 'Uranium is a controlled material in India and is imported only through the Department of Atomic Energy, so no landed price is computed.',
    showPurity: false,
    show10g: false,
  },
  copper: {
    name: 'Copper',
    symbol: 'HG',
    icon: SVG_ICONS.copper,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(15, 75%, 50%)',
    geo: 'A guide to industrial demand. Mine supply leans on Chile and Peru; refining on China.',
    yahooSymbol: 'HG=F',
    exchange: 'COMEX',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    dutyRate: 0.055,
    dutyLabel: 'BCD 5% + SWS = 5.5%',
    showPurity: false,
    show10g: false,
  },
  aluminium: {
    name: 'Aluminium',
    keywords: 'aluminum',
    symbol: 'ALI',
    icon: SVG_ICONS.aluminium,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(200, 15%, 55%)',
    geo: 'Power-hungry to make and often the subject of tariffs and sanctions.',
    yahooSymbol: 'ALI=F',
    exchange: 'CME',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.0825,
    dutyLabel: 'BCD 7.5% + SWS = 8.25%',
    showPurity: false,
    show10g: false,
  },
  zinc: {
    name: 'Zinc',
    symbol: 'ZNC',
    icon: SVG_ICONS.zinc,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(180, 25%, 50%)',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 3558, // USD/tonne
    indicativeAsOf: '2026-12-22',
    indicativeSource: 'LME 3-month official price, via Westmetall',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.055,
    dutyLabel: 'BCD 5% + SWS = 5.5%',
    showPurity: false,
    show10g: false,
  },
  nickel: {
    name: 'Nickel',
    keywords: 'battery ev',
    symbol: 'NI',
    icon: SVG_ICONS.nickel,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(150, 20%, 50%)',
    geo: 'Indonesia dominates supply, so its export policy moves the price.',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 14970, // USD/tonne
    indicativeAsOf: '2026-12-22',
    indicativeSource: 'LME 3-month official price, via Westmetall',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.0,
    dutyLabel: 'Duty Free (0%)',
    showPurity: false,
    show10g: false,
  },
  lead: {
    name: 'Lead',
    symbol: 'PB',
    icon: SVG_ICONS.lead,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(220, 15%, 45%)',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 1873, // USD/tonne
    indicativeAsOf: '2026-12-22',
    indicativeSource: 'LME 3-month official price, via Westmetall',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.055,
    dutyLabel: 'BCD 5% + SWS = 5.5%',
    showPurity: false,
    show10g: false,
  },
  tin: {
    name: 'Tin',
    symbol: 'SN',
    icon: SVG_ICONS.tin,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(210, 12%, 58%)',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 41255, // USD/tonne
    indicativeAsOf: '2026-12-22',
    indicativeSource: 'LME 3-month official price, via Westmetall',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.0,
    dutyLabel: 'BCD Free (critical mineral) = 0%',
    showPurity: false,
    show10g: false,
  },
  steel: {
    name: 'Steel (HRC)',
    symbol: 'HRC',
    icon: SVG_ICONS.steel,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(215, 14%, 48%)',
    yahooSymbol: 'HRC=F',
    exchange: 'CME',
    intlUnit: 'Short Ton',
    indiaUnit: 'tonne',
    // HRC=F quotes USD per US short ton (907.185 kg); 1 short ton = 0.907185 t
    conversionDivisor: 0.907185,
    dutyRate: 0.1975,
    dutyLabel: 'BCD 7.5% + SWS + safeguard ≈ 19.75%',
    note: 'HRC=F is US Midwest domestic hot-rolled coil — trades well above global/India ex-mill levels.',
    secondaryUnit: { label: 'kg', multiplier: 0.001 },
    showPurity: false,
    show10g: false,
  },
  ironore: {
    name: 'Iron Ore',
    symbol: 'IORE',
    icon: SVG_ICONS.ironore,
    category: 'industrial',
    categoryLabel: 'Industrial Metal',
    accentColor: 'hsl(18, 55%, 42%)',
    yahooSymbol: 'TIO=F', // 62% Fe CFR China: daily settlement only
    exchange: 'COMEX',
    intlUnit: 'Dry Metric Ton',
    indiaUnit: 'tonne',
    conversionDivisor: 1,
    dutyRate: 0.0275,
    dutyLabel: 'BCD 2.5% + SWS = 2.75%',
    secondaryUnit: { label: 'kg', multiplier: 0.001 },
    showPurity: false,
    show10g: false,
  },
  lithium: {
    name: 'Lithium (Carbonate)',
    keywords: 'battery ev',
    symbol: 'Li2CO3',
    icon: SVG_ICONS.lithium,
    category: 'industrial',
    categoryLabel: 'Battery Metal',
    accentColor: 'hsl(150, 45%, 45%)',
    geo: 'Battery metal. Most of the refining is in China.',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 13400, // USD/tonne: about CNY 90,000/tonne converted at 6.71 CNY per USD
    indicativeAsOf: '2026-12-17',
    indicativeSource: 'SMM China battery-grade price (about CNY 90,000/tonne), converted',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.0,
    dutyLabel: 'BCD Free (critical mineral) = 0%',
    showPurity: false,
    show10g: false,
  },
  cobalt: {
    name: 'Cobalt',
    keywords: 'battery ev',
    symbol: 'CO',
    icon: SVG_ICONS.cobalt,
    category: 'industrial',
    categoryLabel: 'Battery Metal',
    accentColor: 'hsl(220, 55%, 55%)',
    geo: 'Battery metal mined mainly in DR Congo and refined mainly in China.',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 49585, // USD/tonne
    indicativeAsOf: '2026-12-22',
    indicativeSource: 'Trading Economics',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.0,
    dutyLabel: 'BCD Free (critical mineral) = 0%',
    showPurity: false,
    show10g: false,
  },
  platinum: {
    name: 'Platinum',
    symbol: 'XPT/USD',
    icon: SVG_ICONS.platinum,
    category: 'precious',
    categoryLabel: 'Precious Metal',
    accentColor: 'hsl(200, 8%, 65%)',
    geo: 'Mined mostly in South Africa.',
    yahooSymbol: 'PL=F',
    exchange: 'NYMEX',
    intlUnit: 'Troy Oz',
    indiaUnit: 'g',
    conversionDivisor: 31.1035,
    dutyRate: 0.154,
    dutyLabel: 'BCD 10% + AIDC 5.4% = 15.4%',
    showPurity: false,
    show10g: true,
  },
  palladium: {
    name: 'Palladium',
    symbol: 'XPD/USD',
    icon: SVG_ICONS.palladium,
    category: 'precious',
    categoryLabel: 'Precious Metal',
    accentColor: 'hsl(220, 12%, 60%)',
    geo: 'Russia and South Africa supply most mine output.',
    yahooSymbol: 'PA=F',
    exchange: 'NYMEX',
    intlUnit: 'Troy Oz',
    indiaUnit: 'g',
    conversionDivisor: 31.1035,
    dutyRate: 0.154,
    dutyLabel: 'HS 7110 ~15.4%',
    showPurity: false,
    show10g: true,
  },
  wheat: {
    name: 'Wheat',
    keywords: 'gehu gehun',
    symbol: 'ZW',
    icon: SVG_ICONS.wheat,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(42, 75%, 45%)',
    geo: 'Black Sea exports and food-security policy drive it.',
    yahooSymbol: 'ZW=F',
    exchange: 'CBOT',
    intlUnit: 'Bushel',
    indiaUnit: 'quintal',
    conversionDivisor: 0.272155, // 1 bushel (60 lb) = 0.272155 quintal
    dutyRate: 0.44,
    dutyLabel: 'BCD 40% + SWS = 44%',
    secondaryUnit: { label: 'kg', multiplier: 0.01 },
    showPurity: false,
    show10g: false,
  },
  corn: {
    name: 'Corn (Maize)',
    keywords: 'makka',
    symbol: 'ZC',
    icon: SVG_ICONS.corn,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(50, 85%, 45%)',
    yahooSymbol: 'ZC=F',
    exchange: 'CBOT',
    intlUnit: 'Bushel',
    indiaUnit: 'quintal',
    conversionDivisor: 0.254012, // 1 bushel (56 lb) = 0.254012 quintal
    dutyRate: 0.50,
    dutyLabel: 'BCD 50% (TRQ 15%)',
    secondaryUnit: { label: 'kg', multiplier: 0.01 },
    showPurity: false,
    show10g: false,
  },
  soybean: {
    name: 'Soybean',
    symbol: 'ZS',
    icon: SVG_ICONS.soybean,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(80, 45%, 42%)',
    yahooSymbol: 'ZS=F',
    exchange: 'CBOT',
    intlUnit: 'Bushel',
    indiaUnit: 'quintal',
    conversionDivisor: 0.272155, // 1 bushel (60 lb) = 0.272155 quintal
    dutyRate: 0.30,
    dutyLabel: 'BCD ~30% (indicative)',
    secondaryUnit: { label: 'kg', multiplier: 0.01 },
    showPurity: false,
    show10g: false,
  },
  soybeanoil: {
    name: 'Soybean Oil',
    symbol: 'ZL',
    icon: SVG_ICONS.soyoil,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(60, 60%, 40%)',
    yahooSymbol: 'ZL=F',
    exchange: 'CBOT',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    // Crude edible oils: BCD cut from 10% to 5% with effect from Sep 24, 2026 (effective duty 16.5% -> 11%)
    dutyRate: 0.11,
    dutyLabel: 'BCD 5% + AIDC 5% + SWS = 11%',
    secondaryUnit: { label: '10 kg', multiplier: 10 },
    showPurity: false,
    show10g: false,
  },
  sugar: {
    name: 'Sugar',
    keywords: 'cheeni',
    symbol: 'SB',
    icon: SVG_ICONS.sugar,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(330, 35%, 60%)',
    yahooSymbol: 'SB=F',
    exchange: 'ICE',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    dutyRate: 1.00,
    dutyLabel: 'BCD 100%',
    secondaryUnit: { label: 'quintal', multiplier: 100 },
    showPurity: false,
    show10g: false,
  },
  cotton: {
    name: 'Cotton',
    keywords: 'kapas',
    symbol: 'CT',
    icon: SVG_ICONS.cotton,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(200, 20%, 70%)',
    yahooSymbol: 'CT=F',
    exchange: 'ICE',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    // Exempt from Jun 1, 2026; Notification 35/2026-Customs (Oct 30, 2026) extended the end date to Dec 31, 2026.
    dutySchedule: [
      { until: '2026-12-31', rate: 0.0, label: 'Duty-free till Dec 31, 2026' },
      { until: null, rate: 0.11, label: 'BCD 5% + AIDC 5% + SWS = 11%' },
    ],
    dutyRate: 0.0,
    dutyLabel: 'Duty-free till Dec 31, 2026',
    secondaryUnit: { label: 'candy (356 kg)', multiplier: 356 },
    showPurity: false,
    show10g: false,
  },
  coffee: {
    name: 'Coffee',
    symbol: 'KC',
    icon: SVG_ICONS.coffee,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(25, 50%, 35%)',
    yahooSymbol: 'KC=F',
    exchange: 'ICE',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    dutyRate: 1.00,
    dutyLabel: 'BCD 100%',
    showPurity: false,
    show10g: false,
  },
  cocoa: {
    name: 'Cocoa',
    symbol: 'CC',
    icon: SVG_ICONS.cocoa,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(18, 45%, 38%)',
    yahooSymbol: 'CC=F',
    exchange: 'ICE',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.33,
    dutyLabel: 'BCD 30% + SWS = 33%',
    showPurity: false,
    show10g: false,
  },
  rice: {
    name: 'Rice (Rough)',
    symbol: 'ZR',
    icon: SVG_ICONS.rice,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(45, 30%, 70%)',
    yahooSymbol: 'ZR=F',
    exchange: 'CBOT',
    intlUnit: 'Cwt',
    indiaUnit: 'quintal',
    // ZR=F quotes USD per cwt (100 lb = 45.3592 kg); 1 quintal (100 kg) = 2.2046 cwt
    conversionDivisor: 0.453592,
    dutyRate: 0.70,
    dutyLabel: 'BCD 70% (non-basmati)',
    secondaryUnit: { label: 'kg', multiplier: 0.01 },
    showPurity: false,
    show10g: false,
  },
  soybeanmeal: {
    name: 'Soybean Meal',
    symbol: 'ZM',
    icon: SVG_ICONS.soybean,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(35, 40%, 45%)',
    yahooSymbol: 'ZM=F',
    exchange: 'CBOT',
    intlUnit: 'Short Ton',
    indiaUnit: 'quintal',
    // ZM=F quotes USD per US short ton (907.185 kg); 1 quintal = 0.0907185 short ton
    conversionDivisor: 9.07185,
    dutyRate: 0.165,
    dutyLabel: 'BCD 15% + SWS = 16.5%',
    secondaryUnit: { label: 'kg', multiplier: 0.01 },
    showPurity: false,
    show10g: false,
  },
  orangejuice: {
    name: 'Orange Juice',
    symbol: 'OJ',
    icon: SVG_ICONS.citrus,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(28, 90%, 52%)',
    yahooSymbol: 'OJ=F',
    exchange: 'ICE',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    dutyRate: 0.33,
    dutyLabel: 'BCD 30% + SWS = 33%',
    showPurity: false,
    show10g: false,
  },
  lumber: {
    name: 'Lumber',
    symbol: 'LBR',
    icon: SVG_ICONS.lumber,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(28, 45%, 42%)',
    yahooSymbol: 'LBR=F',
    exchange: 'CME',
    intlUnit: '1000 bd ft',
    indiaUnit: 'cu ft',
    // LBR=F quotes USD per 1,000 board feet; 1,000 bd ft = 1000/12 = 83.333 cu ft
    conversionDivisor: 83.3333,
    dutyRate: 0.11,
    dutyLabel: 'BCD 10% + SWS = 11% (sawn wood)',
    showPurity: false,
    show10g: false,
  },
  canola: {
    name: 'Canola Oil',
    keywords: 'mustard rapeseed',
    symbol: 'RS',
    icon: SVG_ICONS.droplet,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(48, 80%, 48%)',
    yahooSymbol: null,
    indicative: true,
    indicativePrice: 1150, // USD/tonne — crude canola/rapeseed oil (RS=F seed feed unusable via Yahoo)
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    dutyRate: 0.275,
    dutyLabel: 'BCD 20% + AIDC + SWS = 27.5%',
    secondaryUnit: { label: '10 kg', multiplier: 10 },
    showPurity: false,
    show10g: false,
  },
  palm: {
    name: 'Palm Oil (CPO)',
    symbol: 'CPO',
    icon: SVG_ICONS.droplet,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(15, 70%, 48%)',
    geo: 'India is a leading buyer. Indonesian and Malaysian export policy sets the tone.',
    yahooSymbol: 'CPO=F', // USD Malaysian Crude Palm Oil Calendar: daily settlement only
    exchange: 'CME',
    intlUnit: 'Metric Ton',
    indiaUnit: 'kg',
    conversionDivisor: 1000,
    // Crude edible oils: BCD cut from 10% to 5% with effect from Sep 24, 2026 (effective duty 16.5% -> 11%)
    dutyRate: 0.11,
    dutyLabel: 'BCD 5% + AIDC 5% + SWS = 11%',
    secondaryUnit: { label: '10 kg', multiplier: 10 },
    showPurity: false,
    show10g: false,
  },
  leanhogs: {
    name: 'Lean Hogs (Pork)',
    symbol: 'HE',
    icon: SVG_ICONS.livestock,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(345, 50%, 60%)',
    yahooSymbol: 'HE=F',
    exchange: 'CME',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    dutyRate: 0.33,
    dutyLabel: 'BCD 30% + SWS = 33%',
    note: 'CME lean-hog futures track live-weight hogs, not retail pork cuts.',
    showPurity: false,
    show10g: false,
  },
  urea: {
    name: 'Urea (Fertiliser)',
    keywords: 'fertilizer nitrogen',
    symbol: 'UREA',
    icon: SVG_ICONS.sugar,
    category: 'agri',
    categoryLabel: 'Fertiliser',
    accentColor: 'hsl(165, 50%, 40%)',
    geo: 'Made from gas. Gulf supply and Chinese export curbs matter to Indian farming.',
    yahooSymbol: 'UFV=F', // Urea (Granular) FOB US Gulf: daily settlement only
    exchange: 'CBOT',
    intlUnit: 'Short Ton',
    indiaUnit: 'tonne',
    conversionDivisor: 0.907185,
    dutyRate: 0.055,
    dutyLabel: 'BCD 5% + SWS = 5.5% (needs verification)',
    note: 'US Gulf price. India imports urea through the government and sells it at a subsidised price, so farmers do not pay this figure.',
    showPurity: false,
    show10g: false,
  },
  livecattle: {
    name: 'Live Cattle',
    symbol: 'LE',
    icon: SVG_ICONS.livestock,
    category: 'agri',
    categoryLabel: 'Agri Commodity',
    accentColor: 'hsl(0, 0%, 45%)',
    yahooSymbol: 'LE=F',
    exchange: 'CME',
    intlUnit: 'Pound',
    indiaUnit: 'kg',
    conversionDivisor: 0.453592,
    noLanded: { text: 'Import prohibited', tag: 'DGFT' },
    dutyLabel: 'Import prohibited (DGFT)',
    note: 'Beef/live cattle import is prohibited in India (DGFT) — no landed price is computed.',
    showPurity: false,
    show10g: false,
  },
};

// ── MARKET GAUGES (context only, never used in a landed price) ──
const GAUGES = [
  { label: 'Dollar index', yahooSymbol: 'DX-Y.NYB', decimals: 2 },
  { label: 'US 10-year yield', yahooSymbol: '^TNX', decimals: 2, suffix: '%' },
  { label: 'VIX', yahooSymbol: '^VIX', decimals: 2 },
];

// ── STATE ──
const CATEGORIES = ['all', 'geo', 'precious', 'industrial', 'energy', 'agri', 'watchlist'];
const SORTS = ['default', 'az', 'gainers', 'losers', 'week', 'month', 'year', 'duty'];
const VIEWS = ['cards', 'table', 'map'];
const PRICE_CACHE_KEY = 'cpt_prices_v1';
const WATCH_KEY = 'cpt_watchlist_v1';
const THEME_KEY = 'commodity-theme';
const PRICE_STALE_MS = 20 * 60 * 1000; // snapshots refresh ~5 min (GitHub schedules can lag); older than 20 min is flagged stale
const POLL_INTERVAL_MS = 60000;
const POLL_RETRY_MS = 30000;
const SITE_URL = 'https://commodity.mrchartist.com/';

let state = {
  usdInr: null,
  usdInrChange: null,
  usdInrChangePct: null,
  fxRates: null,      // { INR: 88.1, CAD: 1.36, ... } per 1 USD
  fxFresh: false,     // true once USD/INR was fetched live in this session
  prices: {},         // { gold: { price, change, changePct, ts, isApprox?, isSpotBackup? } }
  lastUpdate: null,   // Date of the data currently shown (may be from cache)
  lastSuccess: null,  // epoch ms of the last successful live fetch
  fromCache: false,   // showing persisted prices until the first live refresh lands
  isLoading: true,
  refreshing: false,
  failedCycles: 0,    // consecutive fully failed refresh cycles
  notRefreshed: [],   // keys that did not refresh in the latest cycle
  nextPollAt: null,
  errors: {},
  activeCategory: 'all',
  searchQuery: '',
  sortBy: 'default',
  watchlist: [],
  noSnapshot: false,  // true when the published price snapshot could not be loaded this cycle
  gauges: {},         // { '^VIX': { price, changePct } }
  view: 'cards',
  oi: null,           // { reportDate, items: { 'GC=F': { oi, prevOi, mmNet, date } } } from CFTC (weekly)
};

const $ = id => document.getElementById(id);
const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode / quota */ } },
};

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

const isNum = v => typeof v === 'number' && Number.isFinite(v);

// ── THEME (system preference on first load; explicit choice persists) ──
function systemTheme() {
  return window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}
function syncThemeColor(theme) {
  let m = document.querySelector('meta[name="theme-color"][data-runtime]');
  if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; m.setAttribute('data-runtime', ''); document.head.appendChild(m); }
  m.content = theme === 'light' ? '#F2F2F7' : '#000000';
}
// Apply immediately (script sits at the end of <body>) to avoid a theme flash.
document.documentElement.setAttribute('data-theme', store.get(THEME_KEY) || systemTheme());
syncThemeColor(currentTheme());

// Convert a foreign-currency amount to USD using the live FX rate map.
function toUsd(amount, currency) {
  const raw = currency || 'USD';
  if (raw === 'GBp') return state.fxRates && state.fxRates.GBP ? amount / 100 / state.fxRates.GBP : null; // pence
  const cur = raw.toUpperCase();
  if (cur === 'USD') return amount;
  if (cur === 'USX' || cur === 'USDX') return amount / 100;          // US cents
  if (cur === 'GBX' || cur === 'GBP_PENCE') return amount / 100;
  const rate = state.fxRates && state.fxRates[cur];
  return rate ? amount / rate : null; // unknown currency: unavailable, never a wrong number
}

// ── PRICE PERSISTENCE CACHE ──
function savePriceCache() {
  store.set(PRICE_CACHE_KEY, JSON.stringify({
    ts: Date.now(),
    prices: state.prices,
    usdInr: state.usdInr,
    usdInrChange: state.usdInrChange,
    usdInrChangePct: state.usdInrChangePct,
    fxRates: state.fxRates,
    gauges: state.gauges,
  }));
}

function hydrateFromCache() {
  try {
    const raw = store.get(PRICE_CACHE_KEY);
    if (!raw) return false;
    const c = JSON.parse(raw);
    if (!c || !c.prices || typeof c.prices !== 'object') return false;
    const clean = {};
    for (const key of Object.keys(c.prices)) {
      const p = c.prices[key];
      if (!COMMODITIES[key] || !p || !isNum(p.price)) continue;
      clean[key] = {
        price: p.price,
        change: isNum(p.change) ? p.change : 0,
        changePct: isNum(p.changePct) ? p.changePct : 0,
        ts: isNum(p.ts) ? p.ts : (c.ts || 0),
        isApprox: !!p.isApprox,
        isSpotBackup: !!p.isSpotBackup,
        isSpot: !!p.isSpot,
        roll: !!p.roll,
        settled: isNum(p.settled) ? p.settled : null,
        volume: isNum(p.volume) ? p.volume : null,
        prevVolume: isNum(p.prevVolume) ? p.prevVolume : null,
      };
    }
    if (!Object.keys(clean).length || !isNum(c.usdInr)) return false;
    state.prices = clean;
    state.usdInr = c.usdInr;
    state.usdInrChange = isNum(c.usdInrChange) ? c.usdInrChange : null;
    state.usdInrChangePct = isNum(c.usdInrChangePct) ? c.usdInrChangePct : null;
    state.fxRates = c.fxRates && typeof c.fxRates === 'object' ? c.fxRates : null;
    state.gauges = c.gauges && typeof c.gauges === 'object' ? c.gauges : {};
    state.lastUpdate = c.ts ? new Date(c.ts) : null;
    state.fromCache = true;
    state.isLoading = false;
    return true;
  } catch (e) { return false; }
}

// ── NETWORK ──
// Live data comes from a static snapshot (prices.json) that a scheduled GitHub Action
// publishes (Yahoo has no CORS headers, so browsers cannot call it directly).
const DATA_BASE = (window.CPT_CONFIG && window.CPT_CONFIG.dataBase) || '';
const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const dataSources = () => (IS_LOCAL ? ['data', DATA_BASE] : [DATA_BASE, 'data']).filter(Boolean);

// Per-cycle snapshot: { ts, quotes, spot, fxRates } or null if unavailable.
let batch = null;

async function fetchBatch() {
  if (!/^https?:$/.test(location.protocol)) return null;
  const bucket = Math.floor(Date.now() / 60000); // bypass CDN edge cache at most once a minute
  for (const base of dataSources()) {
    try {
      const resp = await fetch(`${base}/prices.json?t=${bucket}`, { signal: AbortSignal.timeout(10000), cache: 'no-store' });
      if (!resp.ok) continue;
      const data = await resp.json();
      if (data && data.quotes && Object.keys(data.quotes).length && isNum(data.ts)) return data;
    } catch (e) { /* try next source */ }
  }
  return null;
}

async function fetchYahooQuote(symbol) {
  if (batch) {
    const q = batch.quotes[symbol];
    if (!q || !isNum(q.price)) return null;
    const price = toUsd(q.price, q.currency);
    if (!isNum(price) || price <= 0) return null;
    const prevUsd = isNum(q.prev) && q.prev > 0 ? toUsd(q.prev, q.currency) : null;
    const hasPrev = isNum(prevUsd) && prevUsd > 0;
    const roll = !!q.roll;
    const change = hasPrev && !roll ? price - prevUsd : 0;
    return { price, change, roll, changePct: hasPrev && !roll ? (change / prevUsd) * 100 : 0, volume: isNum(q.volume) ? q.volume : null, prevVolume: isNum(q.prevVolume) ? q.prevVolume : null, settled: q.eod && isNum(q.marketTime) ? q.marketTime * 1000 : null };
  }
  return null; // no snapshot available: quote stays on its cached value
}

async function fetchWithFallbacks(primarySymbol, fallbackSymbols = []) {
  for (const sym of [primarySymbol, ...fallbackSymbols]) {
    const result = await fetchYahooQuote(sym);
    if (result) return result;
  }
  return null;
}

async function fetchUsdInr() {
  // Live rate first (Yahoo, via the published snapshot). open.er-api.com updates only once a day.
  const live = batch?.quotes?.['USDINR=X'];
  if (live && isNum(live.price) && live.price > 0) {
    const change = isNum(live.prev) && live.prev > 0 ? live.price - live.prev : null;
    return { rate: live.price, rates: batch.fxRates || undefined, change, changePct: change != null ? (change / live.prev) * 100 : null, source: 'Yahoo Finance (live)' };
  }
  try {
    const resp = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(6000) });
    if (resp.ok) {
      const data = await resp.json();
      if (isNum(data?.rates?.INR) && data.rates.INR > 0) {
        return { rate: data.rates.INR, rates: data.rates, source: 'ExchangeRate API' };
      }
    }
  } catch (e) {
    console.warn('ExchangeRate API failed:', e.message);
  }
  const yahoo = await fetchYahooQuote('USDINR=X');
  if (yahoo) return { rate: yahoo.price, change: yahoo.change, changePct: yahoo.changePct, source: 'Yahoo Finance' };
  return null;
}

// Spot backup: gold-api.com (CORS-enabled, no proxy). Spot only, no change data.
const GOLD_API_SYMBOLS = { gold: 'XAU', silver: 'XAG', platinum: 'XPT', palladium: 'XPD' };

async function fetchGoldApiSpot(commodityKey) {
  const sym = GOLD_API_SYMBOLS[commodityKey];
  if (!sym) return null;
  try {
    const resp = await fetch(`https://api.gold-api.com/price/${sym}`, { signal: AbortSignal.timeout(6000) });
    if (!resp.ok) return null;
    const data = await resp.json();
    if (isNum(data?.price) && data.price > 0) return { price: data.price, change: 0, changePct: 0, isSpotBackup: true };
  } catch (e) {
    console.warn(`gold-api.com failed for ${sym}:`, e.message);
  }
  return null;
}

// Indicative levels (no free live feed): see `indicative: true` in COMMODITIES.
const INDICATIVE_AS_OF = '2026-06-12'; // for entries without their own indicativeAsOf
const indicativeAsOf = c => c.indicativeAsOf || INDICATIVE_AS_OF;

function getIndicativePrices(keys) {
  const result = {};
  for (const key of keys) {
    const p = COMMODITIES[key].indicativePrice;
    if (p != null) result[key] = { price: p, change: 0, changePct: 0, isApprox: true };
  }
  return result;
}

async function fetchAllPrices() {
  const keys = Object.keys(COMMODITIES);
  const yahooKeys = keys.filter(k => !COMMODITIES[k].indicative);
  const indicativeKeys = keys.filter(k => COMMODITIES[k].indicative);
  const now = Date.now();

  batch = await fetchBatch();
  state.noSnapshot = !batch;
  // Data time: when the snapshot was generated (not when we downloaded it), so
  // LIVE / STALE reflects the real age of the numbers.
  const dataTs = batch ? Math.min(batch.ts, now) : now;
  if (batch?.fxRates) state.fxRates = batch.fxRates; // needed before toUsd() for non-USD contracts

  const [fxRes, ...liveRes] = await Promise.allSettled([
    fetchUsdInr(),
    ...yahooKeys.map(async key => {
      const config = COMMODITIES[key];
      let data = await fetchWithFallbacks(config.yahooSymbol, config.yahooFallbacks || []);
      if (GOLD_API_SYMBOLS[key]) {
        // India's bullion price follows SPOT, not the futures curve. Use live spot for the
        // price and the COMEX/NYMEX futures only for the daily % change.
        const live = await fetchGoldApiSpot(key);
        const bs = batch?.spot?.[GOLD_API_SYMBOLS[key]];
        const spot = live || (bs && isNum(bs.price) ? { price: bs.price } : null);
        if (spot && data) {
          const pct = data.changePct;
          data = { price: spot.price, change: spot.price - spot.price / (1 + pct / 100), changePct: pct, isSpot: true, roll: data.roll, volume: data.volume, prevVolume: data.prevVolume };
        } else if (spot) {
          data = { price: spot.price, change: 0, changePct: 0, isSpotBackup: true };
        }
      }
      return [key, data];
    }),
  ]);

  if (batch) {
    for (const g of GAUGES) {
      const q = batch.quotes[g.yahooSymbol];
      if (q && isNum(q.price)) state.gauges[g.yahooSymbol] = { price: q.price, changePct: isNum(q.prev) && q.prev > 0 ? (q.price / q.prev - 1) * 100 : null };
    }
  }

  const fx = fxRes.status === 'fulfilled' ? fxRes.value : null;
  state.fxFresh = !!fx;
  if (fx) {
    state.usdInr = fx.rate;
    state.usdInrChange = isNum(fx.change) && fx.change !== 0 ? fx.change : null;
    state.usdInrChangePct = isNum(fx.changePct) && fx.changePct !== 0 ? fx.changePct : null;
    if (fx.rates) state.fxRates = fx.rates;
  }

  let freshLive = 0;
  const notRefreshed = [];
  liveRes.forEach((res, i) => {
    const key = yahooKeys[i];
    const data = res.status === 'fulfilled' && res.value ? res.value[1] : null;
    if (data) {
      state.prices[key] = { ...data, ts: data.isSpot || data.isSpotBackup ? now : dataTs };
      delete state.errors[key];
      freshLive++;
    } else {
      notRefreshed.push(key);
      if (!state.prices[key]) state.errors[key] = 'No data';
    }
  });

  const ind = getIndicativePrices(indicativeKeys);
  for (const key of indicativeKeys) {
    if (ind[key]) { state.prices[key] = { ...ind[key], ts: now }; delete state.errors[key]; }
    else if (!state.prices[key]) state.errors[key] = 'Unavailable';
  }

  state.notRefreshed = notRefreshed;
  // A cycle only counts as fresh if something live actually came back. Cached
  // values alone must never be reported as LIVE.
  if (freshLive > 0 && isNum(state.usdInr)) {
    state.fromCache = false;
    state.failedCycles = 0;
    state.lastSuccess = dataTs;
    state.lastUpdate = new Date(dataTs);
    savePriceCache();
  } else {
    state.failedCycles++;
  }
  state.isLoading = false;
}

// ── DUTY + CALCULATION ENGINE ──
function getDuty(config) {
  if (config.dutySchedule) {
    const today = new Date().toISOString().slice(0, 10);
    for (const entry of config.dutySchedule) {
      if (!entry.until || today <= entry.until) return { rate: entry.rate, label: entry.label, specific: 0 };
    }
  }
  return { rate: config.dutyRate || 0, label: config.dutyLabel, specific: config.dutySpecific || 0 };
}

// Goods value and duty in rupees per Indian unit. `over` lets the calculator try another FX rate or duty.
function costParts(key, over = {}) {
  const config = COMMODITIES[key];
  const p = state.prices[key];
  const fx = isNum(over.fx) ? over.fx : state.usdInr;
  if (!p || !isNum(p.price) || !isNum(fx) || config.noLanded) return null;
  const d = getDuty(config);
  const rate = isNum(over.rate) ? over.rate : d.rate;
  const usd = p.price / config.conversionDivisor;
  const goods = usd * fx;
  const duty = goods * rate + d.specific;
  return isNum(goods + duty) ? { usd, fx, goods, rate, specific: d.specific, duty, total: goods + duty } : null;
}

function calcIndiaLanded(commodityKey) {
  const config = COMMODITIES[commodityKey];
  const parts = costParts(commodityKey);
  if (!parts) return null;
  const pricePerIndiaUnit = parts.total;
  const result = { perUnit: pricePerIndiaUnit };

  if (config.showPurity) {
    if (config.purityLabels) {
      result.purities = config.purityLabels.map(p => ({
        label: p.label,
        ratio: p.ratio,
        perGram: pricePerIndiaUnit * p.ratio,
        per10g: pricePerIndiaUnit * p.ratio * 10,
        perKg: pricePerIndiaUnit * p.ratio * 1000,
      }));
      result.k24 = pricePerIndiaUnit;
    } else {
      result.k24 = pricePerIndiaUnit;
      result.k22 = pricePerIndiaUnit * (22 / 24);
      result.k18 = pricePerIndiaUnit * (18 / 24);
    }
  }
  if (config.show10g) {
    result.per10g = pricePerIndiaUnit * 10;
    if (config.showPurity && !config.purityLabels) {
      result.per10g_22k = result.k22 * 10;
      result.per10g_18k = result.k18 * 10;
    }
  }
  if (config.showKg) {
    result.perKg = pricePerIndiaUnit * 1000;
    if (config.showPurity && !config.purityLabels) result.perKg_22k = result.k22 * 1000;
  }
  if (config.miniContracts) {
    result.minis = config.miniContracts.map(mc => ({ name: mc.name, lot: mc.lot, price: pricePerIndiaUnit * mc.multiplier }));
  }
  return result;
}

// ── FORMATTING ──
function fmtINR(val, decimals = 2) {
  if (!isNum(val)) return '—';
  return '₹' + val.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fmtUSD(val, decimals) {
  if (!isNum(val)) return '—';
  const d = decimals != null ? decimals : (Math.abs(val) < 1 ? 4 : 2);
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

function fmtTime(date) {
  if (!date || isNaN(date)) return '—';
  const sameDay = new Date().toDateString() === date.toDateString();
  const t = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  return sameDay ? t : `${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${t}`;
}

function fmtAge(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
}

// Daily change is only meaningful for live futures quotes.
const hasChange = p => !!p && !p.isApprox && !p.isSpotBackup && !p.roll && isNum(p.changePct);
const isPriceStale = p => !!p && !p.isApprox && isNum(p.ts) && (Date.now() - p.ts) > PRICE_STALE_MS;

function tickInfo(p) {
  if (!p || !isNum(p.ts)) return { text: state.lastUpdate ? fmtTime(state.lastUpdate) : '—', flag: false };
  if (p.isApprox) return { text: 'Indicative', flag: false };
  const t = fmtTime(new Date(p.ts));
  if (state.fromCache) return { text: `Cached · ${t}`, flag: true };
  if (p.settled) return { text: `Settled ${new Date(p.settled).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`, flag: false };
  if (isPriceStale(p)) return { text: `Stale · ${t}`, flag: true };
  return { text: t, flag: false };
}


// ── VOLUME + OPEN INTEREST ──
async function fetchOi() {
  if (!/^https?:$/.test(location.protocol)) return;
  for (const base of dataSources()) {
    try {
      const resp = await fetch(`${base}/oi.json?t=${Math.floor(Date.now() / 3600000)}`, { signal: AbortSignal.timeout(10000) });
      if (!resp.ok) continue;
      const data = await resp.json();
      if (data && data.items) { state.oi = data; return; }
    } catch (e) { /* try next source */ }
  }
}

const fmtInt = n => isNum(n) ? Math.round(n).toLocaleString('en-IN') : '—';
