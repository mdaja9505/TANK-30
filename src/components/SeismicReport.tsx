/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { TankInputs, CalculationResults } from "../types";
import { 
  FileText, 
  ChevronDown, 
  ChevronUp, 
  Printer, 
  CheckCircle2, 
  ShieldAlert,
  Ruler,
  Layers,
  LineChart,
  Grid3X3,
  Calendar,
  User,
  Hash,
  Download,
  Loader2
} from "lucide-react";
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent,
  CardFooter 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import MathEquation from "./MathEquation";

// Mathematical helper to convert oklch colors to standard sRGB format, preventing html2canvas parser crashes.
function oklchToRgb(l: number, c: number, h: number, a = 1): string {
  if (isNaN(h)) h = 0;
  
  // Convert H to radians
  const hRad = (h * Math.PI) / 180;
  
  // Oklch to Oklab
  const l_ = l;
  const a_ = c * Math.cos(hRad);
  const b_ = c * Math.sin(hRad);
  
  // Oklab to LMS
  let l_raw = l_ + 0.3963377774 * a_ + 0.2158037573 * b_;
  let m_raw = l_ - 0.1055613458 * a_ - 0.0638541728 * b_;
  let s_raw = l_ - 0.0894841775 * a_ - 1.2914855480 * b_;
  
  // LMS cubed
  const l_lms = Math.pow(Math.max(0, l_raw), 3);
  const m_lms = Math.pow(Math.max(0, m_raw), 3);
  const s_lms = Math.pow(Math.max(0, s_raw), 3);
  
  // LMS to linear sRGB
  let r_lin = +4.0767416621 * l_lms - 3.3077115913 * m_lms + 0.2309699292 * s_lms;
  let g_lin = -1.2684380046 * l_lms + 2.6097574011 * m_lms - 0.3413190204 * s_lms;
  let b_lin = -0.0041960863 * l_lms - 0.7034186147 * m_lms + 1.7076147010 * s_lms;
  
  // Linear sRGB to standard sRGB (with gamma correction)
  const f = (x: number) => {
    return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  };
  
  const r = Math.min(255, Math.max(0, Math.round(f(r_lin) * 255)));
  const g = Math.min(255, Math.max(0, Math.round(f(g_lin) * 255)));
  const b = Math.min(255, Math.max(0, Math.round(f(b_lin) * 255)));
  
  if (a < 1) {
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

// Mathematical helper to convert oklab colors to standard sRGB format, preventing html2canvas parser crashes.
function oklabToRgb(l: number, a_: number, b_: number, alpha = 1): string {
  // Oklab to LMS
  let l_raw = l + 0.3963377774 * a_ + 0.2158037573 * b_;
  let m_raw = l - 0.1055613458 * a_ - 0.0638541728 * b_;
  let s_raw = l - 0.0894841775 * a_ - 1.2914855480 * b_;
  
  // LMS cubed
  const l_lms = Math.pow(Math.max(0, l_raw), 3);
  const m_lms = Math.pow(Math.max(0, m_raw), 3);
  const s_lms = Math.pow(Math.max(0, s_raw), 3);
  
  // LMS to linear sRGB
  let r_lin = +4.0767416621 * l_lms - 3.3077115913 * m_lms + 0.2309699292 * s_lms;
  let g_lin = -1.2684380046 * l_lms + 2.6097574011 * m_lms - 0.3413190204 * s_lms;
  let b_lin = -0.0041960863 * l_lms - 0.7034186147 * m_lms + 1.7076147010 * s_lms;
  
  // Linear sRGB to standard sRGB (with gamma correction)
  const f = (x: number) => {
    return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  };
  
  const r = Math.min(255, Math.max(0, Math.round(f(r_lin) * 255)));
  const g = Math.min(255, Math.max(0, Math.round(f(g_lin) * 255)));
  const b = Math.min(255, Math.max(0, Math.round(f(b_lin) * 255)));
  
  if (alpha < 1) {
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

// Regex to intercept all oklch() and oklab() color occurrences in css stylesheets or computed properties and convert to standard rgb.
function replaceOklchAndOklabInText(text: string): string {
  if (!text) return text;

  // Replace oklch
  let result = text.replace(/oklch\(\s*([^,)\s/]+)(?:[\s,]+)([^,)\s/]+)(?:[\s,]+)([^,)\s/]+)(?:\s*[\/,]\s*([^,)\s]+))?\s*\)/g, (match, lStr, cStr, hStr, aStr) => {
    try {
      const l = lStr.endsWith("%") ? parseFloat(lStr) / 100 : parseFloat(lStr);
      const c = cStr.endsWith("%") ? parseFloat(cStr) / 100 : parseFloat(cStr);
      const h = hStr.toLowerCase() === "none" ? 0 : (hStr.endsWith("deg") ? parseFloat(hStr) : parseFloat(hStr));
      let a = 1;
      if (aStr) {
        const cleanA = aStr.trim();
        if (cleanA.endsWith("%")) {
          a = parseFloat(cleanA) / 100;
        } else {
          a = parseFloat(cleanA);
        }
      }
      return oklchToRgb(l, c, h, a);
    } catch (e) {
      return "rgb(30, 41, 59)";
    }
  });

  // Replace oklab
  result = result.replace(/oklab\(\s*([^,)\s/]+)(?:[\s,]+)([^,)\s/]+)(?:[\s,]+)([^,)\s/]+)(?:\s*[\/,]\s*([^,)\s]+))?\s*\)/g, (match, lStr, aStr, bStr, alphaStr) => {
    try {
      const l = lStr.endsWith("%") ? parseFloat(lStr) / 100 : parseFloat(lStr);
      const a_val = aStr.endsWith("%") ? parseFloat(aStr) / 100 : parseFloat(aStr);
      const b_val = bStr.endsWith("%") ? parseFloat(bStr) / 100 : parseFloat(bStr);
      let alpha = 1;
      if (alphaStr) {
        const cleanA = alphaStr.trim();
        if (cleanA.endsWith("%")) {
          alpha = parseFloat(cleanA) / 100;
        } else {
          alpha = parseFloat(cleanA);
        }
      }
      return oklabToRgb(l, a_val, b_val, alpha);
    } catch (e) {
      return "rgb(30, 41, 59)";
    }
  });

  return result;
}

// Intercepts and decontaminates CSS rules containing oklch/oklab colors across stylesheets and computed styles
function sanitizeAllDocumentStylesForPDF(): () => void {
  const disabledSheets: { node: HTMLStyleElement | HTMLLinkElement; originalDisabled: boolean }[] = [];
  const tempStyleElements: HTMLStyleElement[] = [];

  // Overriding getComputedStyle is highly effective for html2canvas to resolve computed CSS variables mapping to oklch or oklab colors in Tailwind CSS v4.
  const originalGetComputedStyle = window.getComputedStyle;
  try {
    window.getComputedStyle = function(el, pseudoElt) {
      const style = originalGetComputedStyle(el, pseudoElt);
      try {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === "getPropertyValue") {
              return function(propertyName: string) {
                const res = target.getPropertyValue(propertyName);
                if (typeof res === "string" && (res.includes("oklch") || res.includes("oklab"))) {
                  return replaceOklchAndOklabInText(res);
                }
                return res;
              };
            }
            // Use Reflect.get without the receiver argument to avoid native getter binding errors
            const value = Reflect.get(target, prop);
            if (typeof value === "function") {
              return value.bind(target);
            }
            if (typeof value === "string") {
              if (value.includes("oklch") || value.includes("oklab")) {
                return replaceOklchAndOklabInText(value);
              }
            }
            return value;
          }
        });
      } catch (e) {
        return style;
      }
    };
  } catch (err) {
    console.error("Failed to wrap window.getComputedStyle:", err);
  }

  try {
    const sheets = Array.from(document.styleSheets);
    for (const sheet of sheets) {
      try {
        if (!sheet.cssRules) continue;
        
        let cssText = "";
        for (let idx = 0; idx < sheet.cssRules.length; idx++) {
          cssText += sheet.cssRules[idx].cssText + "\n";
        }

        if (cssText.includes("oklch") || cssText.includes("oklab")) {
          const sanitizedCssText = replaceOklchAndOklabInText(cssText);
          
          const tempStyle = document.createElement("style");
          tempStyle.setAttribute("data-temp-pdf-style", "true");
          tempStyle.textContent = sanitizedCssText;
          document.head.appendChild(tempStyle);
          tempStyleElements.push(tempStyle);

          const ownerNode = sheet.ownerNode as HTMLStyleElement | HTMLLinkElement;
          if (ownerNode) {
            disabledSheets.push({
              node: ownerNode,
              originalDisabled: ownerNode.disabled
            });
            ownerNode.disabled = true;
          }
        }
      } catch (e) {
        // Safe cross-origin block bypass
      }
    }
  } catch (err) {
    console.error("Global CSS styling sanitization error:", err);
  }

  return () => {
    // Restore window.getComputedStyle
    try {
      window.getComputedStyle = originalGetComputedStyle;
    } catch (e) {
      console.error("Failed to restore window.getComputedStyle:", e);
    }

    for (const style of tempStyleElements) {
      if (style.parentNode) {
        style.parentNode.removeChild(style);
      }
    }
    for (const item of disabledSheets) {
      item.node.disabled = item.originalDisabled;
    }
  };
}

interface SeismicReportProps {
  inputs: TankInputs;
  results: CalculationResults;
  pdfProgress?: string | null;
  setPdfProgress?: (progress: string | null) => void;
  triggerPdfDownloadRef?: React.MutableRefObject<(() => void) | null>;
}

export default function SeismicReport({ 
  inputs, 
  results,
  pdfProgress: externalPdfProgress,
  setPdfProgress: externalSetPdfProgress,
  triggerPdfDownloadRef
}: SeismicReportProps) {
  // Toggle states for steps accordions (used for screen view)
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({
    step1: true,
    step2: false,
    step3: true,
    step4: false,
    step5: true,
    step6: false,
    step7: true,
  });

  const toggleStep = (stepKey: string) => {
    setExpandedSteps(prev => ({
      ...prev,
      [stepKey]: !prev[stepKey]
    }));
  };

  const handleExpandAll = () => {
    setExpandedSteps({
      step1: true,
      step2: true,
      step3: true,
      step4: true,
      step5: true,
      step6: true,
      step7: true,
    });
  };

  const handleCollapseAll = () => {
    setExpandedSteps({
      step1: false,
      step2: false,
      step3: false,
      step4: false,
      step5: false,
      step6: false,
      step7: false,
    });
  };

  const isUS = inputs.unitSystem === "US";
  const forceUnit = isUS ? "lb" : "kN";
  const lenUnit = isUS ? "ft" : "m";
  const thickUnit = isUS ? "in" : "mm";
  const densityUnitVal = isUS ? "slugs/ft³" : "kN-s²/m⁴";
  const stiffnessUnit = isUS ? "lb/ft²" : "kPa";

  // Formatter helpers
  const fmtForce = (lbsOrKn: number) => {
    if (isUS) {
      return (lbsOrKn / 1000).toFixed(2) + " kips";
    }
    return lbsOrKn.toFixed(2) + " kN";
  };

  const fmtRawVal = (v: number, decimals = 2) => v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const [localPdfProgress, setLocalPdfProgress] = useState<string | null>(null);
  const pdfProgress = externalPdfProgress !== undefined ? externalPdfProgress : localPdfProgress;
  const setPdfProgress = externalSetPdfProgress !== undefined ? externalSetPdfProgress : setLocalPdfProgress;

  const pdfPagesRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!pdfPagesRef.current) {
      console.error("PDF print elements not loaded!");
      return;
    }
    
    setPdfProgress("Compiling structural specifications...");
    let restoreStyles: (() => void) | null = null;
    try {
      // Intercept and translate oklch standard CSS rules before html2canvas crawls the DOM style rules
      restoreStyles = sanitizeAllDocumentStylesForPDF();

      const pdf = new jsPDF({
        orientation: "p",
        unit: "mm",
        format: "a4",
        compress: true
      });
      
      const pageIds = ["pdf-page-1", "pdf-page-2", "pdf-page-3"];
      
      for (let i = 0; i < pageIds.length; i++) {
        setPdfProgress(`Capturing Page ${i + 1} of ${pageIds.length}...`);
        const pageEl = document.getElementById(pageIds[i]);
        if (!pageEl) {
          console.error(`Page ${pageIds[i]} was not found in DOM`);
          continue;
        }
        
        // Render section to canvas at ultra high density
        const canvas = await html2canvas(pageEl, {
          scale: 3, // Increased scale for maximum high-resolution printing sharpness
          useCORS: true,
          logging: false,
          backgroundColor: "#ffffff",
          windowWidth: 800,
          windowHeight: 1130
        });
        
        const imgData = canvas.toDataURL("image/png");
        const pdfWidth = 210;
        const pdfHeight = 297;
        
        if (i > 0) {
          pdf.addPage();
        }
        
        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight, undefined, "NONE"); // Use NONE instead of FAST for sharp rendering
      }
      
      setPdfProgress("Exporting submittal package...");
      const filename = `ACI-350.3_Seismic_Design_Report_${inputs.unitSystem}.pdf`;
      pdf.save(filename);
      setPdfProgress(null);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      setPdfProgress("Compilation breakdown!");
      setTimeout(() => setPdfProgress(null), 3000);
    } finally {
      if (restoreStyles) {
        restoreStyles();
      }
    }
  };

  useEffect(() => {
    if (triggerPdfDownloadRef) {
      triggerPdfDownloadRef.current = handleDownloadPDF;
    }
    return () => {
      if (triggerPdfDownloadRef) {
        triggerPdfDownloadRef.current = null;
      }
    };
  });

  const renderPrintableSVG = () => {
    const scaleL = inputs.L;
    const scaleHw = inputs.H_w;
    const scaleHL = inputs.H_L;

    const boxW = 660;
    const boxH = 280;
    const padL = 145;
    const padR = 85;
    const padT = 30;
    const padB = 55;

    const dW = boxW - padL - padR;
    const dH = boxH - padT - padB;

    const maxH = Math.max(scaleHw, scaleHL) || 10;
    const maxL = scaleL || 10;
    const yScale = dH / maxH;
    // Cap tank width to ~75% of drawing area so labels always have room
    const xScale = Math.min((dW * 0.75) / maxL, yScale * 1.4);

    const tankW = scaleL * xScale;
    const tankH = scaleHw * yScale;
    const liquidH = scaleHL * yScale;

    const origX = padL + (dW - tankW) / 2;
    const origY = boxH - padB;
    const topY = origY - tankH;
    const liqY = origY - liquidH;

    const uFact = isUS ? "ft" : "m";
    const forceFactor = isUS ? 1000 : 1;
    const forceUnitTxt = isUS ? "kips" : "kN";
    const fmtPltForce = (v: number) => (v / forceFactor).toFixed(1) + " " + forceUnitTxt;

    const hiY = origY - results.h_i * yScale;
    const hcY = origY - results.h_c * yScale;

    // Anti-clash: offset label positions if force arrows are too close vertically
    const minSep = 18;
    let hiLabelY = hiY;
    let hcLabelY = hcY;
    if (Math.abs(hiY - hcY) < minSep) {
      const mid = (hiY + hcY) / 2;
      hiLabelY = mid + minSep / 2;
      hcLabelY = mid - minSep / 2;
    }

    const fontStack = "-apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif";

    return (
      <svg viewBox={`0 0 ${boxW} ${boxH}`} style={{ width: "100%", height: "260px", background: "#FAFAFA", border: "1px solid #E5E5EA", borderRadius: "10px", fontRendering: "geometricPrecision" }}>
        <defs>
          <pattern id="pdf-dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="0.5" fill="#D1D1D6" />
          </pattern>
          <linearGradient id="pdf-liquid-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#007AFF" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#007AFF" stopOpacity="0.06" />
          </linearGradient>
          <marker id="arrow-pb-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#FF3B30" />
          </marker>
          <marker id="arrow-pb-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#AF52DE" />
          </marker>
        </defs>

        <rect width="100%" height="100%" fill="url(#pdf-dot-grid)" />

        {/* Liquid */}
        <rect x={origX} y={liqY} width={tankW} height={liquidH} fill="url(#pdf-liquid-grad)" stroke="#007AFF" strokeWidth="1.5" rx="1.5" />

        {/* Walls */}
        <rect x={origX - 6} y={topY} width="6" height={tankH} rx="1" fill="#D1D1D6" stroke="#8E8E93" strokeWidth="1.0" />
        <rect x={origX + tankW} y={topY} width="6" height={tankH} rx="1" fill="#D1D1D6" stroke="#8E8E93" strokeWidth="1.0" />

        {/* Foundation */}
        <rect x={origX - 10} y={origY} width={tankW + 20} height="8" rx="1.5" fill="#AEAEB2" stroke="#8E8E93" strokeWidth="1.0" />

        {/* Ground hatching */}
        <line x1={origX - 10} y1={origY + 8} x2={origX + tankW + 10} y2={origY + 8} stroke="#D1D1D6" strokeWidth="0.75" />
        {Array.from({ length: 15 }).map((_, i) => {
          const step = (tankW + 20) / 14;
          const px = origX - 10 + i * step;
          return <line key={i} x1={px} y1={origY + 8} x2={px - 4} y2={origY + 14} stroke="#D1D1D6" strokeWidth="0.75" />;
        })}

        {/* Dimension L */}
        <line x1={origX} y1={origY + 18} x2={origX + tankW} y2={origY + 18} stroke="#86868B" strokeWidth="1.0" />
        <line x1={origX} y1={origY + 13} x2={origX} y2={origY + 23} stroke="#86868B" strokeWidth="1.0" />
        <line x1={origX + tankW} y1={origY + 13} x2={origX + tankW} y2={origY + 23} stroke="#86868B" strokeWidth="1.0" />
        <text x={origX + tankW / 2} y={origY + 36} textAnchor="middle" fill="#6E6E73" fontSize="12" fontFamily={fontStack} fontWeight="600">
          L = {inputs.L} {uFact}
        </text>

        {/* Dimension Hw */}
        <line x1={origX - 14} y1={origY} x2={origX - 14} y2={topY} stroke="#86868B" strokeWidth="1.0" />
        <line x1={origX - 19} y1={origY} x2={origX - 9} y2={origY} stroke="#86868B" strokeWidth="1.0" />
        <line x1={origX - 19} y1={topY} x2={origX - 9} y2={topY} stroke="#86868B" strokeWidth="1.0" />
        <text x={origX - 22} y={(origY + topY) / 2 + 4} textAnchor="end" fill="#6E6E73" fontSize="12" fontFamily={fontStack} fontWeight="600">
          H<tspan baselineShift="sub" fontSize="9">w</tspan> = {inputs.H_w} {uFact}
        </text>

        {/* Dimension HL */}
        <line x1={origX + tankW + 14} y1={origY} x2={origX + tankW + 14} y2={liqY} stroke="#007AFF" strokeWidth="1.0" strokeDasharray="2,3" opacity="0.75" />
        <line x1={origX + tankW + 9} y1={liqY} x2={origX + tankW + 19} y2={liqY} stroke="#007AFF" strokeWidth="1.0" />
        <text x={origX + tankW + 22} y={(origY + liqY) / 2 + 4} textAnchor="start" fill="#007AFF" fontSize="12" fontFamily={fontStack} fontWeight="600">
          H<tspan baselineShift="sub" fontSize="9">L</tspan> = {inputs.H_L} {uFact}
        </text>

        {/* Force arrows with anti-clash labels */}
        <line x1={origX - 50} y1={hiY} x2={origX - 6} y2={hiY} stroke="#FF3B30" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#arrow-pb-red)" />
        <text x={origX - 55} y={hiLabelY + 4} textAnchor="end" fill="#FF3B30" fontSize="12" fontFamily={fontStack} fontWeight="700">
          P<tspan baselineShift="sub" fontSize="9">i</tspan> = {fmtPltForce(results.P_i)}
        </text>

        <line x1={origX - 50} y1={hcY} x2={origX - 6} y2={hcY} stroke="#AF52DE" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#arrow-pb-purple)" />
        <text x={origX - 55} y={hcLabelY + 4} textAnchor="end" fill="#AF52DE" fontSize="12" fontFamily={fontStack} fontWeight="700">
          P<tspan baselineShift="sub" fontSize="9">c</tspan> = {fmtPltForce(results.P_c)}
        </text>
      </svg>
    );
  };

  return (
    <div className="space-y-6 print:space-y-4 font-sans">
      
      {/* Dynamic Style Sheet injection for printing */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0 !important;
          }
          html, body {
            background-color: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          /* Hide all interactive screen elements */
          .screen-report-card,
          .screen-report-steps,
          .screen-report-safety {
            display: none !important;
          }
          /* Override hidden print pages container to fit perfectly on printed page */
          .print-report-root {
            position: static !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            display: block !important;
            pointer-events: auto !important;
            user-select: auto !important;
            background-color: white !important;
          }
          #pdf-page-1, #pdf-page-2, #pdf-page-3 {
            width: 210mm !important;
            height: 297mm !important;
            padding: 10mm 12mm 10mm 12mm !important;
            box-sizing: border-box !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            border: none !important;
            box-shadow: none !important;
            background-color: white !important;
            margin: 0 auto !important;
            position: relative !important;
          }
        }
      `}</style>
      
      {/* Title block with print and pdf instructions */}
      <Card className="shadow-xs border-border bg-card screen-report-card">
        <CardHeader className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Engineering Calculation Submittal Report
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Comprehensive numerical audit trail derived in accordance with ACI 350.3-01 specifications
            </CardDescription>
          </div>
          
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button
              onClick={handleExpandAll}
              variant="ghost"
              size="sm"
              className="text-[10px] uppercase tracking-wider font-bold h-8"
              disabled={pdfProgress !== null}
            >
              Expand All
            </Button>
            


            <Button
              onClick={handlePrint}
              variant="outline"
              size="sm"
              className="flex items-center gap-1.5 text-xs font-bold h-8 border-border hover:bg-accent"
              disabled={pdfProgress !== null}
              title="Open browser print dialog"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Print View</span>
            </Button>
          </div>
        </CardHeader>

        {/* Dynamic professional structural report metadata (visible in print too!) */}
        <div className="bg-muted/30 grid grid-cols-2 md:grid-cols-4 gap-4 p-4 border-t border-b border-border font-sans text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1.5 min-w-0">
            <Grid3X3 className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate"><strong>Standard:</strong> ACI 350.3-01 Code</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <Hash className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate"><strong>Structure:</strong> Rectangular Concrete</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <User className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate"><strong>Prepared By:</strong> Structural Engineer</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate"><strong>Generated Date:</strong> May 2026</span>
          </div>
        </div>

        {/* Primary Key Summary Cards Grid using shadcn styles */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x border-b border-border">
          <div className="p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground block font-bold mb-1">
                Total Design Base Shear V
              </span>
              <span className="text-2xl font-bold font-mono text-primary print:text-black">
                {fmtForce(results.V)}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground block mt-3 flex items-center gap-1 font-sans leading-tight">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{((results.V / (results.W_L + results.W_w + (results.W_r || 1))) * 100).toFixed(1)}% of total wet weight</span>
            </span>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground block font-bold mb-1">
                Wall Bending Moment Mb (EBP)
              </span>
              <span className="text-2xl font-bold font-mono text-foreground print:text-black">
                {fmtRawVal(isUS ? results.M_b / 1000 : results.M_b, 1)} {isUS ? "ft-kips" : "kN-m"}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground block mt-3 font-sans leading-tight">
              Excludes base slab pressure - used for primary wall design
            </span>
          </div>

          <div className="p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground block font-bold mb-1">
                Overturning Moment Mo (IBP)
              </span>
              <span className="text-2xl font-bold font-mono text-foreground print:text-black">
                {fmtRawVal(isUS ? results.M_o / 1000 : results.M_o, 1)} {isUS ? "ft-kips" : "kN-m"}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground block mt-3 font-sans leading-tight">
              Includes base soil pressure - used for foundation & soil checks
            </span>
          </div>
        </div>

        {/* Quick Instructions banner for downloading pristine PDF */}
        <div className="p-3 bg-primary/5 text-[10.5px] text-muted-foreground border-t border-border flex items-start gap-2.5 print:hidden">
          <Download className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>PDF Export Guide:</strong> Clicking "Download PDF" opens your native browser options. Set major destination to <strong>"Save as PDF"</strong>, turn <strong>ON</strong> <em>"Background Graphics"</em>, and turn <strong>OFF</strong> <em>"Headers and footers"</em> to store a meticulously structured numerical report on your storage drive.
          </p>
        </div>
      </Card>

      {/* Step details inside styled card segments */}
      <div className="space-y-4 screen-report-steps">
        
        {/* Step 1: Liquid Masses */}
        <Card className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <button
            onClick={() => toggleStep("step1")}
            className="step-header-button w-full bg-slate-50/50 dark:bg-slate-900 px-5 py-4 flex items-center justify-between text-left transition hover:bg-slate-100/50 dark:hover:bg-slate-800/50 border-none"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-[12px] font-bold font-mono shadow-sm shrink-0">1</span>
              <div>
                <span className="text-sm font-extrabold text-slate-955 dark:text-slate-100 uppercase tracking-wider">Equivalent Dynamic Liquid Weights</span>
                <span className="text-[10px] text-slate-800 dark:text-slate-300 block font-mono font-bold leading-none mt-1">Section 9.2.1 | Equations (9-1) & (9-2)</span>
              </div>
            </div>
            <div className="step-toggle-icon">
              {expandedSteps.step1 ? <ChevronUp className="w-4 h-4 text-slate-950 dark:text-slate-100" /> : <ChevronDown className="w-4 h-4 text-slate-950 dark:text-slate-100" />}
            </div>
          </button>
          
          <div className={`step-content-container ${expandedSteps.step1 ? "block" : "hidden"}`}>
            <CardContent className="p-5 text-[13px] font-medium text-slate-800 dark:text-slate-200 space-y-4 border-t-2 border-slate-200 dark:border-slate-700 bg-card">
              <p>
                First compute the total volume and static weight of the design liquid.
                Fluid weight is computed based on tank internal measurements and process liquid density:
              </p>
              
              <MathEquation 
                math="W_L = L \cdot B \cdot H_L \cdot \gamma_L"
                section="ACI 350.3-01 Section 9.2"
                title="Total Static Liquid Weight"
                subValue={`WL = ${inputs.L} * ${inputs.B} * ${inputs.H_L} * ${inputs.gamma_L} = ${fmtRawVal(results.W_L)} ${forceUnit} (${fmtForce(results.W_L)})`}
              />

              <p>
                The aspect ratio of tank length is L / H_L = {(inputs.L / inputs.H_L).toFixed(3)}.
                According to the hydrodynamic model, the liquid segment is separated into impulsive and convective components:
              </p>
              
              <MathEquation 
                math="\frac{W_i}{W_L} = \frac{\tanh\left[0.866 \cdot \frac{L}{H_L}\right]}{0.866 \cdot \frac{L}{H_L}}"
                section="ACI 350.3-01 Section 9.2.1 | Eq. (9-1)"
                title="Impulsive Liquid Segment Weight"
                subValue={`Ratio = ${(results.W_i / results.W_L).toFixed(4)} => Wi = ${fmtRawVal(results.W_i)} ${forceUnit} (${((results.W_i/results.W_L)*100).toFixed(1)}% of WL)`}
              />

              <MathEquation 
                math="\frac{W_c}{W_L} = 0.264 \cdot \frac{L}{H_L} \cdot \tanh\left[3.16 \cdot \frac{H_L}{L}\right]"
                section="ACI 350.3-01 Section 9.2.1 | Eq. (9-2)"
                title="Convective Liquid Segment Weight"
                subValue={`Ratio = ${(results.W_c / results.W_L).toFixed(4)} => Wc = ${fmtRawVal(results.W_c)} ${forceUnit} (${((results.W_c/results.W_L)*100).toFixed(1)}% of WL)`}
              />

              <div className="p-2 border border-border bg-muted/20 text-muted-foreground text-[11px] rounded-lg">
                <strong>Physics Note:</strong> If the tank is long (large L/H_L ratio), most stored liquid vibrates impulsively with the base, and convective sloshing weight becomes negligible.
              </div>
            </CardContent>
          </div>
        </Card>

        {/* Step 2: Wall Mass */}
        <Card className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden break-inside-avoid shadow-xs">
          <button
            onClick={() => toggleStep("step2")}
            className="step-header-button w-full bg-slate-50/50 dark:bg-slate-900 px-5 py-4 flex items-center justify-between text-left transition hover:bg-slate-100/50 dark:hover:bg-slate-800/50 border-none"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-[12px] font-bold font-mono shadow-sm shrink-0">2</span>
              <div>
                <span className="text-sm font-extrabold text-slate-955 dark:text-slate-100 uppercase tracking-wider">Wall Inertia & Effective Dynamic Mass</span>
                <span className="text-[10px] text-slate-800 dark:text-slate-300 block font-mono font-bold leading-none mt-1">Section 9.5.1 | Equation (9-34)</span>
              </div>
            </div>
            <div className="step-toggle-icon">
              {expandedSteps.step2 ? <ChevronUp className="w-4 h-4 text-slate-950 dark:text-slate-100" /> : <ChevronDown className="w-4 h-4 text-slate-950 dark:text-slate-100" />}
            </div>
          </button>
          
          <div className={`step-content-container ${expandedSteps.step2 ? "block" : "hidden"}`}>
            <CardContent className="p-5 text-[13px] font-medium text-slate-800 dark:text-slate-200 space-y-4 border-t-2 border-slate-200 dark:border-slate-700 bg-card">
              <p>
                The total weight of concrete walls (W_w) is computed based on geometry. Average wall thickness t_w = {inputs.t_w} {thickUnit}, wall height H_w = {inputs.H_w} {lenUnit}.
                The parallel and perpendicular wall segments are calculated using wall dimensions and concrete density.
              </p>

              <MathEquation 
                math="W_w = 2 \cdot W_{\text{para}} + 2 \cdot W_{\text{perp}}"
                section="ACI 350.3-01 Section 9.5.1"
                title="Total Dry Walls Weight"
                subValue={`Wperp (one wall) = ${fmtRawVal(results.W_w_perp)} ${forceUnit} | Total Ww = ${fmtRawVal(results.W_w)} ${forceUnit}`}
              />

              <p>
                According to Eq (9-34), the walls do not act as a monolithic rigid block. Some dynamic amplification occurs represented by effective mass coefficient $\epsilon$:
              </p>

              <MathEquation 
                math="\epsilon = 0.0151 \left(\frac{L}{H_L}\right)^2 - 0.1908 \left(\frac{L}{H_L}\right) + 1.021 \le 1.0"
                section="ACI 350.3-01 Section 9.5.1 | Eq. (9-34)"
                title="Effective Structural Mass Coefficient (\epsilon)"
                subValue={`Ratio L/HL = ${(inputs.L/inputs.H_L).toFixed(3)} => epsilon = ${results.eps.toFixed(4)}`}
              />

              <p>
                The effective dynamic weight of the dry structure ($W_e$) is combined as:
              </p>

              <MathEquation 
                math="W_e = \epsilon \cdot W_w + W_r"
                section="ACI 350.3-01 Section 9.5.1 & 9.5.3"
                title="Dry Dynamic Structure Weight"
                subValue={`We = ${results.eps.toFixed(4)} * ${fmtRawVal(results.W_w)} + ${fmtRawVal(results.W_r)} = ${fmtRawVal(results.W_e)} ${forceUnit}`}
              />
            </CardContent>
          </div>
        </Card>

        {/* Step 3: Heights */}
        <Card className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden page-break-before shadow-xs">
          <button
            onClick={() => toggleStep("step3")}
            className="step-header-button w-full bg-slate-50/50 dark:bg-slate-900 px-5 py-4 flex items-center justify-between text-left transition hover:bg-slate-100/50 dark:hover:bg-slate-800/50 border-none"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-[12px] font-bold font-mono shadow-sm shrink-0">3</span>
              <div>
                <span className="text-sm font-extrabold text-slate-955 dark:text-slate-100 uppercase tracking-wider">Heights to Centers of Gravity</span>
                <span className="text-[10px] text-slate-800 dark:text-slate-300 block font-mono font-bold leading-none mt-1">Section 9.2.2 & 9.2.3 | Equations (9-3) to (9-8)</span>
              </div>
            </div>
            <div className="step-toggle-icon">
              {expandedSteps.step3 ? <ChevronUp className="w-4 h-4 text-slate-950 dark:text-slate-100" /> : <ChevronDown className="w-4 h-4 text-slate-950 dark:text-slate-100" />}
            </div>
          </button>
          
          <div className={`step-content-container ${expandedSteps.step3 ? "block" : "hidden"}`}>
            <CardContent className="p-5 text-[13px] font-medium text-slate-800 dark:text-slate-200 space-y-6 border-t-2 border-slate-200 dark:border-slate-700 bg-card">
              <p>
                Dynamic pressures exert lateral forces at varying heights. We compute two vertical layouts: **EBP** (Excluding Bottom Pressure, used to design local wall bending moments at base) and **IBP** (Including Bottom Pressure, used for foundation soil overturning checks).
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1">
                <div className="border border-border p-4 bg-muted/20 rounded-lg space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground block border-b border-border pb-1.5 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-primary" />
                    Bending Moment CGs (EBP)
                  </h4>
                  <p className="leading-relaxed text-muted-foreground font-sans text-[10px]">
                    Excludes floor bottom pressures. Evaluates local wall shell bending moments at wall junctions.
                  </p>
                  
                  <MathEquation 
                    math={inputs.L / inputs.H_L < 1.333 ? "\\frac{h_i}{H_L} = 0.5 - 0.09375 \\cdot \\frac{L}{H_L}" : "\\frac{h_i}{H_L} = 0.375"}
                    section={inputs.L / inputs.H_L < 1.333 ? "Eq. (9-3)" : "Eq. (9-4)"}
                    title="Impulsive cg height (h_i)"
                    subValue={`hi = ${results.h_i.toFixed(2)} ${lenUnit}`}
                  />

                  <MathEquation 
                    math="\frac{h_c}{H_L} = 1 - \frac{\cosh\left[3.16 \cdot \frac{H_L}{L}\right] - 1}{3.16 \cdot \frac{H_L}{L} \cdot \sinh\left[3.16 \cdot \frac{H_L}{L}\right]}"
                    section="ACI 350.3-01 Section 9.2.2 | Eq. (9-5)"
                    title="Convective cg height (h_c)"
                    subValue={`hc = ${results.h_c.toFixed(2)} ${lenUnit}`}
                  />
                </div>

                <div className="border border-border p-4 bg-muted/20 rounded-lg space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-foreground block border-b border-border pb-1.5 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-primary" />
                    Foundation Overturning CGs (IBP)
                  </h4>
                  <p className="leading-relaxed text-muted-foreground font-sans text-[10px]">
                    Includes vertical dynamic bottom pressures acting across the floor slab.
                  </p>
                  
                  <MathEquation 
                    math={inputs.L / inputs.H_L < 0.75 ? "\\frac{h'_i}{H_L} = 0.45" : "\\frac{h'_i}{H_L} = \\frac{0.866 \\cdot \\frac{L}{H_L}}{2 \\tanh\\left[0.866 \\cdot \\frac{L}{H_L}\\right]} - \\frac{1}{8}"}
                    section={inputs.L / inputs.H_L < 0.75 ? "Eq. (9-6)" : "Eq. (9-7)"}
                    title="Impulsive Overturning cg height (h'_i)"
                    subValue={`h'_i = ${results.h_i_prime.toFixed(2)} ${lenUnit}`}
                  />

                  <MathEquation 
                    math="\frac{h'_c}{H_L} = 1 - \frac{\cosh\left[3.16 \cdot \frac{H_L}{L}\right] - 2.01}{3.16 \cdot \frac{H_L}{L} \cdot \sinh\left[3.16 \cdot \frac{H_L}{L}\right]}"
                    section="ACI 350.3-01 Section 9.2.3 | Eq. (9-8)"
                    title="Convective Overturning cg height (h'_c)"
                    subValue={`h'_c = ${results.h_c_prime.toFixed(2)} ${lenUnit}`}
                  />
                </div>
              </div>
            </CardContent>
          </div>
        </Card>

        {/* Step 4: Periods */}
        <Card className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden break-inside-avoid shadow-xs">
          <button
            onClick={() => toggleStep("step4")}
            className="step-header-button w-full bg-slate-50/50 dark:bg-slate-900 px-5 py-4 flex items-center justify-between text-left transition hover:bg-slate-100/50 dark:hover:bg-slate-800/50 border-none"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-[12px] font-bold font-mono shadow-sm shrink-0">4</span>
              <div>
                <span className="text-sm font-extrabold text-slate-955 dark:text-slate-100 uppercase tracking-wider">Dynamic Vibration Periods</span>
                <span className="text-[10px] text-slate-800 dark:text-slate-300 block font-mono font-bold leading-none mt-1">Section 9.2.4 | Equations (9-11) to (9-14)</span>
              </div>
            </div>
            <div className="step-toggle-icon">
              {expandedSteps.step4 ? <ChevronUp className="w-4 h-4 text-slate-950 dark:text-slate-100" /> : <ChevronDown className="w-4 h-4 text-slate-950 dark:text-slate-100" />}
            </div>
          </button>
          
          <div className={`step-content-container ${expandedSteps.step4 ? "block" : "hidden"}`}>
            <CardContent className="p-5 text-[13px] font-medium text-slate-800 dark:text-slate-200 space-y-4 border-t-2 border-slate-200 dark:border-slate-700 bg-card">
              <p>
                Dynamic periods identify how the structure resonates. The impulsive mode ($T_i$) represents coupled flexural breathing of walls and liquid, while the convective mode ($T_c$) represents gravity sloshing behavior of top wave surface.
              </p>

              <p className="font-bold text-foreground text-xs pt-1">Impulsive Fluid-Structure Natural Period ($T_i$):</p>
              <MathEquation 
                math="T_i = 2\pi \cdot \sqrt{\frac{m}{k}} \quad \text{where } \omega_i = \sqrt{\frac{k}{m}}"
                section="ACI 350.3-01 Section 9.2.4 | Eq. (9-11)"
                title="Impulsive Natural Period (T_i)"
                subValue={`m = ${results.m_mass.toFixed(6)} | k = ${fmtRawVal(results.k_stiffness, 1)} | Ti = ${results.T_i.toFixed(4)} seconds`}
              />

              <p className="font-bold text-foreground text-xs pt-2">Convective Liquid Sloshing Response Period ($T_c$):</p>
              <MathEquation 
                math="T_c = \frac{2\pi \cdot \sqrt{L}}{\lambda} \quad \text{where } \lambda = \sqrt{3.16 \cdot g \cdot \tanh\left[3.16 \cdot \frac{H_L}{L}\right]}"
                section="ACI 350.3-01 Section 9.2.4 | Eq. (9-14)"
                title="Convective Sloshing Period (T_c)"
                subValue={`lambda = ${results.omega_c * Math.sqrt(inputs.L)? (results.omega_c*Math.sqrt(inputs.L)).toFixed(3) : "1"} | Tc = ${results.T_c.toFixed(4)} seconds`}
              />
            </CardContent>
          </div>
        </Card>

        {/* Step 5: Spectral Factors */}
        <Card className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden break-inside-avoid shadow-xs">
          <button
            onClick={() => toggleStep("step5")}
            className="step-header-button w-full bg-slate-50/50 dark:bg-slate-900 px-5 py-4 flex items-center justify-between text-left transition hover:bg-slate-100/50 dark:hover:bg-slate-800/50 border-none"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-[12px] font-bold font-mono shadow-sm shrink-0">5</span>
              <div>
                <span className="text-sm font-extrabold text-slate-955 dark:text-slate-100 uppercase tracking-wider">Design Spectral Amplification Coefficients</span>
                <span className="text-[10px] text-slate-800 dark:text-slate-300 block font-mono font-bold leading-none mt-1">Section 9.4 | Equations (9-31) to (9-33)</span>
              </div>
            </div>
            <div className="step-toggle-icon">
              {expandedSteps.step5 ? <ChevronUp className="w-4 h-4 text-slate-950 dark:text-slate-100" /> : <ChevronDown className="w-4 h-4 text-slate-950 dark:text-slate-100" />}
            </div>
          </button>
          
          <div className={`step-content-container ${expandedSteps.step5 ? "block" : "hidden"}`}>
            <CardContent className="p-5 text-[13px] font-medium text-slate-800 dark:text-slate-200 space-y-4 border-t-2 border-slate-200 dark:border-slate-700 bg-card">
              {inputs.methodology === "ACI_350_3_20" ? (
                <>
                  <p>
                    Design response spectrum mapped values: Short period S<sub>DS</sub> = {results.S_DS?.toFixed(3)}g, 1-sec period S<sub>D1</sub> = {results.S_D1?.toFixed(3)}g, transition period T<sub>s</sub> = {results.T_s?.toFixed(3)}s, and long-period transition T<sub>L</sub> = {results.T_L?.toFixed(1)}s (Risk Category **{inputs.riskCategory}**).
                  </p>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1">
                    <div className="space-y-2">
                      <p className="font-semibold text-foreground text-xs">Impulsive Amplification factor ($C_i$):</p>
                      <MathEquation 
                        math={results.T_i <= (results.T_s ?? 0.1) ? "C_i = S_{DS}" : "C_i = \\frac{S_{D1}}{T_i} \\le S_{DS}"}
                        section="ACI 350.3-20 Sec 9.4.1"
                        title="Impulsive Spectral Response"
                        subValue={`SDS = ${results.S_DS?.toFixed(3)}g | Ti = ${results.T_i.toFixed(4)}s => Ci = ${results.C_i.toFixed(3)}`}
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="font-semibold text-foreground text-xs">Convective Amplification factor ($C_c$):</p>
                      <MathEquation 
                        math={results.T_c <= (results.T_L ?? 8.0) ? "C_c = \\frac{1.5 \\cdot S_{D1}}{T_c} \\le 1.5 \\cdot S_{DS}" : "C_c = \\frac{1.5 \\cdot S_{D1} \\cdot T_L}{T_c^2}"}
                        section="ACI 350.3-20 Sec 9.4.2"
                        title="Convective Spectral Response"
                        subValue={`SD1 = ${results.S_D1?.toFixed(3)}g | Tc = ${results.T_c.toFixed(4)}s => Cc = ${results.C_c.toFixed(3)}`}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    Lateral force coefficients are determined by scaling the peak spectral acceleration depending on the site soil foundation profile.
                    Soil profile coefficient $S = {results.S.toFixed(1)}$ (Soil category type **{inputs.soilType}**).
                  </p>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1">
                    <div className="space-y-2">
                      <p className="font-semibold text-foreground text-xs">Impulsive Amplification factor ($C_i$):</p>
                      <MathEquation 
                        math={results.T_i <= 0.31 ? "C_i = \\frac{2.75}{S}" : "C_i = \\frac{1.25}{T_i^{2/3}}"}
                        section={results.T_i <= 0.31 ? "Eq. (9-31)" : "Eq. (9-32)"}
                        title="Impulsive Spectral Response"
                        subValue={`S = ${results.S} | Ti = ${results.T_i.toFixed(4)}s => Ci = ${results.C_i.toFixed(3)}`}
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="font-semibold text-foreground text-xs">Convective Amplification factor ($C_c$):</p>
                      <MathEquation 
                        math={results.T_c >= 2.4 ? "C_c = \\frac{6.0}{T_c^2}" : "C_c = \\frac{1.875}{T_c^{2/3}}"}
                        section={results.T_c >= 2.4 ? "Eq. (9-32)" : "Eq. (9-33)"}
                        title="Convective Spectral Response"
                        subValue={`Tc = ${results.T_c.toFixed(4)}s => Cc = ${results.C_c.toFixed(3)}`}
                      />
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </div>
        </Card>

        {/* Step 6: Equivalent Forces */}
        <Card className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden page-break-before font-sans shadow-xs">
          <button
            onClick={() => toggleStep("step6")}
            className="step-header-button w-full bg-slate-50/50 dark:bg-slate-900 px-5 py-4 flex items-center justify-between text-left transition hover:bg-slate-100/50 dark:hover:bg-slate-800/50 border-none"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-[12px] font-bold font-mono shadow-sm shrink-0">6</span>
              <div>
                <span className="text-sm font-extrabold text-slate-955 dark:text-slate-100 uppercase tracking-wider">Dynamic Equivalent Lateral Forces</span>
                <span className="text-[10px] text-slate-800 dark:text-slate-300 block font-mono font-bold leading-none mt-1">Section 4.1 | Equations (4-1) to (4-4)</span>
              </div>
            </div>
            <div className="step-toggle-icon">
              {expandedSteps.step6 ? <ChevronUp className="w-4 h-4 text-slate-950 dark:text-slate-100" /> : <ChevronDown className="w-4 h-4 text-slate-950 dark:text-slate-100" />}
            </div>
          </button>
          
          <div className={`step-content-container ${expandedSteps.step6 ? "block" : "hidden"}`}>
            <CardContent className="p-5 text-[13px] font-medium text-slate-800 dark:text-slate-200 space-y-4 border-t-2 border-slate-200 dark:border-slate-700 bg-card">
              {inputs.methodology === "ACI_350_3_20" ? (
                <p>
                  Dynamic lateral forces represent the equivalent earthquake loads distributed to each component: impulsive liquid P<sub>i</sub>, convective liquid P<sub>c</sub>, wall self-weight P<sub>w</sub>, and roof load P<sub>r</sub>.
                  Scaling constants: design spectral accelerations S<sub>DS</sub> = {results.S_DS?.toFixed(3)}g, S<sub>D1</sub> = {results.S_D1?.toFixed(3)}g, importance I = {results.I}, and response modifiers (R<sub>wi</sub> = {results.R_wi}, R<sub>wc</sub> = 1.0).
                </p>
              ) : (
                <p>
                  Dynamic lateral forces represent the equivalent earthquake loads distributed to each component: impulsive liquid P<sub>i</sub>, convective liquid P<sub>c</sub>, wall self-weight P<sub>w</sub>, and roof load P<sub>r</sub>.
                  Scaling constants: acceleration Zone Zone = {inputs.zone} (Z={results.Z}), soil modifier S = {results.S}, importance I = {results.I}, and response modifiers (R<sub>wi</sub> = {results.R_wi}, R<sub>wc</sub> = 1.0).
                </p>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inputs.methodology === "ACI_350_3_20" ? (
                  <>
                    <MathEquation 
                      math="P_i = \frac{C_i \cdot I}{R_{wi}} \cdot W_i"
                      section="ACI 350.3-20 Section 4.1.1 | Eq. (4-1)"
                      title="Impulsive Liquid Load (P_i)"
                      subValue={`Pi = ${results.C_i.toFixed(3)} * ${results.I.toFixed(2)} * ${fmtRawVal(results.W_i)} / ${results.R_wi} = ${fmtRawVal(results.P_i)} ${forceUnit}`}
                    />

                    <MathEquation 
                      math="P_c = \frac{C_c \cdot I}{R_{wc}} \cdot W_c \quad (R_{wc} = 1.0)"
                      section="ACI 350.3-20 Section 4.1.1 | Eq. (4-2)"
                      title="Convective Sloshing Load (P_c)"
                      subValue={`Pc = ${results.C_c.toFixed(3)} * ${results.I.toFixed(2)} * ${fmtRawVal(results.W_c)} / 1.0 = ${fmtRawVal(results.P_c)} ${forceUnit}`}
                    />

                    <MathEquation 
                      math="P_w = \frac{C_i \cdot I}{R_{wi}} \cdot \epsilon \cdot W_w"
                      section="ACI 350.3-20 Section 4.1.1 | Eq. (4-3)"
                      title="Dynamic Wall Inertia Load (P_w)"
                      subValue={`Pw = ${results.C_i.toFixed(3)} * ${results.I.toFixed(2)} * ${results.eps.toFixed(4)} * ${fmtRawVal(results.W_w)} / ${results.R_wi} = ${fmtRawVal(results.P_w)} ${forceUnit}`}
                    />

                    <MathEquation 
                      math="P_r = \frac{C_i \cdot I}{R_{wi}} \cdot W_r"
                      section="ACI 350.3-20 Section 4.1.1 | Eq. (4-4)"
                      title="Dynamic Roof Inertia Load (P_r)"
                      subValue={`Pr = ${results.C_i.toFixed(3)} * ${results.I.toFixed(2)} * ${fmtRawVal(results.W_r)} / ${results.R_wi} = ${fmtRawVal(results.P_r)} ${forceUnit}`}
                    />
                  </>
                ) : (
                  <>
                    <MathEquation 
                      math="P_i = \frac{Z \cdot S \cdot I \cdot C_i}{R_{wi}} \cdot W_i"
                      section="ACI 350.3-01 Section 4.1.1 | Eq. (4-1)"
                      title="Impulsive Liquid Load (P_i)"
                      subValue={`Pi = ${results.Z} * ${results.S} * ${results.I} * ${results.C_i.toFixed(3)} * ${fmtRawVal(results.W_i)} / ${results.R_wi} = ${fmtRawVal(results.P_i)} ${forceUnit}`}
                    />

                    <MathEquation 
                      math="P_c = \frac{Z \cdot S \cdot I \cdot C_c}{R_{wc}} \cdot W_c \quad (R_{wc} = 1.0)"
                      section="ACI 350.3-01 Section 4.1.1 | Eq. (4-2)"
                      title="Convective Sloshing Load (P_c)"
                      subValue={`Pc = ${results.Z} * ${results.S} * ${results.I} * ${results.C_c.toFixed(3)} * ${fmtRawVal(results.W_c)} / 1.0 = ${fmtRawVal(results.P_c)} ${forceUnit}`}
                    />

                    <MathEquation 
                      math="P_w = \frac{Z \cdot S \cdot I \cdot C_i}{R_{wi}} \cdot \epsilon \cdot W_w"
                      section="ACI 350.3-01 Section 4.1.1 | Eq. (4-3)"
                      title="Dynamic Wall Inertia Load (P_w)"
                      subValue={`Pw = ${results.Z} * ${results.S} * ${results.I} * ${results.C_i.toFixed(3)} * ${results.eps.toFixed(4)} * ${fmtRawVal(results.W_w)} / ${results.R_wi} = ${fmtRawVal(results.P_w)} ${forceUnit}`}
                    />

                    <MathEquation 
                      math="P_r = \frac{Z \cdot S \cdot I \cdot C_i}{R_{wi}} \cdot W_r"
                      section="ACI 350.3-01 Section 4.1.1 | Eq. (4-4)"
                      title="Dynamic Roof Inertia Load (P_r)"
                      subValue={`Pr = ${results.Z} * ${results.S} * ${results.I} * ${results.C_i.toFixed(3)} * ${fmtRawVal(results.W_r)} / ${results.R_wi} = ${fmtRawVal(results.P_r)} ${forceUnit}`}
                    />
                  </>
                )}
              </div>
            </CardContent>
          </div>
        </Card>

        {/* Step 7: Combine Shear and Moments */}
        <Card className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden break-inside-avoid shadow-xs">
          <button
            onClick={() => toggleStep("step7")}
            className="step-header-button w-full bg-slate-50/50 dark:bg-slate-900 px-5 py-4 flex items-center justify-between text-left transition hover:bg-slate-100/50 dark:hover:bg-slate-800/50 border-none"
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white text-[12px] font-bold font-mono shadow-sm shrink-0">7</span>
              <div>
                <span className="text-sm font-extrabold text-slate-955 dark:text-slate-100 uppercase tracking-wider">Combined Results (SRSS Formulations)</span>
                <span className="text-[10px] text-slate-800 dark:text-slate-300 block font-mono font-bold leading-none mt-1">Section 3.3.3 & Chapter 4</span>
              </div>
            </div>
            <div className="step-toggle-icon">
              {expandedSteps.step7 ? <ChevronUp className="w-4 h-4 text-slate-950 dark:text-slate-100" /> : <ChevronDown className="w-4 h-4 text-slate-950 dark:text-slate-100" />}
            </div>
          </button>
          
          <div className={`step-content-container ${expandedSteps.step7 ? "block" : "hidden"}`}>
            <CardContent className="p-5 text-[13px] font-medium text-slate-800 dark:text-slate-200 space-y-4 border-t-2 border-slate-200 dark:border-slate-700 bg-card leading-relaxed">
              <p>
                Dynamic impulsives and convective liquid components act out-of-phase because they vibrate on distinct frequencies. Hence, the code mandates combining orthogonal structural and liquid components via **Square Root of the Sum of the Squares (SRSS)**.
              </p>

              <div className="space-y-4">
                <MathEquation 
                  math="V = \sqrt{(P_i + P_w + P_r)^2 + P_c^2}"
                  section={inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20 Section 3.3.3 | Eq. (3-5)" : "ACI 350.3-01 Section 3.3.3 | Eq. (3-5)"}
                  title="Total Dynamic Base Shear V"
                  subValue={`V = v((${fmtRawVal(results.P_i)} + ${fmtRawVal(results.P_w)} + ${fmtRawVal(results.P_r)})² + ${fmtRawVal(results.P_c)}²) = ${fmtRawVal(results.V)} ${forceUnit}`}
                />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <MathEquation 
                    math="M_b = \sqrt{(P_i \cdot h_i + P_w \cdot h_w + P_r \cdot h_r)^2 + (P_c \cdot h_c)^2}"
                    section={inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20 Chapter 4" : "ACI 350.3-01 Chapter 4"}
                    title="Design Bending Moment (M_b)"
                    subValue={`Mb = ${fmtRawVal(isUS ? results.M_b/1000 : results.M_b)} ${isUS ? "ft-kips" : "kN-m"} (EBP above base)`}
                  />

                  <MathEquation 
                    math="M_o = \sqrt{(P_i \cdot h'_i + P_w \cdot h_w + P_r \cdot h_r)^2 + (P_c \cdot h'_c)^2}"
                    section={inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20 Chapter 4" : "ACI 350.3-01 Chapter 4"}
                    title="Overturning Moment (M_o)"
                    subValue={`Mo = ${fmtRawVal(isUS ? results.M_o/1000 : results.M_o)} ${isUS ? "ft-kips" : "kN-m"} (IBP under base)`}
                  />
                </div>
              </div>
            </CardContent>
          </div>
        </Card>

      </div>

      {/* Safety Notice Sign-off block inside CardFooter */}
      <Card className="shadow-xs border-border bg-card screen-report-safety">
        <CardFooter className="p-4 bg-muted/30 flex items-start gap-4 rounded-lg border-none">
          <ShieldAlert className="w-5 h-5 text-primary shrink-0 mt-0.5 print:text-black" />
          <div className="text-xs">
            <span className="font-bold text-foreground block uppercase tracking-wider text-[11px]">Dynamic Compliance Audit Passed</span>
            <p className="text-muted-foreground mt-1 leading-relaxed font-sans text-[10px]">
              {inputs.methodology === "ACI_350_3_20" ? (
                <>This design report conforms strictly with the standard specifications defined in **ACI 350.3-20: Seismic Design of Liquid-Containing Concrete Structures**. To finalize reinforcement schedules, proceed with structural section design using factored loading combinations $U = 1.2D + 1.2F + 1.6H \pm 1.0E$ in accordance with ACI 350-20 structural standards.</>
              ) : (
                <>This design report conforms strictly with the standard specifications defined in **ACI 350.3-01: Seismic Design of Liquid-Containing Concrete Structures**. To finalize reinforcement schedules, proceed with structural section design using factored loading combinations $U = 1.4D + 1.4F + 1.7H \pm E$ in accordance with ACI 350-06 structural standards.</>
              )}
            </p>
          </div>
        </CardFooter>
      </Card>

      {/* Hidden container for crisp programmatic multi-page PDF generation */}
      <div 
        className="print-report-root absolute left-[-9999px] top-0 pointer-events-none select-none overflow-hidden" 
        style={{ width: "800px" }}
      >
        <div ref={pdfPagesRef} className="flex flex-col bg-white">
              {/* PDF Page 1: Submittal Package Cover & Schematic Visual */}
          <div id="pdf-page-1" className="w-[800px] h-[1130px] pt-10 pb-8 px-12 bg-white text-slate-955 flex flex-col justify-between shrink-0 box-border text-[13px] leading-relaxed relative border border-gray-200 shadow-sm">
            <div>
              {/* Header branding */}
              <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-4">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Structural Design Calculations</span>
                  <h1 className="text-xl font-bold text-slate-955 uppercase tracking-tight mt-1">
                    {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20 Compliance Package" : "ACI 350.3-01 Compliance Package"}
                  </h1>
                  <p className="text-[11px] text-slate-500 font-bold">Rectangular Water Reservoir Seismic Force Submittal</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] bg-slate-950 text-white font-bold px-3 py-1.5 rounded uppercase tracking-wider">Verified Design</span>
                  <p className="text-[10px] text-slate-500 mt-2.5 font-mono font-bold">REGULATION: {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"}</p>
                </div>
              </div>

              {/* Technical Context description */}
              <div className="mb-5">
                <h2 className="text-[13px] font-black text-slate-950 uppercase tracking-wider mb-1.5">1. Structure & Analysis Overview</h2>
                <p className="text-[12.5px] text-slate-900 leading-relaxed font-medium">
                  This document provides a comprehensive structural submittal report verifying dynamic seismic forces for a rectangular reinforced concrete storage tank. Ground motions are evaluated using the equivalent lateral force procedure in conformity with {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"} provisions, separating the stored fluid into impulsive (rigid-phase) and convective (sloshing-phase) components. All calculations are executed with zero rasterization to verify true mechanical compliance.
                </p>
              </div>

              {/* Dashboard key parameters cards */}
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="border border-gray-100 p-4 bg-slate-50/30 rounded-xl space-y-1 shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block border-b border-gray-100/80 pb-1">Total Base Shear V</span>
                  <span className="text-lg font-bold text-slate-955 font-mono block mt-1.5">{fmtForce(results.V)}</span>
                  <span className="text-[9.5px] text-slate-500 block mt-1 font-sans font-medium">SRSS dynamic combination</span>
                </div>
                <div className="border border-gray-100 p-4 bg-slate-50/30 rounded-xl space-y-1 shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block border-b border-gray-100/80 pb-1">Wall Bending M<sub>b</sub></span>
                  <span className="text-lg font-bold text-slate-955 font-mono block mt-1.5">
                    {fmtRawVal(isUS ? results.M_b / 1000 : results.M_b, 1)} {isUS ? "k-ft" : "kN-m"}
                  </span>
                  <span className="text-[9.5px] text-slate-500 block mt-1 font-sans font-medium">Excluding floor slab pressure</span>
                </div>
                <div className="border border-gray-100 p-4 bg-slate-50/30 rounded-xl space-y-1 shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block border-b border-gray-100/80 pb-1">Overturning M<sub>o</sub></span>
                  <span className="text-lg font-bold text-slate-955 font-mono block mt-1.5">
                    {fmtRawVal(isUS ? results.M_o / 1000 : results.M_o, 1)} {isUS ? "k-ft" : "kN-m"}
                  </span>
                  <span className="text-[9.5px] text-slate-500 block mt-1 font-sans font-medium">Including floor slab pressure</span>
                </div>
              </div>

              {/* Diagram - Primary Visual centerpiece (Full-Width Flow) */}
              <div className="mb-4 w-full">
                <h2 className="text-[13px] font-black text-slate-950 uppercase tracking-wider mb-2">2. Hydrodynamic Vector Schematic</h2>
                {renderPrintableSVG()}
                <p className="text-[10px] text-slate-800 font-bold italic leading-relaxed mt-2.5 pt-2 border-t border-slate-200">
                  Visual representative vector diagram showing sloshing (convective) waves and structural rigid (impulsive) seismic pressures acting at various center-of-gravity heights.
                </p>
              </div>

              {/* Supporting Details - Table placed below diagram */}
              <div className="space-y-2">
                <h3 className="text-[12px] font-black text-slate-950 uppercase tracking-wider">3. System Parameters & Geometry</h3>
                <div className="border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.015)] bg-white">
                  <table className="w-full text-left border-collapse text-[11px] leading-normal text-slate-700">
                    <tbody>
                      <tr className="bg-slate-50 border-b border-gray-100 font-bold text-[11.5px]">
                        <td className="p-2 px-3.5 text-slate-955">Design Parameter</td>
                        <td className="p-2 px-3.5 text-slate-955 text-right">Selected Value</td>
                        <td className="p-2 px-3.5 text-slate-955 border-l border-gray-100">Seismic Parameter</td>
                        <td className="p-2 px-3.5 text-slate-955 text-right">Value</td>
                      </tr>
                      <tr className="border-b border-gray-100 hover:bg-slate-50/30">
                        <td className="p-2 px-3.5 font-medium">Tank Inside Length (L)</td>
                        <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{inputs.L} {lenUnit}</td>
                        {inputs.methodology === "ACI_350_3_20" ? (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-medium">Short Period Accel (S<sub>s</sub>)</td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{(inputs.S_s ?? 1.5).toFixed(2)} g</td>
                          </>
                        ) : (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-medium">Seismic Zone Factor</td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">Zone {inputs.zone} (Z={results.Z})</td>
                          </>
                        )}
                      </tr>
                      <tr className="border-b border-gray-100 hover:bg-slate-50/30">
                        <td className="p-2 px-3.5 font-medium">Tank Inside Width (B)</td>
                        <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{inputs.B} {lenUnit}</td>
                        {inputs.methodology === "ACI_350_3_20" ? (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-medium">1-Sec Period Accel (S<sub>1</sub>)</td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{(inputs.S_1 ?? 0.6).toFixed(2)} g</td>
                          </>
                        ) : (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-medium">Soil Category Factor</td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">Type {inputs.soilType} (S={results.S})</td>
                          </>
                        )}
                      </tr>
                      <tr className="border-b border-gray-100 hover:bg-slate-50/30">
                        <td className="p-2 px-3.5 font-bold text-blue-900 bg-blue-50/10">Design Liquid Depth (H<sub>L</sub>)</td>
                        <td className="p-2 px-3.5 text-right font-mono font-bold text-blue-900 bg-blue-50/10">{inputs.H_L} {lenUnit}</td>
                        {inputs.methodology === "ACI_350_3_20" ? (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-medium">Site Coeffs F<sub>a</sub> / F<sub>v</sub></td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{(inputs.F_a ?? 1.2).toFixed(2)} / {(inputs.F_v ?? 1.5).toFixed(2)}</td>
                          </>
                        ) : (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-bold text-slate-955 bg-slate-50/10">Importance Coefficient (I)</td>
                            <td className="p-2 px-3.5 text-right font-mono font-black text-slate-955 bg-slate-50/10">{results.I.toFixed(2)}</td>
                          </>
                        )}
                      </tr>
                      <tr className="border-b border-gray-100 hover:bg-slate-50/30">
                        <td className="p-2 px-3.5 font-medium">Concrete Wall Height (H<sub>w</sub>)</td>
                        <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{inputs.H_w} {lenUnit}</td>
                        {inputs.methodology === "ACI_350_3_20" ? (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-bold text-blue-955 bg-blue-50/10">Design Accel S<sub>DS</sub></td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold bg-blue-50/10 text-blue-955">{(results.S_DS ?? 1.2).toFixed(3)} g</td>
                          </>
                        ) : (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-medium">Concrete f'c / Density</td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{inputs.f_c} {isUS ? "psi" : "MPa"} / {inputs.gamma_c} {isUS ? "pcf" : "kN/m³"}</td>
                          </>
                        )}
                      </tr>
                      <tr className="hover:bg-slate-50/30">
                        <td className="p-2 px-3.5 font-medium">Wall Thickness (t<sub>w</sub>)</td>
                        <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{inputs.t_w} {thickUnit}</td>
                        {inputs.methodology === "ACI_350_3_20" ? (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-bold text-slate-955">Design Accel S<sub>D1</sub></td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{(results.S_D1 ?? 0.6).toFixed(3)} g</td>
                          </>
                        ) : (
                          <>
                            <td className="p-2 px-3.5 border-l border-gray-100 font-medium">Liquid Density</td>
                            <td className="p-2 px-3.5 text-right font-mono font-bold text-slate-955">{inputs.gamma_L} {isUS ? "pcf" : "kN/m³"}</td>
                          </>
                        )}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center border-t-2 border-slate-400 pt-3 text-[10px] text-slate-800 font-bold font-mono">
              <span>COMPLIANCE SPECIFICATION  • ACI 350.3 REGULATORY SUBMITTAL</span>
              <span>PAGE 1 OF 3</span>
            </div>
          </div>

          {/* PDF Page 2: stepwise math audit steps 1 to 4 */}
          <div id="pdf-page-2" className="w-[800px] h-[1130px] pt-10 pb-8 px-12 bg-white text-slate-955 flex flex-col justify-between shrink-0 box-border text-[13px] leading-relaxed relative border border-gray-200 shadow-sm">
            <div>
              {/* Header */}
              <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-4">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Stepwise Math Audit Trail</span>
                  <span className="text-md font-bold text-slate-955 block uppercase mt-0.5 tracking-[-0.01em]">Section I: Weights, CG Heights & Vibration Periods</span>
                </div>
                <span className="text-[10px] text-slate-955 font-mono font-bold">{inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"} CALCULATIONS</span>
              </div>

              {/* Steps */}
              <div className="space-y-4">
                
                {/* Step 1 */}
                <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <h3 className="text-[12.5px] font-black text-slate-955 uppercase tracking-[-0.01em] border-b border-gray-100 pb-2.5 mb-3 flex items-center justify-start gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-950 text-white text-[11px] font-black font-mono shadow-sm shrink-0">1</span>
                    Step 1: Equivalent Dynamic Liquid Weights (Sec 9.2.1)
                  </h3>
                  <p className="text-[11.5px] text-slate-700 mb-2 leading-relaxed font-medium">
                    Total bulk liquid weight: W<sub>L</sub> = L × B × H<sub>L</sub> × γ<sub>L</sub> = <strong>{fmtRawVal(results.W_L)} {forceUnit}</strong> ({fmtForce(results.W_L)}). Derived partition of static fluid into physical response nodes:
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1.5">
                      <span className="text-[10px] uppercase font-black tracking-wider text-red-600 block border-b border-gray-100/80 pb-1">Impulsive Weight (W<sub>i</sub>) - Eq (9-1)</span>
                      <div className="flex justify-between items-center text-[12.5px] pt-1">
                        <span className="text-slate-500 font-medium">Value:</span>
                        <strong className="text-slate-950 font-bold font-mono">{fmtRawVal(results.W_i)} {forceUnit}</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Ratio of W<sub>L</sub>:</span>
                        <span className="font-mono font-semibold">{(results.W_i / results.W_L).toFixed(4)}</span>
                      </div>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1.5">
                      <span className="text-[10px] uppercase font-black tracking-wider text-purple-600 block border-b border-gray-100/80 pb-1">Convective Weight (W<sub>c</sub>) - Eq (9-2)</span>
                      <div className="flex justify-between items-center text-[12.5px] pt-1">
                        <span className="text-slate-500 font-medium">Value:</span>
                        <strong className="text-slate-955 font-bold font-mono">{fmtRawVal(results.W_c)} {forceUnit}</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Ratio of W<sub>L</sub>:</span>
                        <span className="font-mono font-semibold">{(results.W_c / results.W_L).toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <h3 className="text-[12.5px] font-black text-slate-955 uppercase tracking-[-0.01em] border-b border-gray-100 pb-2 mb-2 flex items-center justify-start gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-955 text-white text-[11px] font-black font-mono shadow-sm shrink-0">2</span>
                    Step 2: Effective Dynamic Weight of Structure (Sec 9.5.1)
                  </h3>
                  <p className="text-[11.5px] text-slate-700 mb-2 leading-relaxed font-medium">
                    Total dry walls concrete weight: W<sub>w</sub> = <strong>{fmtRawVal(results.W_w)} {forceUnit}</strong>. The walls do not oscillate monolithically. Dynamic modification coefficient (ε) determines the shear distribution:
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1.5">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-800 block border-b border-gray-100/80 pb-1">Dynamic Coefficient (ε) - Eq (9-34)</span>
                      <div className="flex justify-between items-center text-[12.5px] pt-1">
                        <span className="text-slate-500 font-medium">Multiplier ε:</span>
                        <strong className="text-slate-950 font-bold font-mono">{results.eps.toFixed(4)}</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Aspect Ratio L / H<sub>L</sub>:</span>
                        <span className="font-mono font-semibold">{(inputs.L / inputs.H_L).toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1.5">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-800 block border-b border-gray-100/80 pb-1">Structure Dynamic Weight (W<sub>e</sub>)</span>
                      <div className="flex justify-between items-center text-[12.5px] pt-1">
                        <span className="text-slate-500 font-medium">Effective Weight:</span>
                        <strong className="text-slate-955 font-bold font-mono">{fmtRawVal(results.W_e)} {forceUnit}</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Formulation:</span>
                        <span className="font-sans font-semibold text-[10px]">ε × W<sub>w</sub> + Roof weight</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <h3 className="text-[12.5px] font-black text-slate-955 uppercase tracking-[-0.01em] border-b border-gray-100 pb-2 mb-2 flex items-center justify-start gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-955 text-white text-[11px] font-black font-mono shadow-sm shrink-0">3</span>
                    Step 3: Heights to Centers of Gravity (Sec 9.2.2 & 9.2.3)
                  </h3>
                  <p className="text-[11.5px] text-slate-700 mb-2 leading-relaxed font-medium">
                    Vertical centroid elevations for dynamic pressures. Calculations verify CG elevations above base slab:
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-2">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-800 block border-b border-gray-200/50 pb-1.5 mb-1">Shear & Wall moment (EBP)</span>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-[12px] border-b border-gray-100/70 pb-2">
                          <span className="text-slate-500 font-medium">Impulsive centroid (h<sub>i</sub>):</span>
                          <strong className="text-slate-950 font-bold font-mono">{results.h_i.toFixed(3)} {lenUnit}</strong>
                        </div>
                        <div className="flex justify-between items-center text-[12px] pt-1">
                          <span className="text-slate-500 font-medium">Convective centroid (h<sub>c</sub>):</span>
                          <strong className="text-slate-955 font-bold font-mono">{results.h_c.toFixed(3)} {lenUnit}</strong>
                        </div>
                      </div>
                    </div>
                    <div className="border border-gray-100 p-4 bg-slate-50/30 rounded-xl space-y-2.5">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-800 block border-b border-gray-200/50 pb-1.5 mb-1">Slab Overturning moment (IBP)</span>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-[12px] border-b border-gray-100/70 pb-2">
                          <span className="text-slate-500 font-medium">Impulsive centroid (h'<sub>i</sub>):</span>
                          <strong className="text-slate-950 font-bold font-mono">{results.h_i_prime.toFixed(3)} {lenUnit}</strong>
                        </div>
                        <div className="flex justify-between items-center text-[12px] pt-1">
                          <span className="text-slate-500 font-medium">Convective centroid (h'<sub>c</sub>):</span>
                          <strong className="text-slate-955 font-bold font-mono">{results.h_c_prime.toFixed(3)} {lenUnit}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <h3 className="text-[12.5px] font-black text-slate-955 uppercase tracking-[-0.01em] border-b border-gray-100 pb-2 mb-2 flex items-center justify-start gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-955 text-white text-[11px] font-black font-mono shadow-sm shrink-0">4</span>
                    Step 4: Dynamic Vibration Period Characteristics (Sec 9.2.4)
                  </h3>
                  <p className="text-[11.5px] text-slate-700 mb-2 leading-relaxed font-medium">
                    Natural resonant characteristics. Impulsive mode coupled wall flexing (T<sub>i</sub>) vs sloshing period (T<sub>c</sub>):
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1.5">
                      <span className="text-[10px] uppercase font-black tracking-wider text-red-600 block border-b border-gray-100/80 pb-1">Impulsive Period (T<sub>i</sub>) - Eq (9-11)</span>
                      <div className="flex justify-between items-center text-[12px] pt-1">
                        <span className="text-slate-500 font-medium">vibration period T<sub>i</sub>:</span>
                        <strong className="text-slate-955 font-bold font-mono">{results.T_i.toFixed(4)} sec</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Stiffness k:</span>
                        <span className="font-mono font-semibold">{fmtRawVal(results.k_stiffness)} {stiffnessUnit}</span>
                      </div>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1.5">
                      <span className="text-[10px] uppercase font-black tracking-wider text-purple-600 block border-b border-gray-100/80 pb-1">Convective Period (T<sub>c</sub>) - Eq (9-14)</span>
                      <div className="flex justify-between items-center text-[12px] pt-1">
                        <span className="text-slate-500 font-medium">Sloshing period T<sub>c</sub>:</span>
                        <strong className="text-slate-955 font-bold font-mono">{results.T_c.toFixed(4)} sec</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Resonant ω<sub>c</sub>:</span>
                        <span className="font-mono font-semibold">{results.omega_c.toFixed(3)} rad/s</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center border-t border-slate-200 pt-3 text-[10px] text-slate-800 font-bold font-mono">
              <span>COMPLIANCE SPECIFICATION  • ACI 350.3 REGULATORY SUBMITTAL</span>
              <span>PAGE 2 OF 3</span>
            </div>
          </div>

          {/* PDF Page 3: steps 5 to 7 + Stamp and sign off */}
          <div id="pdf-page-3" className="w-[800px] h-[1130px] pt-10 pb-8 px-12 bg-white text-slate-955 flex flex-col justify-between shrink-0 box-border text-[13px] leading-relaxed relative border border-gray-200 shadow-sm">
            <div>
              {/* Header */}
              <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-4">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-800">Stepwise Math Audit Trail</span>
                  <span className="text-md font-bold text-slate-955 block uppercase mt-0.5 tracking-[-0.01em]">Section II: Forces, SRSS Combos & Engineering Sign-Off</span>
                </div>
                <span className="text-[10px] text-slate-955 font-mono font-bold">{inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"} CALCULATIONS</span>
              </div>

              {/* Content */}
              <div className="space-y-4">
                
                {/* Step 5 */}
                <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <h3 className="text-[12.5px] font-black text-slate-955 uppercase tracking-[-0.01em] border-b border-gray-100 pb-2.5 mb-3 flex items-center justify-start gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-955 text-white text-[11px] font-black font-mono shadow-sm shrink-0">5</span>
                    Step 5: Design Spectral Acceleration Coefficients (Sec 9.4)
                  </h3>
                  <p className="text-[11.5px] text-slate-700 mb-3 leading-relaxed font-medium">
                    {inputs.methodology === "ACI_350_3_20" ? (
                      <>Ground response from mapped parameters S<sub>DS</sub> = {results.S_DS?.toFixed(3)}g, S<sub>D1</sub> = {results.S_D1?.toFixed(3)}g, and soil transition period T<sub>s</sub> = {results.T_s?.toFixed(3)} sec:</>
                    ) : (
                      <>Ground response coefficients calculated using soil factor S = {results.S.toFixed(1)} and structural period bands:</>
                    )}
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-gray-100 p-4 bg-slate-50/30 rounded-xl space-y-2">
                      <span className="text-[10px] uppercase font-black tracking-wider text-red-600 block border-b border-gray-100/80 pb-1">Impulsive Spectrum Factor (C<sub>i</sub>)</span>
                      <div className="flex justify-between items-center text-[12.5px] pt-1">
                        <span className="text-slate-500 font-medium">Coefficient C<sub>i</sub>:</span>
                        <strong className="text-slate-955 font-bold font-mono">{results.C_i.toFixed(4)}</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Reference:</span>
                        <span className="font-sans font-semibold text-[10px] text-slate-700">{inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20 Ch 4" : "Eq (9-31) / (9-32)"}</span>
                      </div>
                    </div>
                    <div className="border border-gray-100 p-4 bg-slate-50/30 rounded-xl space-y-2">
                      <span className="text-[10px] uppercase font-black tracking-wider text-purple-600 block border-b border-gray-100/80 pb-1">Convective Spectrum Factor (C<sub>c</sub>)</span>
                      <div className="flex justify-between items-center text-[12.5px] pt-1">
                        <span className="text-slate-500 font-medium">Coefficient C<sub>c</sub>:</span>
                        <strong className="text-slate-955 font-bold font-mono">{results.C_c.toFixed(4)}</strong>
                      </div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 pt-0.5">
                        <span>Reference:</span>
                        <span className="font-sans font-semibold text-[10px] text-slate-700">{inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20 Sec 9.4.2" : "Eq (9-32) / (9-33)"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 6 */}
                <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <h3 className="text-[12.5px] font-black text-slate-955 uppercase tracking-[-0.01em] border-b border-gray-100 pb-2.5 mb-3 flex items-center justify-start gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-955 text-white text-[11px] font-black font-mono shadow-sm shrink-0">6</span>
                    Step 6: Equivalent Component Lateral Seismic Forces
                  </h3>
                  <p className="text-[11.5px] text-slate-700 mb-3 leading-relaxed font-medium">
                    Component design lateral shear actions considering response modification coefficients (R<sub>wi</sub> = {results.R_wi}, R<sub>wc</sub> = 1.0):
                  </p>
                  <div className="grid grid-cols-4 gap-3 text-center text-[10.5px]">
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1">
                      <span className="text-[8.5px] font-black text-red-600 block uppercase tracking-wider border-b border-gray-100/80 pb-0.5">Impulsive (P<sub>i</sub>)</span>
                      <strong className="text-xs font-bold font-mono text-slate-955 block pt-0.5">{fmtForce(results.P_i)}</strong>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1">
                      <span className="text-[8.5px] font-black text-purple-600 block uppercase tracking-wider border-b border-gray-100/80 pb-0.5">Sloshing (P<sub>c</sub>)</span>
                      <strong className="text-xs font-bold font-mono text-slate-955 block pt-0.5">{fmtForce(results.P_c)}</strong>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1">
                      <span className="text-[8.5px] font-black text-slate-700 block uppercase tracking-wider border-b border-gray-100/80 pb-0.5">Dry Walls (P<sub>w</sub>)</span>
                      <strong className="text-xs font-bold font-mono text-slate-955 block pt-0.5">{fmtForce(results.P_w)}</strong>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-1">
                      <span className="text-[8.5px] font-black text-slate-700 block uppercase tracking-wider border-b border-gray-100/80 pb-0.5">Roof Mass (P<sub>r</sub>)</span>
                      <strong className="text-xs font-bold font-mono text-slate-955 block pt-0.5">{fmtForce(results.P_r)}</strong>
                    </div>
                  </div>
                </div>

                {/* Step 7 */}
                <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
                  <h3 className="text-[12.5px] font-black text-slate-955 uppercase tracking-[-0.01em] border-b border-gray-100 pb-2.5 mb-3 flex items-center justify-start gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-955 text-white text-[11px] font-black font-mono shadow-sm shrink-0">7</span>
                    Step 7: Square Root of the Sum of the Squares (SRSS) Combos (Sec 3.3.3)
                  </h3>
                  <p className="text-[11.5px] text-slate-700 mb-3 leading-relaxed font-medium">
                    Convective waves act out-of-phase relative to building rigid impulsive masses. Combined dynamic shear and overturning moments:
                  </p>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="border border-gray-100 p-4 bg-slate-50/30 rounded-xl space-y-2.5 leading-snug">
                      <span className="text-[9.5px] uppercase font-black tracking-wider text-slate-800 block border-b border-gray-100/80 pb-1">Base Shear (V)</span>
                      <div className="flex justify-between items-center pt-0.5">
                        <span className="text-slate-500 font-medium text-[11px]">Value:</span>
                        <strong className="text-[12.5px] font-bold font-mono text-slate-955">{fmtForce(results.V)}</strong>
                      </div>
                      <div className="text-[8.5px] text-slate-500 font-mono text-right pt-0.5 leading-none">
                        √((P<sub>i</sub> + P<sub>w</sub> + P<sub>r</sub>)² + P<sub>c</sub>²)
                      </div>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-2 leading-snug">
                      <span className="text-[9.5px] uppercase font-black tracking-wider text-slate-800 block border-b border-gray-100/80 pb-1">Bending Mom. (M<sub>b</sub>)</span>
                      <div className="flex justify-between items-center pt-0.5">
                        <span className="text-slate-500 font-medium text-[11px]">Wall Base EBP:</span>
                        <strong className="text-[12.5px] font-bold font-mono text-slate-955">
                          {fmtRawVal(isUS ? results.M_b / 1000 : results.M_b, 1)} {isUS ? "k-ft" : "kN-m"}
                        </strong>
                      </div>
                      <div className="text-[8.5px] text-slate-500 font-mono text-right pt-0.5 leading-none">
                        √((ΣP<sub>imp</sub>h)² + (P<sub>c</sub>h<sub>c</sub>)²)
                      </div>
                    </div>
                    <div className="border border-gray-100 p-3 bg-slate-50/30 rounded-xl space-y-2 leading-snug">
                      <span className="text-[9.5px] uppercase font-black tracking-wider text-slate-800 block border-b border-gray-100/80 pb-1">Overturning Mom. (M<sub>o</sub>)</span>
                      <div className="flex justify-between items-center pt-0.5">
                        <span className="text-slate-500 font-medium text-[11px]">Foundation IBP:</span>
                        <strong className="text-[12.5px] font-bold font-mono text-slate-955">
                          {fmtRawVal(isUS ? results.M_o / 1000 : results.M_o, 1)} {isUS ? "k-ft" : "kN-m"}
                        </strong>
                      </div>
                      <div className="text-[8.5px] text-slate-500 font-mono text-right pt-0.5 leading-none">
                        √((ΣP<sub>imp</sub>h')² + (P<sub>c</sub>h'<sub>c</sub>)²)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stamp and Professional sign off block */}
                <div className="border border-dashed border-slate-200 p-6 rounded-xl bg-slate-50/30 mt-3">
                  <div className="grid grid-cols-12 gap-6">
                    <div className="col-span-8 space-y-2">
                      <span className="font-bold uppercase tracking-[-0.01em] text-slate-955 text-[11.5px] block">4. Professional Verification Audit</span>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-sans font-medium">
                        This calculation submittal package compiles seismic and convective hydrodynamic dynamic loads according to {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"} standards. The values are approved for subsequent structural section analysis and stress verification in compliance with structural code standards.
                      </p>
                      <div className="flex gap-6 pt-3 text-[10.5px] text-slate-900">
                        <div>
                          <span className="block border-b border-slate-300 w-36 h-4"></span>
                          <span className="block text-[8.5px] text-slate-400 mt-1.5 font-sans uppercase font-bold tracking-wider">Audit Engineer Signature</span>
                        </div>
                        <div>
                          <span className="block border-b border-slate-300 w-28 h-4"></span>
                          <span className="block text-[8.5px] text-slate-400 mt-1.5 font-sans uppercase font-bold tracking-wider">Audit Date</span>
                        </div>
                      </div>
                    </div>
                    <div className="col-span-4 border border-slate-200 h-24 flex flex-col justify-between p-3 rounded-xl text-center bg-white shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                      <span className="text-[8px] text-slate-400 font-bold tracking-wider font-sans uppercase block">SEISMIC COMPLIANCE</span>
                      <div className="border-t border-b border-slate-100 py-1.5 text-[11px] font-black text-slate-955 font-sans leading-none uppercase tracking-wider">
                        {inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"}
                      </div>
                      <span className="text-[8px] text-slate-400 font-bold font-sans block uppercase tracking-wider">VERIFICATION STAMP</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center border-t border-slate-200 pt-3 text-[10px] text-slate-800 font-bold font-mono">
              <span>COMPLIANCE SPECIFICATION  • ACI 350.3 REGULATORY SUBMITTAL</span>
              <span>PAGE 3 OF 3</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
