import type { ReactNode } from 'react';

interface TableProps<T> {
  caption: string;
  rows: T[];
  columns: { title: string; cell: (row: T) => ReactNode }[];
  rowKey: (row: T) => string;
}

/** A real table where there is room for its columns, and one block per row on a phone or a tablet. The roles keep it a table for screen readers. */
export function Table<T>({ caption, rows, columns, rowKey }: TableProps<T>) {
  return (
    <div className="@container rounded-2xl border border-line-subtle bg-surface">
      <table role="table" className="w-full text-start @max-4xl:block">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className="@max-4xl:sr-only">
          <tr role="row">
            {columns.map((column) => (
              <th key={column.title} role="columnheader" scope="col" className="border-b border-line px-4 py-3 text-start text-sm font-semibold">
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="@max-4xl:block">
          {rows.map((row) => (
            <tr key={rowKey(row)} role="row" className="border-b border-line-subtle last:border-0 @max-4xl:grid @max-4xl:gap-x-8 @max-4xl:p-3 @xl:grid-cols-2">
              {columns.map((column) => (
                <td key={column.title} role="cell" className="px-4 py-3 align-middle @max-4xl:flex @max-4xl:justify-between @max-4xl:gap-4 @max-4xl:px-1 @max-4xl:py-1.5">
                  <span aria-hidden className="text-sm text-ink-muted @4xl:hidden">{column.title}</span>
                  <span className="@max-4xl:text-end">{column.cell(row)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
