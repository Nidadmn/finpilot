export class CsvError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

export type CsvRow = { line: number; cells: string[] };

/**
 * RFC 4180 reader: comma separated, fields optionally in double quotes, a
 * quote inside a quoted field written as two, line breaks allowed inside
 * quotes, CRLF or LF line ends. A leading byte order mark (Excel adds one)
 * is ignored. Each row keeps the line it starts on, for error reports.
 */
export function parseCsv(text: string): CsvRow[] {
  const input = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const rows: CsvRow[] = [];
  let cells: string[] = [];
  let field = "";
  let inQuotes = false;
  let quotedField = false;
  let line = 1;
  let rowLine = 1;
  let quoteLine = 1;

  const endField = () => {
    cells.push(field);
    field = "";
    quotedField = false;
  };
  const endRow = () => {
    endField();
    rows.push({ line: rowLine, cells });
    cells = [];
  };

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i]!;
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        if (char === "\n") line += 1;
        field += char;
      }
      continue;
    }
    if (char === '"') {
      if (field.length > 0 || quotedField) {
        throw new CsvError(`Unexpected quote in the middle of a field`, line);
      }
      inQuotes = true;
      quotedField = true;
      quoteLine = line;
    } else if (char === ",") {
      endField();
    } else if (char === "\r" || char === "\n") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      endRow();
      line += 1;
      rowLine = line;
    } else {
      if (quotedField) {
        throw new CsvError(`Unexpected text after a closing quote`, line);
      }
      field += char;
    }
  }
  if (inQuotes) throw new CsvError(`A quoted field is never closed`, quoteLine);
  // A final line without a line break is a row too; a trailing break is not.
  if (field.length > 0 || cells.length > 0 || quotedField) endRow();

  // Blank lines carry no data.
  return rows.filter((row) => !(row.cells.length === 1 && row.cells[0] === ""));
}

const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * Spreadsheet apps run a cell that starts with = + - @ (or a tab or carriage
 * return) as a formula, which a crafted title could abuse. Such text gets a
 * leading apostrophe, which spreadsheets show as plain text (OWASP CSV
 * injection advice). Only for free text: numbers and dates we write are safe.
 */
export function escapeFormula(value: string): string {
  return FORMULA_START.test(value) ? `'${value}` : value;
}

/** Reverses escapeFormula, so an exported file imports back unchanged. */
export function unescapeFormula(value: string): string {
  return value.startsWith("'") && FORMULA_START.test(value.slice(1))
    ? value.slice(1)
    : value;
}

function quote(value: string): string {
  return /[",\r\n]/.test(value) || value !== value.trim()
    ? `"${value.replaceAll('"', '""')}"`
    : value;
}

/** RFC 4180 writer with CRLF line ends and a BOM, so Excel reads UTF-8 (₺, ş, ğ). */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return "\uFEFF" + rows.map((row) => row.map(quote).join(",")).join("\r\n") + "\r\n";
}
