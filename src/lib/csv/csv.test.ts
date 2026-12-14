import { describe, expect, it } from "vitest";
import { CsvError, escapeFormula, parseCsv, toCsv, unescapeFormula } from "./csv";

const cells = (text: string) => parseCsv(text).map((r) => r.cells);

describe("parseCsv", () => {
  it("reads plain rows with LF or CRLF line ends", () => {
    expect(cells("a,b\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(cells("a,b\r\n1,2\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(cells("a,b\r\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("keeps commas, quotes and line breaks inside quoted fields", () => {
    expect(cells('title,note\n"Rent, flat","He said ""hi"""\n"two\nlines",x\n')).toEqual([
      ["title", "note"],
      ["Rent, flat", 'He said "hi"'],
      ["two\nlines", "x"],
    ]);
  });

  it("keeps empty fields, including a trailing one", () => {
    expect(cells("a,,c,\n")).toEqual([["a", "", "c", ""]]);
    expect(cells('"",x\n')).toEqual([["", "x"]]);
  });

  it("ignores a byte order mark and blank lines", () => {
    expect(cells("\uFEFFa\n\n\nb\n")).toEqual([["a"], ["b"]]);
  });

  it("numbers each row by the line it starts on", () => {
    const rows = parseCsv('h\n"multi\nline"\n\nlast\n');
    expect(rows.map((r) => r.line)).toEqual([1, 2, 5]);
  });

  it.each([
    ['a,"open\n', "A quoted field is never closed", 1],
    ['a\nb"c\n', "Unexpected quote in the middle of a field", 2],
    ['"a"b\n', "Unexpected text after a closing quote", 1],
  ])("rejects %j: %s (line %i)", (text, message, line) => {
    const error = (() => {
      try {
        parseCsv(text);
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(CsvError);
    expect(error).toMatchObject({ message, line });
  });
});

describe("toCsv", () => {
  it("quotes only what needs it, with CRLF and a BOM for Excel", () => {
    expect(toCsv([["a", "b, c", 'say "x"', " padded", "multi\nline", "₺ şğ"]])).toBe(
      '\uFEFFa,"b, c","say ""x"""," padded","multi\nline",₺ şğ\r\n',
    );
  });

  it("round-trips through parseCsv", () => {
    const rows = [
      ["Date", "Title", "Note"],
      ["2026-11-12", 'Tricky "quoted", title', "line one\nline two"],
      ["2026-11-13", "", " spaces "],
    ];
    expect(cells(toCsv(rows))).toEqual(rows);
  });
});

describe("formula injection", () => {
  it.each(['=HYPERLINK("http://x")', "+1+1", "-2+3", "@SUM(A1)", "\tcmd", "\rcmd"])(
    "neutralizes %j",
    (value) => {
      expect(escapeFormula(value)).toBe(`'${value}`);
      expect(unescapeFormula(escapeFormula(value))).toBe(value);
    },
  );

  it.each(["Rent", "50% off", "'quoted", "a=b", ""])("leaves %j alone", (value) => {
    expect(escapeFormula(value)).toBe(value);
    expect(unescapeFormula(value)).toBe(value);
  });
});
