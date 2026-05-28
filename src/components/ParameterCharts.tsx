/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { TankInputs, CalculationResults } from "../types";
import { 
  TrendingUp
} from "lucide-react";

interface ParameterChartsProps {
  inputs: TankInputs;
  results: CalculationResults;
}

export default function ParameterCharts({ inputs, results }: ParameterChartsProps) {
  const currentRatio = inputs.L / inputs.H_L;

  // Standard limits of the plot from Fig 9.2 & 9.3
  const minX = 0.5;
  const maxX = 8.0;

  // INCREASED Grid / Dimension definitions
  const graphW = 550; // Increased from 420
  const graphH = 260; // Increased from 180
  const padL = 55;   // Increased from 45
  const padR = 25;   // Increased from 20
  const padT = 20;   // Increased from 15
  const padB = 40;   // Increased from 30

  const totalW = graphW + padL + padR;
  const totalH = graphH + padT + padB;

  // Helper coordinate mapping
  const getXCoord = (valX: number) => {
    const fract = (valX - minX) / (maxX - minX);
    return padL + fract * graphW;
  };

  const getYCoord = (valY: number, minY = 0.0, maxY = 1.0) => {
    const fract = (valY - minY) / (maxY - minY);
    return padT + (1 - fract) * graphH;
  };

  // Generate curves samples (X from 0.5 to 8.0)
  const stepsCount = 100;
  const points: { x: number; wi_wl: number; wc_wl: number; hi_hl: number; hc_hl: number }[] = [];
  
  for (let i = 0; i <= stepsCount; i++) {
    const rx = minX + (i / stepsCount) * (maxX - minX);
    
    // Wi/WL
    const wi = Math.tanh(0.866 * rx) / (0.866 * rx);
    
    // Wc/WL
    const wc = 0.264 * rx * Math.tanh(3.16 / rx);

    // hi/HL
    let hi = rx < 1.333 ? 0.5 - 0.09375 * rx : 0.375;

    // hc/HL
    const term = 3.16 / rx;
    const cosh_val = Math.cosh(term);
    const sinh_val = Math.sinh(term);
    let hc = 1.0;
    if (sinh_val !== 0) {
      hc = 1.0 - (cosh_val - 1) / (term * sinh_val);
    } else {
      hc = 0.375;
    }

    points.push({ x: rx, wi_wl: wi, wc_wl: wc, hi_hl: hi, hc_hl: hc });
  }

  // Generate SVG path definitions for Mass factors (Fig 9.2)
  const wiWlPath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${getXCoord(p.x)} ${getYCoord(p.wi_wl)}`).join(" ");
  const wcWlPath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${getXCoord(p.x)} ${getYCoord(p.wc_wl)}`).join(" ");

  // Generate SVG path definitions for Height factors (Fig 9.3) (minY=0.3, maxY=0.9 for better resolution)
  const hiHlPath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${getXCoord(p.x)} ${getYCoord(p.hi_hl, 0.3, 0.9)}`).join(" ");
  const hcHlPath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${getXCoord(p.x)} ${getYCoord(p.hc_hl, 0.3, 0.9)}`).join(" ");

  // Current operating details
  const opWiWl = Math.tanh(0.866 * currentRatio) / (0.866 * currentRatio);
  const opWcWl = 0.264 * currentRatio * Math.tanh(3.16 / currentRatio);
  
  let opHiHl = currentRatio < 1.333 ? 0.5 - 0.09375 * currentRatio : 0.375;
  const opTerm = 3.16 / currentRatio;
  let opHcHl = 1.0;
  if (Math.sinh(opTerm) !== 0) {
    opHcHl = 1.0 - (Math.cosh(opTerm) - 1) / (opTerm * Math.sinh(opTerm));
  } else {
    opHcHl = 0.375;
  }

  // Draw grid helper ticks
  const xGridTicks = [0.5, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0];
  const yMassTicks = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const yHeightTicks = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

  return (
    <div className="bg-white border-2 border-slate-900 p-6 md:p-8 shadow-md space-y-8">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-4 border-slate-950 pb-4 gap-3">
        <div>
          <h3 className="text-base font-black uppercase tracking-wider text-slate-950 flex items-center gap-2">
            <TrendingUp className="w-5.5 h-5.5 text-blue-600" />
            ACI 350.3 Nomographs & Dynamic Verification
          </h3>
          <p className="text-xs text-slate-700 font-medium mt-1">Visualize reservoir hydrodynamic parameters and verify operating limits against code benchmarks.</p>
        </div>
        <div className="bg-slate-950 text-white font-mono text-xs font-black px-3 py-1.5 border-2 border-slate-950 rounded-md self-start sm:self-auto tracking-tight">
          OPERATING L/HL = {currentRatio.toFixed(3)}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">

        {/* nomograph 1: MASS COEFFICIENTS (Fig 9.2) */}
        <div className="bg-slate-50 border-2 border-slate-350 p-4 rounded-lg flex flex-col justify-between">
          <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900 font-sans">Fig. 9.2: Liquid Weights Partition Ratios</span>
            <div className="flex gap-4 text-[10px] font-bold uppercase font-mono">
              <span className="flex items-center gap-1.5"><span className="w-3.5 h-1 bg-blue-600 rounded-xs block" />W_i / W_L (Impulsive)</span>
              <span className="flex items-center gap-1.5"><span className="w-3.5 h-1 bg-purple-600 rounded-xs block" />W_c / W_L (Convective)</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-2 rounded-md">
            <svg viewBox={`0 0 ${totalW} ${totalH}`} className="w-full h-auto text-slate-400">
              {/* grid lines */}
              {xGridTicks.map(t => (
                <g key={`x-${t}`}>
                  <line x1={getXCoord(t)} y1={padT} x2={getXCoord(t)} y2={padT + graphH} stroke="#f1f5f9" strokeWidth="1" />
                  <line x1={getXCoord(t)} y1={padT} x2={getXCoord(t)} y2={padT + graphH} stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="2,2" />
                  <text x={getXCoord(t)} y={padT + graphH + 16} textAnchor="middle" className="text-[11px] font-mono font-black fill-slate-800">{t}</text>
                </g>
              ))}
              
              {yMassTicks.map(t => (
                <g key={`y-${t}`}>
                  <line x1={padL} y1={getYCoord(t)} x2={padL + graphW} y2={getYCoord(t)} stroke="#f1f5f9" strokeWidth="1" />
                  <line x1={padL} y1={getYCoord(t)} x2={padL + graphW} y2={getYCoord(t)} stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="2,2" />
                  <text x={padL - 8} y={getYCoord(t) + 4} textAnchor="end" className="text-[11px] font-mono font-black fill-slate-800">{t.toFixed(1)}</text>
                </g>
              ))}

              {/* Axis */}
              <line x1={padL} y1={padT + graphH} x2={padL + graphW} y2={padT + graphH} stroke="#1e293b" strokeWidth="2" />
              <line x1={padL} y1={padT} x2={padL} y2={padT + graphH} stroke="#1e293b" strokeWidth="2" />

              {/* Wi/WL Line */}
              <path d={wiWlPath} fill="none" stroke="#2563eb" strokeWidth="3.5" />
              {/* Wc/WL Line */}
              <path d={wcWlPath} fill="none" stroke="#9333ea" strokeWidth="3.5" />

              {/* USER'S OPERATING POINT */}
              {currentRatio >= minX && currentRatio <= maxX && (
                <g>
                  {/* Vertical position indicator */}
                  <line
                     x1={getXCoord(currentRatio)}
                     y1={padT}
                     x2={getXCoord(currentRatio)}
                     y2={padT + graphH}
                     stroke="#16a34a"
                     strokeWidth="2"
                     strokeDasharray="3,3"
                  />
                  
                  {/* Highlight point on Wi */}
                  <circle cx={getXCoord(currentRatio)} cy={getYCoord(opWiWl)} r="7" fill="#2563eb" stroke="#ffffff" strokeWidth="2" className="shadow-sm" />
                  
                  {/* Highlight point on Wc */}
                  <circle cx={getXCoord(currentRatio)} cy={getYCoord(opWcWl)} r="7" fill="#9333ea" stroke="#ffffff" strokeWidth="2" className="shadow-sm" />

                  {/* Enhanced readable black overlay tooltip */}
                  <g>
                    <rect
                      x={getXCoord(currentRatio) + 10 > padL + graphW - 135 ? getXCoord(currentRatio) - 145 : getXCoord(currentRatio) + 10}
                      y={Math.min(padT + graphH - 55, Math.max(padT + 5, getYCoord(opWiWl) - 25))}
                      width="135"
                      height="50"
                      rx="6"
                      fill="#0f172a"
                      stroke="#1e293b"
                      strokeWidth="1.5"
                    />
                    <text
                      x={getXCoord(currentRatio) + 10 > padL + graphW - 135 ? getXCoord(currentRatio) - 77.5 : getXCoord(currentRatio) + 77.5}
                      y={Math.min(padT + graphH - 55, Math.max(padT + 5, getYCoord(opWiWl) - 25)) + 18}
                      textAnchor="middle"
                      fill="#38bdf8"
                      className="text-[11px] font-mono font-black"
                    >
                      W_i/W_L = {((opWiWl)*100).toFixed(1)}%
                    </text>
                    <text
                      x={getXCoord(currentRatio) + 10 > padL + graphW - 135 ? getXCoord(currentRatio) - 77.5 : getXCoord(currentRatio) + 77.5}
                      y={Math.min(padT + graphH - 55, Math.max(padT + 5, getYCoord(opWiWl) - 25)) + 36}
                      textAnchor="middle"
                      fill="#e9d5ff"
                      className="text-[11px] font-mono font-black"
                    >
                      W_c/W_L = {((opWcWl)*100).toFixed(1)}%
                    </text>
                  </g>
                </g>
              )}
              
              {/* x Axis label */}
              <text x={padL + graphW/2} y={totalH - 4} textAnchor="middle" className="text-[11px] font-bold uppercase tracking-wider fill-slate-800 font-mono">Aspect Ratio L / H_L</text>
            </svg>
          </div>
        </div>

        {/* nomograph 2: HEIGHT FACTORS (Fig 9.3) */}
        <div className="bg-slate-50 border-2 border-slate-350 p-4 rounded-lg flex flex-col justify-between">
          <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900 font-sans">Fig. 9.3: Heights to Dynamic Centers</span>
            <div className="flex gap-4 text-[10px] font-bold uppercase font-mono">
              <span className="flex items-center gap-1.5"><span className="w-3.5 h-1 bg-blue-600 rounded-xs block" />h_i / H_L (Impulsive)</span>
              <span className="flex items-center gap-1.5"><span className="w-3.5 h-1 bg-purple-600 rounded-xs block" />h_c / H_L (Convective)</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-2 rounded-md">
            <svg viewBox={`0 0 ${totalW} ${totalH}`} className="w-full h-auto text-slate-400">
              {/* grid lines */}
              {xGridTicks.map(t => (
                <g key={`x-${t}`}>
                  <line x1={getXCoord(t)} y1={padT} x2={getXCoord(t)} y2={padT + graphH} stroke="#f1f5f9" strokeWidth="1" />
                  <line x1={getXCoord(t)} y1={padT} x2={getXCoord(t)} y2={padT + graphH} stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="2,2" />
                  <text x={getXCoord(t)} y={padT + graphH + 16} textAnchor="middle" className="text-[11px] font-mono font-black fill-slate-800">{t}</text>
                </g>
              ))}
              
              {yHeightTicks.map(t => (
                <g key={`y-${t}`}>
                  <line x1={padL} y1={getYCoord(t, 0.3, 0.9)} x2={padL + graphW} y2={getYCoord(t, 0.3, 0.9)} stroke="#f1f5f9" strokeWidth="1" />
                  <line x1={padL} y1={getYCoord(t, 0.3, 0.9)} x2={padL + graphW} y2={getYCoord(t, 0.3, 0.9)} stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="2,2" />
                  <text x={padL - 8} y={getYCoord(t, 0.3, 0.9) + 4} textAnchor="end" className="text-[11px] font-mono font-black fill-slate-800">{t.toFixed(1)}</text>
                </g>
              ))}

              {/* Axis */}
              <line x1={padL} y1={padT + graphH} x2={padL + graphW} y2={padT + graphH} stroke="#1e293b" strokeWidth="2" />
              <line x1={padL} y1={padT} x2={padL} y2={padT + graphH} stroke="#1e293b" strokeWidth="2" />

              {/* hi/HL Line */}
              <path d={hiHlPath} fill="none" stroke="#2563eb" strokeWidth="3.5" />
              {/* hc/HL Line */}
              <path d={hcHlPath} fill="none" stroke="#9333ea" strokeWidth="3.5" />

              {/* USER'S OPERATING POINT */}
              {currentRatio >= minX && currentRatio <= maxX && (
                <g>
                  {/* Vertical position indicator */}
                  <line
                     x1={getXCoord(currentRatio)}
                     y1={padT}
                     x2={getXCoord(currentRatio)}
                     y2={padT + graphH}
                     stroke="#16a34a"
                     strokeWidth="2"
                     strokeDasharray="3,3"
                  />
                  
                  {/* Highlight point on hi/HL */}
                  <circle cx={getXCoord(currentRatio)} cy={getYCoord(opHiHl, 0.3, 0.9)} r="7" fill="#2563eb" stroke="#ffffff" strokeWidth="2" className="shadow-sm" />
                  
                  {/* Highlight point on hc/HL */}
                  <circle cx={getXCoord(currentRatio)} cy={getYCoord(opHcHl, 0.3, 0.9)} r="7" fill="#9333ea" stroke="#ffffff" strokeWidth="2" className="shadow-sm" />

                  {/* Enhanced readable black overlay tooltip */}
                  <g>
                    <rect
                      x={getXCoord(currentRatio) + 10 > padL + graphW - 135 ? getXCoord(currentRatio) - 145 : getXCoord(currentRatio) + 10}
                      y={Math.min(padT + graphH - 55, Math.max(padT + 5, getYCoord(opHcHl, 0.3, 0.9) - 25))}
                      width="135"
                      height="50"
                      rx="6"
                      fill="#0f172a"
                      stroke="#1e293b"
                      strokeWidth="1.5"
                    />
                    <text
                      x={getXCoord(currentRatio) + 10 > padL + graphW - 135 ? getXCoord(currentRatio) - 77.5 : getXCoord(currentRatio) + 77.5}
                      y={Math.min(padT + graphH - 55, Math.max(padT + 5, getYCoord(opHcHl, 0.3, 0.9) - 25)) + 18}
                      textAnchor="middle"
                      fill="#38bdf8"
                      className="text-[11px] font-mono font-black"
                    >
                      h_i/H_L = {(opHiHl).toFixed(3)}
                    </text>
                    <text
                      x={getXCoord(currentRatio) + 10 > padL + graphW - 135 ? getXCoord(currentRatio) - 77.5 : getXCoord(currentRatio) + 77.5}
                      y={Math.min(padT + graphH - 55, Math.max(padT + 5, getYCoord(opHcHl, 0.3, 0.9) - 25)) + 36}
                      textAnchor="middle"
                      fill="#e9d5ff"
                      className="text-[11px] font-mono font-black"
                    >
                      h_c/H_L = {(opHcHl).toFixed(3)}
                    </text>
                  </g>
                </g>
              )}
              
              {/* x Axis label */}
              <text x={padL + graphW/2} y={totalH - 4} textAnchor="middle" className="text-[11px] font-bold uppercase tracking-wider fill-slate-800 font-mono">Aspect Ratio L / H_L</text>
            </svg>
          </div>
        </div>

      </div>

    </div>
  );
}
