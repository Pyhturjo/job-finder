import { getDocumentProxy } from "unpdf";
import { type CvLine, toLine } from "./line";

const MAX_PAGES = 15;

// A PDF knows only where each piece of text stands on the page. "y" grows from
// the bottom to the top.
type Piece = { text: string; x: number; y: number; width: number; size: number };
type Row = { pieces: Piece[]; y: number; size: number };

const end = (piece: Piece) => piece.x + piece.width;

// Puts the pieces that stand at the same height into one row.
function toRows(pieces: Piece[]): Row[] {
  const rows: Row[] = [];
  for (const piece of [...pieces].sort((a, b) => b.y - a.y)) {
    const row = rows.at(-1);
    if (row && Math.abs(row.y - piece.y) < Math.max(2, piece.size * 0.35)) {
      row.pieces.push(piece);
      row.size = Math.max(row.size, piece.size);
    } else {
      rows.push({ pieces: [piece], y: piece.y, size: piece.size });
    }
  }
  for (const row of rows) row.pieces.sort((a, b) => a.x - b.x);
  return rows;
}

// Many CVs have two columns. Looks for an empty strip from top to bottom with
// enough text on both sides. Dates on the right are not a column.
function findColumnGap(pieces: Piece[], left: number, right: number): number | null {
  const width = right - left;
  let best: { x: number; crossing: number } | null = null;
  for (let share = 0.2; share <= 0.75; share += 0.01) {
    const x = left + width * share;
    const crossing = pieces.filter((piece) => piece.x < x - 1 && end(piece) > x + 1).length;
    const before = toRows(pieces.filter((piece) => end(piece) <= x + 1));
    const after = toRows(pieces.filter((piece) => piece.x >= x - 1));
    // In a real column most lines start at the same place.
    const starts = after.map((row) => row.pieces[0].x);
    const first = Math.min(...starts);
    const aligned = starts.filter((start) => start - first < 25).length;
    const isColumn =
      before.length >= 6 && after.length >= 6 && aligned >= after.length * 0.6 && aligned >= 6;
    if (isColumn && crossing <= pieces.length * 0.08 && (!best || crossing < best.crossing)) {
      best = { x, crossing };
    }
  }
  return best && best.x;
}

function rowsToLines(rows: Row[]): CvLine[] {
  // The usual distance between two rows tells us what an empty line is.
  const distances = rows.slice(1).map((row, index) => rows[index].y - row.y);
  const usual = [...distances].sort((a, b) => a - b)[Math.floor(distances.length * 0.3)] ?? 0;

  const right = Math.max(...rows.flatMap((row) => row.pieces.map(end)));

  // The places where a column of a table starts.
  const isWide = (row: Row, index: number) =>
    index > 0 && row.pieces[index].x - end(row.pieces[index - 1]) > row.size;
  const columns = rows.map((row) =>
    row.pieces.filter((_, index) => isWide(row, index)).map((piece) => piece.x),
  );

  return rows.flatMap((row, index) => {
    const near = columns.slice(Math.max(0, index - 6), index + 7).flat();
    let text = "";
    let previous: Piece | null = null;
    for (const [position, piece] of row.pieces.entries()) {
      const space = previous ? piece.x - end(previous) : 0;
      const isColumn = space > row.size * 0.15 && near.some((x) => Math.abs(x - piece.x) < 1.5);
      if (isWide(row, position) || isColumn) text += "\t";
      else if (space > row.size * 0.15 && !text.endsWith(" ")) text += " ";
      text += piece.text;
      previous = piece;
    }
    const gapBefore = index > 0 && distances[index - 1] > usual * 1.45;
    // A letter is about half as wide as it is high.
    const room = Math.max(0, right - end(row.pieces[row.pieces.length - 1])) / (row.size * 0.5);
    return toLine(text, { gapBefore, indent: row.pieces[0].x, room }) ?? [];
  });
}

function pageToLines(pieces: Piece[]): CvLine[] {
  if (pieces.length === 0) return [];
  const left = Math.min(...pieces.map((piece) => piece.x));
  const right = Math.max(...pieces.map(end));
  const gap = findColumnGap(pieces, left, right);
  if (gap === null) return rowsToLines(toRows(pieces));

  // Text over both columns, such as the name, ends one part of the page. Each
  // part is read from the left column to the right one.
  const crosses = (piece: Piece) => piece.x < gap - 1 && end(piece) > gap + 1;
  const lines: CvLine[] = [];
  let rest = pieces;
  for (const wide of toRows(pieces.filter(crosses))) {
    const above = rest.filter((piece) => piece.y > wide.y + wide.size * 0.35);
    lines.push(...readColumns(above, gap), ...rowsToLines([wide]));
    rest = rest.filter((piece) => !above.includes(piece) && !wide.pieces.includes(piece));
  }
  return [...lines, ...readColumns(rest, gap)];
}

function readColumns(pieces: Piece[], gap: number): CvLine[] {
  return [
    ...rowsToLines(toRows(pieces.filter((piece) => end(piece) <= gap + 1))),
    ...rowsToLines(toRows(pieces.filter((piece) => end(piece) > gap + 1))),
  ];
}

export async function readPdf(file: Uint8Array): Promise<CvLine[]> {
  const pdf = await getDocumentProxy(file);
  const lines: CvLine[] = [];
  for (let number = 1; number <= Math.min(pdf.numPages, MAX_PAGES); number += 1) {
    const content = await (await pdf.getPage(number)).getTextContent();
    const pieces = content.items.flatMap((item): Piece[] => {
      if (!("str" in item) || !item.str.trim()) return [];
      const [, , c, d, x, y] = item.transform as number[];
      return [{ text: item.str, x, y, width: item.width, size: Math.hypot(c, d) || 10 }];
    });
    lines.push(...pageToLines(pieces));
  }
  return lines;
}
