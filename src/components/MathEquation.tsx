/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";
import katex from "katex";

interface MathEquationProps {
  math: string;
  block?: boolean;
  section?: string;
  title?: string;
  subValue?: string; // Optional raw variable value breakdown for engineer clarity
}

export default function MathEquation({ math, block = true, section, title, subValue }: MathEquationProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: block,
        throwOnError: false,
      });
    } catch (e) {
      console.error("KaTeX failed to parse:", math, e);
      return math;
    }
  }, [math, block]);

  return (
    <div className="my-5 p-5 bg-slate-50 dark:bg-slate-900/50 border-2 border-slate-200 dark:border-slate-700 rounded-lg shadow-xs space-y-3 break-inside-avoid">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b-2 border-slate-200 dark:border-slate-700">
        {title && (
          <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
            {title}
          </span>
        )}
        {section && (
          <span className="text-[11px] px-2.5 py-0.5 font-mono font-black bg-slate-900 text-white dark:bg-slate-100 dark:text-black border border-slate-800 rounded uppercase tracking-wide leading-none p-1.5 inline-flex items-center justify-center text-center">
            {section}
          </span>
        )}
      </div>
      
      {/* Mathematical expression with larger font size */}
      <div 
        className={`py-4 overflow-x-auto text-slate-950 dark:text-white font-sans leading-none ${
          block 
            ? "text-lg md:text-xl flex justify-center text-center font-semibold px-2" 
            : "text-base font-semibold inline-block"
        }`}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {subValue && (
        <div className="pt-3 border-t border-dashed border-slate-300 dark:border-slate-700 font-mono text-sm text-slate-800 dark:text-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <span className="font-sans text-[11px] uppercase font-black text-slate-900 dark:text-slate-100 bg-slate-200 dark:bg-slate-800 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 shrink-0">
            Parameter breakdown
          </span>
          <span className="text-slate-950 dark:text-white font-bold bg-white dark:bg-slate-800 px-3.5 py-2 rounded border-2 border-slate-300 dark:border-slate-600 tracking-wide break-all self-start md:self-auto">
            {subValue}
          </span>
        </div>
      )}
    </div>
  );
}
