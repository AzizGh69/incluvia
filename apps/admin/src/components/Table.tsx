import type { ReactNode } from 'react';

interface TableProps<T> {
  caption: string;
  rows: T[];
  columns: { title: string; cell: (row: T) => ReactNode }[];
  rowKey: (row: T) => string;
}

/** A real table on a wide screen, and one block per row on a phone. The roles keep it a table for screen readers. */
export function Table<T>({ caption, rows, columns, rowKey }: TableProps<T>) {
  return (
    <div className="rounded-2xl border border-line-subtle bg-surface">
      <table role="table" className="w-full text-start max-md:block">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className="max-md:sr-only">
          <tr role="row">
            {columns.map((column) => (
              <th key={column.title} role="columnheader" scope="col" className="border-b border-line px-4 py-3 text-start text-sm font-semibold">
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-md:block">
          {rows.map((row) => (
            <tr key={rowKey(row)} role="row" className="border-b border-line-subtle last:border-0 max-md:block max-md:p-3">
              {columns.map((column) => (
                <td key={column.title} role="cell" className="px-4 py-3 align-middle max-md:flex max-md:justify-between max-md:gap-4 max-md:px-1 max-md:py-1.5">
                  <span aria-hidden className="text-sm text-ink-muted md:hidden">{column.title}</span>
                  <span className="max-md:text-end">{column.cell(row)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
