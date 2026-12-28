// PROTOTYP (wegwerfbar): erfundene Rohzeilen und eine grobe Nachbildung von `catalog`/`evaluate`
// aus Ticket 06. Keine Steuerlogik zum Übernehmen.

export const TODAY = '2026-12-28';
export const YEARS = [2026, 2025] as const;
export const LIMIT_MINOR = 5_500_000;

export type Scenario = 'at' | 'at-ku' | 'none';
export type ReportCode = 'e1a' | 'u30' | 'u1';
export type Quarter = 1 | 2 | 3 | 4;
export const QUARTERS: Quarter[] = [1, 2, 3, 4];

export type Issue = {
  code: string;
  severity: 'error' | 'warning';
  field?: string;
  message: string;
  resolution: string;
  fix?: { field: string; value: unknown }[];
};
export type Line = {
  code: string;
  label: string;
  amountMinor?: number;
  value?: string;
  sourceIds: string[];
};
export type ReportResult = { sections: { title: string; lines: Line[] }[]; issues: Issue[] };

type TaxCode = '20' | '10' | '13' | 'ohne' | 'rc' | 'ige' | 'keine';
export type Row = {
  id: string;
  kind: 'income' | 'expense';
  receipt: string;
  date: string;
  description: string;
  category: Category | null;
  tax: TaxCode;
  netMinor: number;
  grossMinor: number;
  /** Ausgewiesene Steuer (Umsatzsteuer bzw. abziehbare Vorsteuer). */
  taxMinor: number;
  /** Steuerschuld aus Reverse Charge / igE. */
  debtMinor: number;
};

const CATEGORIES = {
  erloese: ['Erlöse', '9040'],
  verkauf: ['Verkauf Anlagegut', '9060'],
  sonstige: ['Sonstige Einnahmen', '9090'],
  gutschrift: ['USt-Gutschrift', '9090'],
  waren: ['Waren/Rohstoffe', '9100'],
  fremd: ['Fremdpersonal', '9110'],
  gwg: ['GWG', '9130'],
  reise: ['Reisekosten', '9160'],
  miete: ['Miete/Pacht', '9180'],
  werbung: ['Werbung', '9200'],
  svs: ['SVS', '9225'],
  software: ['Software/Abos', '9230'],
  buero: ['Büromaterial', '9230'],
  telefon: ['Telefon/Internet', '9230'],
  beratung: ['Beratung', '9230'],
  literatur: ['Fachliteratur', '9230'],
  ustzahlung: ['USt-Zahlung', '9230'],
} as const;
export type Category = keyof typeof CATEGORIES;
export const categoryLabel = (c: Category | null): string =>
  c ? CATEGORIES[c][0] : 'ohne Kategorie';

const TAX_LABELS: Record<TaxCode, string> = {
  '20': '20 %',
  '10': '10 %',
  '13': '13 %',
  ohne: 'ohne Vorsteuer',
  rc: 'Reverse Charge 20 %',
  ige: 'ig. Erwerb 20 %',
  keine: 'keine',
};
export const taxLabel = (tax: TaxCode): string => TAX_LABELS[tax];

type Seed = [
  date: string,
  description: string,
  category: Category | null,
  tax: TaxCode,
  net: number,
];

// Netto-Summe der Erlöse: exakt 41.200 € (Stand Kleinunternehmergrenze im Szenario at-ku).
const INCOME: Seed[] = [
  ['01-15', 'Website-Relaunch Anzahlung, Huber GmbH', 'erloese', '20', 2400],
  ['02-12', 'Wartung Jänner, Atelier Nord', 'erloese', '20', 1800],
  ['03-10', 'Konzept Onlineshop, Huber GmbH', 'erloese', '20', 2600],
  ['04-09', 'Umsetzung Onlineshop Teil 1', 'erloese', '20', 3900],
  ['04-21', 'Verkauf alter Monitor', 'verkauf', '20', 350],
  ['05-08', 'Umsetzung Onlineshop Teil 2', 'erloese', '20', 4200],
  ['06-11', 'Beratung Barrierefreiheit, Stadtwerke', 'erloese', '20', 3600],
  ['06-30', 'Habenzinsen', 'sonstige', 'keine', 42],
  ['07-10', 'Design-System, Stadtwerke', 'erloese', '20', 4100],
  ['08-14', 'Wartung Sommer, Atelier Nord', 'erloese', '20', 3300],
  ['09-09', 'Schulung React, Lechner KG', 'erloese', '20', 3800],
  ['10-08', 'App-Prototyp, Lechner KG', 'erloese', '20', 4500],
  ['11-12', 'Relaunch Abschluss, Huber GmbH', 'erloese', '20', 3700],
  ['12-10', 'Wartung Q4, Atelier Nord', 'erloese', '20', 3300],
];

const EXPENSE: Seed[] = [
  ['01-07', 'Büromiete Q1', 'miete', '20', 1350],
  ['01-20', 'Testgeräte-Set für Kundenprojekt', 'waren', '20', 6400],
  ['02-05', 'Subunternehmer Illustration', 'fremd', '20', 4300],
  ['02-18', 'Hosting AWS EMEA', 'software', 'rc', 480],
  ['03-03', 'Bürostuhl', 'gwg', '20', 920],
  ['03-27', 'SVS Beitrag Q1', 'svs', 'keine', 2150],
  ['04-02', 'Büromiete Q2', 'miete', '20', 1350],
  ['04-16', 'Zug Wien–Graz', 'reise', '10', 82],
  ['05-11', 'Google Ads', 'werbung', 'rc', 640],
  ['05-29', 'Kamera-Modul aus Deutschland', 'waren', 'ige', 890],
  ['06-26', 'SVS Beitrag Q2', 'svs', 'keine', 2150],
  ['07-01', 'Büromiete Q3', 'miete', '20', 1350],
  ['07-22', 'Steuerberatung Vorjahr', 'beratung', '20', 1100],
  ['08-05', 'Adobe Creative Cloud', 'software', 'rc', 720],
  ['08-25', 'Fachbuch TypeScript', 'literatur', '10', 54],
  ['09-15', 'Subunternehmer Testing', 'fremd', '20', 1900],
  ['09-28', 'SVS Beitrag Q3', 'svs', 'keine', 2150],
  ['10-01', 'Büromiete Q4', 'miete', '20', 1350],
  ['10-19', 'Laptop-Dock aus Deutschland', 'waren', 'ige', 260],
  ['10-30', 'Internet und Mobilfunk', 'telefon', '20', 210],
  ['11-04', 'Figma Jahresabo', 'software', 'rc', 540],
  ['11-20', 'Unbekannte Abbuchung PayPal', null, '20', 129],
  ['12-02', 'Elektronikmarkt', null, '20', 248],
  ['12-18', 'Copyshop', null, '20', 36],
];

function toRow(
  year: number,
  scenario: Scenario,
  kind: Row['kind'],
  seed: Seed,
  index: number,
): Row {
  const [day, description, category, seedTax, net] = seed;
  const ku = scenario === 'at-ku';
  const scale = (year === 2025 ? 0.9 : 1) * (kind === 'income' && !ku ? 1.6 : 1);
  const netMinor = Math.round(net * 100 * scale);
  const tax: TaxCode = ku && kind === 'income' ? 'keine' : seedTax;
  const rate = tax === '20' || tax === '10' || tax === '13' ? Number(tax) / 100 : 0;
  const reverse = tax === 'rc' || tax === 'ige';
  const vat = Math.round(netMinor * rate);
  return {
    id: `${year}-${kind}-${index}`,
    kind,
    receipt: `${String(year).slice(2)}-${day.slice(0, 2)}-${String(index + 1).padStart(3, '0')}-1`,
    date: `${year}-${day}`,
    description,
    category,
    tax,
    netMinor,
    grossMinor: netMinor + vat,
    taxMinor: ku ? 0 : vat,
    debtMinor: reverse ? Math.round(netMinor * 0.2) : 0,
  };
}

const sum = (rows: Row[], pick: (r: Row) => number): number =>
  rows.reduce((total, r) => total + pick(r), 0);
const quarterOf = (date: string): Quarter => Math.ceil(Number(date.slice(5, 7)) / 3) as Quarter;
const inQuarter = (rows: Row[], q?: Quarter): Row[] =>
  q ? rows.filter((r) => quarterOf(r.date) === q) : rows;

function line(
  code: string,
  label: string,
  rows: Row[],
  pick: (r: Row) => number,
  value?: string,
): Line {
  const sources = rows.filter((r) => pick(r) !== 0);
  return {
    code,
    label,
    amountMinor: sum(sources, pick),
    value,
    sourceIds: sources.map((r) => r.id),
  };
}

const euro = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
export const money = (minor: number): string => euro.format(minor / 100);

/** U30 (Quartal) bzw. U1 (ganzes Jahr, `q` fehlt). */
function vatResult(all: Row[], scenario: Scenario, q?: Quarter): ReportResult['sections'] {
  const rows = inQuarter(all, q);
  const ku = scenario === 'at-ku';
  const sales = (rate: TaxCode) => (r: Row) =>
    r.kind === 'income' && r.tax === rate ? r.netMinor : 0;
  const ige = (r: Row) => (r.tax === 'ige' ? r.netMinor : 0);
  const rc = (r: Row) => (r.tax === 'rc' ? r.debtMinor : 0);
  const igeDebt = (r: Row) => (r.tax === 'ige' ? r.debtMinor : 0);
  const inputVat = (r: Row) =>
    r.kind === 'expense' && r.tax !== 'rc' && r.tax !== 'ige' ? r.taxMinor : 0;
  const outputVat = (r: Row) => (r.kind === 'income' ? r.taxMinor : 0);
  const payable = (r: Row) =>
    outputVat(r) + r.debtMinor - inputVat(r) - (ku ? 0 : rc(r) + igeDebt(r));
  const rate = (code: string, label: string, tax: '20' | '10' | '13') => {
    const base = sum(rows, sales(tax));
    return line(code, label, rows, sales(tax), `Steuer ${money((base * Number(tax)) / 100)}`);
  };

  const turnover = [
    line('000', 'Gesamtbetrag der Lieferungen und sonstigen Leistungen', rows, (r) =>
      r.kind === 'income' && r.tax !== 'keine' ? r.netMinor : 0,
    ),
    rate('022', '20 % Normalsteuersatz', '20'),
    rate('029', '10 % ermäßigter Steuersatz', '10'),
    rate('006', '13 % ermäßigter Steuersatz', '13'),
  ];
  const debt = [
    line('057', 'Steuerschuld für Leistungen ausländischer Unternehmer (Reverse Charge)', rows, rc),
    line('070', 'Innergemeinschaftliche Erwerbe, Bemessungsgrundlage', rows, ige),
    line('072', 'davon 20 %', rows, ige, `Steuer ${money(sum(rows, igeDebt))}`),
  ];
  const input = [
    line('060', 'Vorsteuern aus Rechnungen anderer Unternehmer', rows, inputVat),
    line('065', 'Vorsteuer aus innergemeinschaftlichem Erwerb', rows, igeDebt),
    line('066', 'Vorsteuer zur Steuerschuld nach § 19 Abs. 1 (Reverse Charge)', rows, rc),
  ];
  const result = [line('095', 'Vorauszahlung (Zahllast) bzw. Überschuss (negativ)', rows, payable)];
  return [
    ...(ku ? [] : [{ title: 'Lieferungen und sonstige Leistungen', lines: turnover }]),
    { title: 'Steuerschuld und innergemeinschaftliche Erwerbe', lines: debt },
    ...(ku ? [] : [{ title: 'Vorsteuer', lines: input }]),
    { title: 'Ergebnis', lines: result },
  ];
}

const payableOf = (rows: Row[], scenario: Scenario, q?: Quarter): number =>
  vatResult(rows, scenario, q).at(-1)?.lines[0]?.amountMinor ?? 0;

const rowCache = new Map<string, Row[]>();
/** Rohzeilen eines Jahres inkl. der USt-Zahlungen/-Gutschriften zu den erledigten Quartalen. */
export function rowsFor(year: number, scenario: Scenario): Row[] {
  if (scenario === 'none') return [];
  const key = `${year}-${scenario}`;
  const cached = rowCache.get(key);
  if (cached) return cached;

  const base = [
    ...INCOME.map((s, i) => toRow(year, scenario, 'income', s, i)),
    ...EXPENSE.filter((s) => year === 2026 || s[2]).map((s, i) =>
      toRow(year, scenario, 'expense', s, i + INCOME.length),
    ),
  ];
  const paid: Quarter[] = year === 2025 ? [1, 2, 3] : [1, 2];
  const payDays = ['05-15', '08-17', '11-16'];
  const payments = paid.map((q, i) => {
    const amount = payableOf(base, scenario, q);
    const refund = amount < 0;
    const row = toRow(
      year,
      scenario,
      refund ? 'income' : 'expense',
      [
        payDays[i] ?? '11-16',
        `${refund ? 'USt-Gutschrift' : 'USt-Zahlung'} Q${q}/${year}`,
        refund ? 'gutschrift' : 'ustzahlung',
        'keine',
        0,
      ],
      base.length + i,
    );
    return { ...row, netMinor: Math.abs(amount), grossMinor: Math.abs(amount) };
  });
  const rows = [...base, ...payments].sort((a, b) => a.date.localeCompare(b.date));
  rowCache.set(key, rows);
  return rows;
}

function e1aResult(rows: Row[]): ReportResult['sections'] {
  const kz = (code: string, label: string) =>
    line(code, label, rows, (r) =>
      r.category && CATEGORIES[r.category][1] === code ? r.grossMinor : 0,
    );
  return [
    {
      title: 'Betriebseinnahmen',
      lines: [
        kz('9040', 'Erlöse ohne § 109a-Mitteilung'),
        kz('9050', 'Erlöse mit § 109a-Mitteilung'),
        kz('9060', 'Anlagenerträge / Entnahmewerte von Anlagevermögen'),
        kz('9090', 'Übrige Betriebseinnahmen inkl. Finanzerträge'),
      ],
    },
    {
      title: 'Betriebsausgaben',
      lines: [
        kz('9100', 'Waren, Rohstoffe, Hilfsstoffe'),
        kz('9110', 'Beigestelltes Personal / Fremdpersonal'),
        kz('9130', 'Abschreibungen auf Anlagevermögen (inkl. GWG)'),
        kz('9160', 'Reise- und Fahrtspesen'),
        kz('9180', 'Miet- und Pachtaufwand, Leasing'),
        kz('9200', 'Werbe- und Repräsentationsaufwendungen'),
        kz('9225', 'Eigene Pflichtversicherung (SVS), Selbständigenvorsorge'),
        kz('9230', 'Übrige Betriebsausgaben'),
      ],
    },
  ];
}

export function profitOf(year: number, scenario: Scenario) {
  const [income, expense] = e1aResult(rowsFor(year, scenario)).map((s) =>
    s.lines.reduce((total, l) => total + (l.amountMinor ?? 0), 0),
  );
  return { income: income ?? 0, expense: expense ?? 0, profit: (income ?? 0) - (expense ?? 0) };
}

/** Umsatz für die Kleinunternehmergrenze (ohne Verkauf von Anlagevermögen). */
export const turnoverOf = (year: number, scenario: Scenario): number =>
  sum(
    rowsFor(year, scenario).filter((r) => r.category === 'erloese'),
    (r) => r.netMinor,
  );

export type Status = 'filed' | 'overdue' | 'open' | 'running';
export const STATUS_LABELS: Record<Status, string> = {
  filed: 'abgegeben',
  overdue: 'überfällig',
  open: 'offen',
  running: 'läuft',
};

export type Period = {
  /** z. B. `u30-2026-3`, `e1a-2026` */
  key: string;
  report: ReportCode;
  year: number;
  quarter?: Quarter;
  label: string;
  due: string;
  status: Status;
  filedAt?: string;
  /** `false`: Kleinunternehmer-U30, wird nur intern gerechnet. */
  filing: boolean;
  /** Steuerschuld/Zahllast des Zeitraums (nicht bei E1a). */
  payableMinor?: number;
};

const Q_END = ['03-31', '06-30', '09-30', '12-31'];
const FILED: Record<string, string> = {
  'u30-2026-1': '2026-05-08',
  'u30-2026-2': '2026-08-12',
  'u30-2025-1': '2025-05-12',
  'u30-2025-2': '2025-08-11',
  'u30-2025-3': '2025-11-10',
  'u30-2025-4': '2026-02-09',
  'u1-2025': '2026-04-20',
  'e1a-2025': '2026-04-20',
};
// 15. des zweitfolgenden Monats, Wochenende/Feiertag auf den nächsten Werktag verschoben
const U30_DUE: Record<number, string[]> = {
  2025: ['2025-05-15', '2025-08-18', '2025-11-17', '2026-02-16'],
  2026: ['2026-05-15', '2026-08-17', '2026-11-16', '2027-02-15'],
};

function statusOf(filedAt: string | undefined, end: string, due: string): Status {
  if (filedAt) return 'filed';
  if (end >= TODAY) return 'running';
  return due < TODAY ? 'overdue' : 'open';
}

/** Meldungen (und beim Kleinunternehmer die internen Quartale) eines Jahres. */
export function periodsFor(
  year: number,
  scenario: Scenario,
  marked: Record<string, string>,
): Period[] {
  if (scenario === 'none') return [];
  const ku = scenario === 'at-ku';
  const rows = rowsFor(year, scenario);
  const make = (report: ReportCode, label: string, quarter?: Quarter): Period => {
    const key = quarter ? `${report}-${year}-${quarter}` : `${report}-${year}`;
    const due = quarter ? (U30_DUE[year]?.[quarter - 1] ?? '') : `${year + 1}-06-30`;
    const end = `${year}-${quarter ? Q_END[quarter - 1] : '12-31'}`;
    const filing = !(ku && report === 'u30');
    // Beim Kleinunternehmer zählt für die Quartale die Zahlung, nicht die Abgabe.
    const filedAt = marked[key] ?? FILED[key];
    const status = statusOf(filedAt, end, due);
    return {
      key,
      report,
      year,
      quarter,
      label,
      due,
      status,
      filedAt,
      filing,
      payableMinor: report === 'e1a' ? undefined : payableOf(rows, scenario, quarter),
    };
  };
  return [
    ...QUARTERS.map((q) => make('u30', `U30 Q${q}/${year}`, q)),
    make('u1', `U1 ${year}`),
    make('e1a', `E1a ${year}`),
  ];
}

export function statusText(p: Period): string {
  if (!p.filing && p.status === 'filed') return 'bezahlt';
  return STATUS_LABELS[p.status];
}

export function issuesFor(year: number, scenario: Scenario): Issue[] {
  if (scenario === 'none' || year !== 2026) return [];
  const missing = rowsFor(year, scenario).filter((r) => !r.category).length;
  const issues: Issue[] = [
    {
      code: 'category.missing',
      severity: 'error',
      field: 'category',
      message: `${missing} Ausgaben ohne Kategorie, sie fehlen in der E1a`,
      resolution: 'Kategorie je Ausgabe wählen. Vorschlag aus früheren Buchungen: Büromaterial.',
      fix: [{ field: 'category', value: 'buero' }],
    },
  ];
  if (scenario === 'at') {
    issues.push({
      code: 'filing.touched',
      severity: 'warning',
      message: 'Änderung an Beleg 26-03-019-1 berührt die abgegebene U30 Q1/2026',
      resolution: 'U30 Q1/2026 berichtigen; nach Abgabe der U1 nur noch U1 bzw. E1a.',
    });
    issues.push({
      code: 'filing.overdue',
      severity: 'error',
      message: 'U30 Q3/2026 war am 16.11.2026 fällig',
      resolution: 'In FinanzOnline abgeben, Zahllast überweisen und als abgegeben markieren.',
    });
  } else {
    const turnover = turnoverOf(year, scenario);
    issues.push({
      code: 'smallBusiness.near',
      severity: 'warning',
      message: `Umsatz ${money(turnover)} von ${money(LIMIT_MINOR)} (Kleinunternehmergrenze)`,
      resolution:
        'Bis 60.500 € gilt die Befreiung bis Jahresende, darüber ab dem überschreitenden Umsatz nicht mehr. Offene Aufträge prüfen.',
    });
    issues.push({
      code: 'taxDebt.overdue',
      severity: 'error',
      message: 'Steuerschuld Q3/2026 war am 16.11.2026 fällig und ist nicht erfasst',
      resolution: 'Ans Finanzamt zahlen und als Ausgabe „USt-Zahlung“ erfassen.',
    });
  }
  return issues;
}

/** Zeigt der Report des Zeitraums dieses Issue? */
function concerns(issue: Issue, period: Period): boolean {
  switch (issue.code) {
    case 'category.missing':
      return period.report === 'e1a';
    case 'filing.touched':
      return period.quarter === 1;
    case 'filing.overdue':
    case 'taxDebt.overdue':
      return period.quarter === 3;
    default:
      return false;
  }
}

export function evaluate(period: Period, scenario: Scenario): ReportResult {
  const rows = rowsFor(period.year, scenario);
  const sections =
    period.report === 'e1a' ? e1aResult(rows) : vatResult(rows, scenario, period.quarter);
  const issues = issuesFor(period.year, scenario).filter((issue) => concerns(issue, period));
  return { sections, issues };
}
