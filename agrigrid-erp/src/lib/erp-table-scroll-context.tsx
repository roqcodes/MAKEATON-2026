"use client";

import * as React from "react";

/** When true, `Table` skips its own horizontal scroll wrapper (parent `ErpTable` owns scroll). */
export const ErpTableScrollContext = React.createContext(false);

export function useErpTableScroll() {
  return React.useContext(ErpTableScrollContext);
}

/** Truncate long text in flexible table columns — add to `TableCell` / inner span. */
export const tableCellTruncate =
  "block min-w-0 max-w-[10rem] truncate sm:max-w-[14rem] lg:max-w-[18rem]";