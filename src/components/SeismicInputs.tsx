/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { TankInputs, UnitSystem } from "../types";
import { 
  Ruler, 
  Settings2, 
  Anchor, 
  HelpCircle, 
  Lightbulb,
  Sparkles,
  Layers,
} from "lucide-react";
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent 
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SeismicInputsProps {
  inputs: TankInputs;
  onChange: (inputs: TankInputs) => void;
  onLoadPreset: (presetName: string) => void;
}

export default function SeismicInputs({ inputs, onChange, onLoadPreset }: SeismicInputsProps) {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    let typedValue: any = value;
    
    if (type === "number") {
      typedValue = value === "" ? 0 : parseFloat(value);
    }
    
    onChange({
      ...inputs,
      [name]: typedValue
    });
  };

  const handleSelectChange = (name: string, value: string) => {
    onChange({
      ...inputs,
      [name]: value
    });
  };

  const handleUnitToggle = (sys: UnitSystem) => {
    if (inputs.unitSystem === sys) return;

    const isToSI = sys === "SI";
    const ftToM = 0.3048;
    const inToMm = 25.4;
    const psfToKpa = 0.04788;
    const psiToMpa = 0.006895;
    const pcfToKnm3 = 0.1571;

    onChange({
      ...inputs,
      unitSystem: sys,
      L: isToSI ? parseFloat((inputs.L * ftToM).toFixed(2)) : parseFloat((inputs.L / ftToM).toFixed(1)),
      B: isToSI ? parseFloat((inputs.B * ftToM).toFixed(2)) : parseFloat((inputs.B / ftToM).toFixed(1)),
      H_L: isToSI ? parseFloat((inputs.H_L * ftToM).toFixed(2)) : parseFloat((inputs.H_L / ftToM).toFixed(1)),
      H_w: isToSI ? parseFloat((inputs.H_w * ftToM).toFixed(2)) : parseFloat((inputs.H_w / ftToM).toFixed(1)),
      t_w: isToSI ? parseFloat((inputs.t_w * inToMm).toFixed(0)) : parseFloat((inputs.t_w / inToMm).toFixed(1)),
      t_r: isToSI ? parseFloat((inputs.t_r * inToMm).toFixed(0)) : parseFloat((inputs.t_r / inToMm).toFixed(1)),
      w_add_roof: isToSI ? parseFloat((inputs.w_add_roof * psfToKpa).toFixed(3)) : parseFloat((inputs.w_add_roof / psfToKpa).toFixed(1)),
      f_c: isToSI ? parseFloat((inputs.f_c * psiToMpa).toFixed(1)) : parseFloat((inputs.f_c / psiToMpa).toFixed(0)),
      gamma_c: isToSI ? parseFloat((inputs.gamma_c * pcfToKnm3).toFixed(2)) : parseFloat((inputs.gamma_c / pcfToKnm3).toFixed(0)),
      gamma_L: isToSI ? parseFloat((inputs.gamma_L * pcfToKnm3).toFixed(2)) : parseFloat((inputs.gamma_L / pcfToKnm3).toFixed(1)),
    });
  };

  const handleMethodologyChange = (method: "ACI_350_3_01" | "ACI_350_3_20") => {
    onChange({
      ...inputs,
      methodology: method
    });
  };

  const currentUnitLabel = (usLabel: string, siLabel: string) => {
    return inputs.unitSystem === "US" ? usLabel : siLabel;
  };

  return (
    <div className="space-y-6">
      
      {/* Parameter Controls & Presets Header Card */}
      <Card className="shadow-xs border-border bg-card">
        <CardHeader className="p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-[15px] sm:text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-primary animate-spin-slow" />
              Design Parameters
            </CardTitle>
            <CardDescription className="text-xs sm:text-[11px] text-muted-foreground leading-relaxed">
              Configure tank geometry, concrete properties, and seismic coefficients based on ACI 350.3 methodology.
            </CardDescription>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap gap-3 items-center justify-start xl:justify-end">
            {/* Standard Switcher */}
            <div className="flex flex-col gap-1 items-start">
              <span className="text-[10px] uppercase font-bold text-muted-foreground/80 tracking-wider">Methodology</span>
              <div className="flex bg-muted p-0.5 rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => handleMethodologyChange("ACI_350_3_01")}
                  className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer ${
                    (inputs.methodology ?? "ACI_350_3_01") === "ACI_350_3_01"
                      ? "bg-background text-primary shadow-xs font-mono"
                      : "text-muted-foreground hover:text-foreground font-sans"
                  }`}
                >
                  350.3-01
                </button>
                <button
                  type="button"
                  onClick={() => handleMethodologyChange("ACI_350_3_20")}
                  className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer ${
                    inputs.methodology === "ACI_350_3_20"
                      ? "bg-background text-primary shadow-xs font-mono"
                      : "text-muted-foreground hover:text-foreground font-sans"
                  }`}
                >
                  350.3-20
                </button>
              </div>
            </div>

            {/* Units switch */}
            <div className="flex flex-col gap-1 items-start">
              <span className="text-[10px] uppercase font-bold text-muted-foreground/80 tracking-wider">Unit System</span>
              <div className="flex bg-muted p-0.5 rounded-lg border border-border">
                <button
                  type="button"
                  onClick={() => handleUnitToggle("US")}
                  className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer ${
                    inputs.unitSystem === "US"
                      ? "bg-background text-primary shadow-xs font-mono"
                      : "text-muted-foreground hover:text-foreground font-sans"
                  }`}
                >
                  US Standard
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitToggle("SI")}
                  className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer ${
                    inputs.unitSystem === "SI"
                      ? "bg-background text-primary shadow-xs font-mono"
                      : "text-muted-foreground hover:text-foreground font-sans"
                  }`}
                >
                  International
                </button>
              </div>
            </div>
          </div>
        </CardHeader>
        
        {/* Dynamic Preset Switcher Panel */}
        <div className="px-4 pb-4 pt-1 flex flex-wrap items-center gap-2 border-t border-border bg-muted/20">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-100" />
            Quick Presets:
          </span>
          <button
            type="button"
            onClick={() => onLoadPreset("reservoir")}
            className="px-2.5 py-1 text-[11px] font-semibold uppercase font-sans bg-background hover:bg-muted text-foreground border border-border rounded-md shadow-2xs transition"
          >
            Reservoir (US)
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("industrial")}
            className="px-2.5 py-1 text-[11px] font-semibold uppercase font-sans bg-background hover:bg-muted text-foreground border border-border rounded-md shadow-2xs transition"
          >
            Wastewater (US)
          </button>
          <button
            type="button"
            onClick={() => onLoadPreset("chemical")}
            className="px-2.5 py-1 text-[11px] font-semibold uppercase font-sans bg-background hover:bg-muted text-foreground border border-border rounded-md shadow-2xs transition"
          >
            Chemical (SI)
          </button>
        </div>
      </Card>

      {/* 1. Tank Geometry Card */}
      <Card className="shadow-xs border-border bg-card">
        <CardHeader className="bg-muted/30 px-4 py-2 border-b border-border">
          <CardTitle className="font-heading font-bold text-xs uppercase tracking-widest text-foreground flex items-center gap-2">
            <Ruler className="w-4 h-4 text-muted-foreground" />
            1. Tank Geometry & Dimensions
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="L" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Length L (Parallel to Shear)</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("ft", "m")}</span>
            </div>
            <Input
              id="L"
              type="number"
              step="0.1"
              name="L"
              value={inputs.L}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Inside width parallel to earthquake</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="B" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Width B (Perpendicular)</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("ft", "m")}</span>
            </div>
            <Input
              id="B"
              type="number"
              step="0.1"
              name="B"
              value={inputs.B}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Inside width perpendicular to earthquake</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="H_L" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Liquid Depth H_L</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("ft", "m")}</span>
            </div>
            <Input
              id="H_L"
              type="number"
              step="0.1"
              name="H_L"
              value={inputs.H_L}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Effective depth of stored process liquid</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="H_w" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Wall Height H_w</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("ft", "m")}</span>
            </div>
            <Input
              id="H_w"
              type="number"
              step="0.1"
              name="H_w"
              value={inputs.H_w}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Inside vertical height of wall</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="t_w" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Wall Thickness t_w</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("in", "mm")}</span>
            </div>
            <Input
              id="t_w"
              type="number"
              step="0.5"
              name="t_w"
              value={inputs.t_w}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Primary concrete wall thickness</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="t_r" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Roof Thickness t_r</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("in", "mm")}</span>
            </div>
            <Input
              id="t_r"
              type="number"
              step="0.5"
              name="t_r"
              value={inputs.t_r}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Set to 0 if open-topped</p>
          </div>
          
          <div className="sm:col-span-2 lg:col-span-1 flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="w_add_roof" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Add. Roof Load</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("psf", "kN/m²")}</span>
            </div>
            <Input
              id="w_add_roof"
              type="number"
              step="1"
              name="w_add_roof"
              value={inputs.w_add_roof}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Superimposed dead / snow roof loads</p>
          </div>
        </CardContent>
      </Card>

      {/* 2. Material Weights Card */}
      <Card className="shadow-xs border-border bg-card">
        <CardHeader className="bg-muted/30 px-4 py-2 border-b border-border">
          <CardTitle className="font-heading font-bold text-xs uppercase tracking-widest text-foreground flex items-center gap-2">
            <Layers className="w-4 h-4 text-muted-foreground" />
            2. Material Weights & Concrete Grade
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="f_c" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Concrete f'c</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("psi", "MPa")}</span>
            </div>
            <Input
              id="f_c"
              type="number"
              step="100"
              name="f_c"
              value={inputs.f_c}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">To calculate concrete stiffness Modulus Ec</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="gamma_c" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Concrete Density γ_c</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("lb/ft³", "kN/m³")}</span>
            </div>
            <Input
              id="gamma_c"
              type="number"
              step="1"
              name="gamma_c"
              value={inputs.gamma_c}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Typically 150 pcf or 23.56 kN/m³</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="gamma_L" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Liquid Density γ_L</Label>
              <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">{currentUnitLabel("lb/ft³", "kN/m³")}</span>
            </div>
            <Input
              id="gamma_L"
              type="number"
              step="0.1"
              name="gamma_L"
              value={inputs.gamma_L}
              onChange={handleInputChange}
              className="font-mono text-xs dark:bg-input/20 h-9"
            />
            <p className="text-[9px] text-muted-foreground leading-none">Typically 62.4 pcf or 9.81 kN/m³ representing water</p>
          </div>
        </CardContent>
      </Card>

      {/* 3. Seismic & Soil Factors Card */}
      <Card className="shadow-xs border-border bg-card">
        <CardHeader className="bg-muted/30 px-4 py-2.5 border-b border-border">
          <CardTitle className="font-heading font-bold text-sm sm:text-xs uppercase tracking-widest text-foreground flex items-center gap-2">
            <Anchor className="w-4 h-4 text-muted-foreground" />
            3. Seismic & Soil Factors ({inputs.methodology === "ACI_350_3_20" ? "ACI 350.3-20" : "ACI 350.3-01"})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-5">
          {inputs.methodology === "ACI_350_3_20" ? (
            /* --- ACI 350.3-20 Inputs Pathway --- */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                
                {/* S_s */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label htmlFor="S_s" className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">
                      Short Period Accel. (Ss)
                    </Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">g</span>
                  </div>
                  <Input
                    id="S_s"
                    type="number"
                    step="0.05"
                    name="S_s"
                    value={inputs.S_s ?? 1.5}
                    onChange={handleInputChange}
                    className="font-mono text-sm sm:text-xs dark:bg-input/20 h-10 sm:h-9"
                  />
                  <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Mapped MCER spectral acceleration (0.2s)</p>
                </div>

                {/* S_1 */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label htmlFor="S_1" className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">
                      1-Sec Period Accel. (S1)
                    </Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">g</span>
                  </div>
                  <Input
                    id="S_1"
                    type="number"
                    step="0.05"
                    name="S_1"
                    value={inputs.S_1 ?? 0.6}
                    onChange={handleInputChange}
                    className="font-mono text-sm sm:text-xs dark:bg-input/20 h-10 sm:h-9"
                  />
                  <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Mapped MCER spectral acceleration (1.0s)</p>
                </div>

                {/* F_a */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label htmlFor="F_a" className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">
                      Site Coeff. (Fa)
                    </Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">Fa</span>
                  </div>
                  <Input
                    id="F_a"
                    type="number"
                    step="0.05"
                    name="F_a"
                    value={inputs.F_a ?? 1.2}
                    onChange={handleInputChange}
                    className="font-mono text-sm sm:text-xs dark:bg-input/20 h-10 sm:h-9"
                  />
                  <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Soil site amplification at short periods</p>
                </div>

                {/* F_v */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label htmlFor="F_v" className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">
                      Site Coeff. (Fv)
                    </Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">Fv</span>
                  </div>
                  <Input
                    id="F_v"
                    type="number"
                    step="0.05"
                    name="F_v"
                    value={inputs.F_v ?? 1.5}
                    onChange={handleInputChange}
                    className="font-mono text-sm sm:text-xs dark:bg-input/20 h-10 sm:h-9"
                  />
                  <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Soil site amplification at 1-sec period</p>
                </div>

                {/* T_L */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label htmlFor="T_L" className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">
                      Transition Period (TL)
                    </Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 border border-border rounded-xs uppercase leading-none">Sec</span>
                  </div>
                  <Input
                    id="T_L"
                    type="number"
                    step="1.0"
                    name="T_L"
                    value={inputs.T_L ?? 8.0}
                    onChange={handleInputChange}
                    className="font-mono text-sm sm:text-xs dark:bg-input/20 h-10 sm:h-9"
                  />
                  <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Long-period transition from ASCE 7 maps</p>
                </div>

                {/* Risk Category */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1">
                      Risk Category
                    </Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.2 border border-border rounded-xs uppercase leading-none">CLASS</span>
                  </div>
                  <Select value={inputs.riskCategory ?? "II"} onValueChange={(val) => handleSelectChange("riskCategory", val)}>
                    <SelectTrigger className="w-full text-sm sm:text-xs font-sans h-10 sm:h-9">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="I">Category I (Low danger)</SelectItem>
                      <SelectItem value="II">Category II (Standard storage)</SelectItem>
                      <SelectItem value="III">Category III (Emergency infrastructure)</SelectItem>
                      <SelectItem value="IV">Category IV (Critical content / Toxic)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Maps Category load factors</p>
                </div>

              </div>

              {/* Boundary Base and Ductility Parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1.5 border-t border-border/60">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">Boundary Base</Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1 py-0.2 border border-border rounded-xs uppercase leading-none">BASE</span>
                  </div>
                  <Select value={inputs.structureType} onValueChange={(val) => handleSelectChange("structureType", val)}>
                    <SelectTrigger className="w-full text-sm sm:text-xs font-sans h-10 sm:h-9">
                      <SelectValue placeholder="Select Boundary" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed_or_hinged">Fixed or Hinged Base</SelectItem>
                      <SelectItem value="anchored_flexible">Anchored, Flexible Base</SelectItem>
                      <SelectItem value="unanchored">Unanchored Base</SelectItem>
                      <SelectItem value="elevated">Elevated Tank structure</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Required for seismic modification modifier Ri</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline">
                    <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">Soil transition calculation</Label>
                    <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1 py-0.2 border border-border rounded-xs uppercase leading-none">INFO</span>
                  </div>
                  <div className="p-2 border border-border leading-relaxed bg-muted/30 text-muted-foreground text-[11px] sm:text-[10px] rounded-md h-10 sm:h-9 flex items-center font-mono">
                    Ts = S_D1 / S_DS = {((inputs.S_1 ?? 0.6) * (inputs.F_v ?? 1.5) / ((inputs.S_s ?? 1.5) * (inputs.F_a ?? 1.2))).toFixed(3)} sec
                  </div>
                  <p className="text-[11.5px] sm:text-[9.5px] text-muted-foreground leading-normal">Defines peak plateau transition boundary period</p>
                </div>
              </div>
            </div>
          ) : (
            /* --- ACI 350.3-01 Inputs Pathway --- */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-baseline">
                  <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1">
                    Seismic Zone
                    <HelpCircle className="w-3.5 h-3.5 text-muted-foreground/60 animate-pulse" title="Table 4(a) seismic factors" />
                  </Label>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1 py-0.2 border border-border rounded-xs uppercase leading-none">Factor Z</span>
                </div>
                <Select value={inputs.zone} onValueChange={(val) => handleSelectChange("zone", val)}>
                  <SelectTrigger className="w-full text-sm sm:text-xs font-mono h-10 sm:h-9">
                    <SelectValue placeholder="Select Zone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Zone 1 (Z = 0.075)</SelectItem>
                    <SelectItem value="2A">Zone 2A (Z = 0.15)</SelectItem>
                    <SelectItem value="2B">Zone 2B (Z = 0.20)</SelectItem>
                    <SelectItem value="3">Zone 3 (Z = 0.30)</SelectItem>
                    <SelectItem value="4">Zone 4 (Z = 0.40)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Standard acceleration coefficient</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-baseline">
                  <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1">
                    Soil Profile
                    <HelpCircle className="w-3.5 h-3.5 text-muted-foreground/60 animate-pulse" title="Table 4(b) design soil profile" />
                  </Label>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1 py-0.2 border border-border rounded-xs uppercase leading-none">Factor S</span>
                </div>
                <Select value={inputs.soilType} onValueChange={(val) => handleSelectChange("soilType", val)}>
                  <SelectTrigger className="w-full text-sm sm:text-xs font-mono h-10 sm:h-9">
                    <SelectValue placeholder="Select Soil Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">Type A: Hard Rock (S = 1.0)</SelectItem>
                    <SelectItem value="B">Type B: Dense Soil (S = 1.2)</SelectItem>
                    <SelectItem value="C">Type C: Stiff Clay/Sandy (S = 1.5)</SelectItem>
                    <SelectItem value="D">Type D: Soft Clay (S = 2.0)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Higher factor multiplies seismic load</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-baseline">
                  <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1">
                    Importance Cat.
                    <HelpCircle className="w-3.5 h-3.5 text-muted-foreground/60 animate-pulse" title="Table 4(c) Importance category" />
                  </Label>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1 py-0.2 border border-border rounded-xs uppercase leading-none">Factor I</span>
                </div>
                <Select value={inputs.importance} onValueChange={(val) => handleSelectChange("importance", val)}>
                  <SelectTrigger className="w-full text-sm sm:text-xs font-mono h-10 sm:h-9">
                    <SelectValue placeholder="Select Importance" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hazardous">Hazardous contents (I = 1.5)</SelectItem>
                    <SelectItem value="emergency">Emergency / Lifeline (I = 1.25)</SelectItem>
                    <SelectItem value="standard">Standard Storage (I = 1.0)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Critical utility relevance status</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-baseline">
                  <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground/90">Boundary Base</Label>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground font-mono bg-muted px-1 py-0.2 border border-border rounded-xs uppercase leading-none">BASE</span>
                </div>
                <Select value={inputs.structureType} onValueChange={(val) => handleSelectChange("structureType", val)}>
                  <SelectTrigger className="w-full text-sm sm:text-xs font-sans h-10 sm:h-9">
                    <SelectValue placeholder="Select Boundary" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed_or_hinged">Fixed or Hinged Base</SelectItem>
                    <SelectItem value="anchored_flexible">Anchored, Flexible Base</SelectItem>
                    <SelectItem value="unanchored">Unanchored Base</SelectItem>
                    <SelectItem value="elevated">Elevated Tank structure</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[11px] sm:text-[9.5px] text-muted-foreground leading-normal">Restriction & containment structure grade</p>
              </div>

            </div>
          )}

          {/* Interactive Buried Selector and guidelines in Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-muted/30 p-4 border border-border rounded-lg">
            <div className="flex flex-col justify-center space-y-2">
              <Label className="text-sm sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                Structure Installation Setup
              </Label>
              <div className="flex items-center gap-3">
                <Switch 
                  id="buried-status-switch" 
                  checked={inputs.buriedStatus === "buried"}
                  onCheckedChange={(checked) => handleSelectChange("buriedStatus", checked ? "buried" : "on_grade")}
                />
                <Label htmlFor="buried-status-switch" className="text-sm sm:text-xs font-bold text-foreground cursor-pointer uppercase font-mono">
                  {inputs.buriedStatus === "buried" ? "Buried Structure" : "On-Grade Tank"}
                </Label>
              </div>
              <p className="text-[11px] sm:text-[10px] text-muted-foreground leading-relaxed">
                Buried status permits larger R_wi response coefficient, which yields lower factored impulsive forces.
              </p>
            </div>
            
            <div className="flex gap-2.5 items-start">
              <div className="p-2 bg-primary/10 text-primary border border-primary/20 rounded-lg">
                <Lightbulb className="w-4 h-4 shrink-0" />
              </div>
              <div>
                <span className="text-[12px] sm:text-[11px] font-bold uppercase tracking-wider text-foreground block">Ductility Guidelines</span>
                <p className="text-[11.5px] sm:text-[10px] leading-relaxed text-muted-foreground font-sans">
                  The convective response modification factor R_wc is always 1.0! The impulsive modifier R_wi ranges from {inputs.methodology === "ACI_350_3_20" ? "1.5 to 3.5" : "2.0 to 4.5"} based on dynamic ductility structures.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
