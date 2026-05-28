/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from "react";
import { TankInputs, CalculationResults } from "./types";
import { calculateSeismic } from "./seismicMath";
import SeismicInputs from "./components/SeismicInputs";
import TankDiagram from "./components/TankDiagram";
import ParameterCharts from "./components/ParameterCharts";
import SeismicReport from "./components/SeismicReport";
import { 
  Calculator, 
  Waves, 
  ShieldCheck, 
  Compass,
  Download,
  Loader2
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Standard preset dictionary
const PRESETS: Record<string, TankInputs> = {
  reservoir: {
    unitSystem: "US",
    methodology: "ACI_350_3_01",
    L: 60,
    B: 40,
    H_L: 16,
    H_w: 20,
    t_w: 14,
    t_r: 8,
    w_add_roof: 40,
    f_c: 4000,
    gamma_c: 150,
    gamma_L: 62.4,
    zone: "3",
    soilType: "B",
    importance: "emergency",
    structureType: "fixed_or_hinged",
    buriedStatus: "on_grade",
    S_s: 1.50,
    S_1: 0.60,
    F_a: 1.2,
    F_v: 1.5,
    T_L: 8.0,
    riskCategory: "II",
  },
  industrial: {
    unitSystem: "US",
    methodology: "ACI_350_3_01",
    L: 40,
    B: 30,
    H_L: 12,
    H_w: 14,
    t_w: 16,
    t_r: 0,
    w_add_roof: 0,
    f_c: 4500,
    gamma_c: 150,
    gamma_L: 64,
    zone: "2B",
    soilType: "C",
    importance: "standard",
    structureType: "unanchored",
    buriedStatus: "buried",
    S_s: 1.00,
    S_1: 0.40,
    F_a: 1.2,
    F_v: 1.6,
    T_L: 8.0,
    riskCategory: "II",
  },
  chemical: {
    unitSystem: "SI",
    methodology: "ACI_350_3_01",
    L: 8,
    B: 6,
    H_L: 4,
    H_w: 4.8,
    t_w: 350,
    t_r: 200,
    w_add_roof: 1.5,
    f_c: 28,
    gamma_c: 23.56,
    gamma_L: 11.5,
    zone: "4",
    soilType: "D",
    importance: "hazardous",
    structureType: "fixed_or_hinged",
    buriedStatus: "on_grade",
    S_s: 1.80,
    S_1: 0.75,
    F_a: 1.0,
    F_v: 1.5,
    T_L: 12.0,
    riskCategory: "III",
  }
};

export default function App() {
  const [inputs, setInputs] = useState<TankInputs>(PRESETS.reservoir);
  const [pdfProgress, setPdfProgress] = useState<string | null>(null);
  const triggerPdfDownloadRef = useRef<(() => void) | null>(null);

  // Compute results dynamically whenever inputs update
  const results = useMemo(() => {
    return calculateSeismic(inputs);
  }, [inputs]);

  const handleLoadPreset = (presetName: string) => {
    if (PRESETS[presetName]) {
      setInputs(PRESETS[presetName]);
    }
  };

  const handleGlobalDownloadPDF = () => {
    if (triggerPdfDownloadRef.current) {
      triggerPdfDownloadRef.current();
    } else {
      console.warn("PDF dynamic generator is not fully loaded in DOM.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] print:bg-white pb-12 selection:bg-[#007AFF]/10 selection:text-[#007AFF]" style={{ fontFamily: "-apple-system, 'SF Pro Text', 'Helvetica Neue', sans-serif" }}>
      
      {/* Upper Navigation Bar */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-black/[0.06] sticky top-0 z-40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[52px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#1D1D1F] rounded-[10px] flex items-center justify-center text-white">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[13px] font-semibold text-[#1D1D1F] tracking-[-0.01em]">Seismic Tank Calculator</h1>
                <span className="text-[10px] bg-[#F5F5F7] text-[#6E6E73] font-medium px-2 py-0.5 rounded-full leading-none">
                  {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"}
                </span>
              </div>
              <p className="text-[11px] text-[#86868B] font-normal tracking-normal">Rectangular Concrete Tank · Base Shear & Overturning Moment</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2.5">
            <Button
              onClick={handleGlobalDownloadPDF}
              variant="default"
              size="sm"
              className="flex items-center gap-1.5 transition-all text-[12px] font-semibold bg-[#007AFF] text-white hover:bg-[#0071E3] h-8 rounded-full cursor-pointer select-none px-4"
              disabled={pdfProgress !== null}
            >
              {pdfProgress ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
                  <span className="text-[11px]">{pdfProgress}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download PDF</span>
                </>
              )}
            </Button>
            
            <div className="h-4 w-px bg-black/[0.08] hidden sm:block"></div>
            <div className="hidden sm:flex items-center gap-1.5 text-[#34C759] font-medium text-[11px] py-1.5 px-3 bg-[#34C759]/[0.08] rounded-full select-none">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Code Compliant</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container Stage */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-4">
        
        {/* Top welcome explanation card */}
        <Card className="border-black/[0.06] bg-white rounded-2xl print:hidden" style={{ boxShadow: '0 0 0 0.5px rgba(0,0,0,0.03), 0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)' }}>
          <CardContent className="p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-2">
              <h2 className="text-[14px] font-semibold text-[#1D1D1F] flex items-center gap-2 tracking-[-0.01em]">
                <Waves className="w-4 h-4 text-[#007AFF]" />
                Hydrodynamic Sloshing & Impulsive Estimator
              </h2>
              <p className="text-[12px] text-[#86868B] leading-[1.6] max-w-3xl font-normal">
                Per {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"}, fluid inside storage structures separates into an <strong className="text-[#1D1D1F] font-medium">impulsive component</strong> (vibrating in-phase with walls) and a <strong className="text-[#1D1D1F] font-medium">convective component</strong> (sloshing out-of-phase on virtual springs). This tool calculates peak base shear, wall moments, and overturning moments.
              </p>
            </div>
            
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-[11px] text-[#6E6E73] font-medium shrink-0 flex items-center justify-center gap-1.5 bg-[#F5F5F7] py-2 px-3.5 rounded-full select-none">
                <Compass className="w-3.5 h-3.5 text-[#86868B]" />
                Municipal Engineering
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Layout Grid: Left holds inputs, Right holds diagram */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:block print:space-y-6">
          
          {/* Inputs Section */}
          <section className="space-y-6 print:hidden">
            <SeismicInputs
              inputs={inputs}
              onChange={setInputs}
              onLoadPreset={handleLoadPreset}
            />
          </section>

          {/* Interactive Visual Block & Diagram */}
          <section className="space-y-6 lg:sticky lg:top-20 print:hidden">
            <div className="h-full">
              <TankDiagram
                inputs={inputs}
                results={results}
              />
            </div>
          </section>
        </div>

        {/* Dynamic Parameter Charts (Full-Width) */}
        <div className="print:hidden">
          <ParameterCharts
            inputs={inputs}
            results={results}
          />
        </div>

        {/* Audit Submittal Calculation Report */}
        <section className="col-span-full">
          <SeismicReport
            inputs={inputs}
            results={results}
            pdfProgress={pdfProgress}
            setPdfProgress={setPdfProgress}
            triggerPdfDownloadRef={triggerPdfDownloadRef}
          />
        </section>
        
      </main>

      {/* Bottom Footer */}
      <footer className="mt-12 text-center text-[11px] text-[#86868B] max-w-7xl mx-auto px-4 print:hidden font-normal">
        <p>© 2026 Seismic Design Tool · {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"} · Rectangular Concrete Tank</p>
      </footer>

    </div>
  );
}
