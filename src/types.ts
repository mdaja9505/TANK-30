/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UnitSystem = "US" | "SI";

export interface TankInputs {
  unitSystem: UnitSystem;
  
  // Methodology configuration
  methodology?: "ACI_350_3_01" | "ACI_350_3_20";
  
  // Dimensions
  L: number;       // Inside length (parallel to force), ft or m
  B: number;       // Inside width (perpendicular to force), ft or m
  H_L: number;     // Design liquid depth, ft or m
  H_w: number;     // Wall height, ft or m
  t_w: number;     // Wall thickness, in or mm
  t_r: number;     // Roof thickness, in or mm (0 if no roof)
  w_add_roof: number; // Additional roof load, psf (lb/ft2) or kPa (kN/m2)
  
  // Materials
  f_c: number;     // Concrete compressive strength, psi or MPa
  gamma_c: number; // Specific weight of concrete, lb/ft3 or kN/m3
  gamma_L: number; // Specific weight of liquid, lb/ft3 or kN/m3
  
  // Seismic factors (ACI 350.3-01)
  zone: string;    // "1" (0.075), "2A" (0.15), "2B" (0.2), "3" (0.3), "4" (0.4)
  soilType: string; // "A" (1.0), "B" (1.2), "C" (1.5), "D" (2.0)
  importance: string; // "hazardous" (1.5), "emergency" (1.25), "standard" (1.0)
  structureType: "anchored_flexible" | "fixed_or_hinged" | "unanchored" | "elevated";
  buriedStatus: "on_grade" | "buried";

  // Seismic spectral parameters (ACI 350.3-20 / ASCE 7)
  S_s?: number;     // Mapped short period acceleration (e.g. 1.5)
  S_1?: number;     // Mapped 1-second period acceleration (e.g. 0.6)
  F_a?: number;     // Short-period site coefficient (e.g. 1.2)
  F_v?: number;     // Long-period site coefficient (e.g. 1.5)
  T_L?: number;     // Long-period transition period (e.g. 8.0)
  riskCategory?: "I" | "II" | "III" | "IV"; // Risk category for ACI 350.3-20
}

export interface CalculationResults {
  // Volume and weights
  W_L: number;     // Total liquid weight, lb or kN
  W_w: number;     // Total wall weight, lb or kN
  W_w_perp: number;// Mass of one wall perp to earthquake (W_w'), lb or kN
  W_r: number;     // Total roof weight (including surcharge), lb or kN
  
  // Dynamic design parts
  W_i: number;     // Impulsive liquid weight, lb or kN
  W_c: number;     // Convective liquid weight, lb or kN
  eps: number;     // Effective mass coefficient epsilon
  W_e: number;     // Effective dynamic mass (epsilon * W_w + W_r), lb or kN
  
  // Heights to C.G. (EBP)
  h_i: number;     // Impulsive height EBP, ft or m
  h_c: number;     // Convective height EBP, ft or m
  h_w: number;     // Walls center of mass height, ft or m
  h_r: number;     // Roof center of mass height, ft or m
  
  // Heights to C.G. (IBP)
  h_i_prime: number; // Impulsive height IBP, ft or m
  h_c_prime: number; // Convective height IBP, ft or m
  
  // Periods
  T_i: number;     // Fundamental period of impulsive component, sec
  T_c: number;     // Period of convective component, sec
  omega_i: number; // Circular frequency impulsive, rad/s
  omega_c: number; // Circular frequency convective, rad/s
  k_stiffness: number; // Flexural wall stiffness, lb/ft2 or kPa
  m_mass: number;  // Combined impulsive mass, lb-s2/ft4 or kN-s2/m4
  
  // Spectral coefficients
  Z: number;       // Seismic zone factor
  S: number;       // Soil profile coefficient
  I: number;       // Importance factor
  R_wi: number;    // Response modification factor impulsive
  R_wc: number;    // Response modification factor convective
  C_i: number;     // Spectral amplification factor impulsive
  C_c: number;     // Spectral amplification factor convective
  
  // ACI 350.3-20 specific result parameters
  S_DS?: number;   // Design short period spectral acceleration
  S_D1?: number;   // Design 1-sec period spectral acceleration
  T_s?: number;    // Soil/spectral transition period, Sec
  T_L?: number;    // Long transition period, Sec
  riskCategoryLabel?: string; // Human label for riskCategory
  
  // Lateral Forces
  P_w: number;     // Wall inertia lateral force, lb or kN
  P_r: number;     // Roof inertia lateral force, lb or kN
  P_i: number;     // Impulsive liquid lateral force, lb or kN
  P_c: number;     // Convective liquid lateral force, lb or kN
  V: number;       // Total horizontal base shear, lb or kN
  
  // Bending Moments (EBP) - above wall base, excluding base slab pressure
  M_w: number;     // Wall moment, ft-lb or kN-m
  M_r: number;     // Roof moment, ft-lb or kN-m
  M_i: number;     // Impulsive moment, ft-lb or kN-m
  M_c: number;     // Convective moment, ft-lb or kN-m
  M_b: number;     // Total bending moment cross-section (EBP), ft-lb or kN-m
  
  // Overturning Moments (IBP) - at tank base including base pressure
  M_i_prime: number; // Impulsive moment IBP, ft-lb or kN-m
  M_c_prime: number; // Convective moment IBP, ft-lb or kN-m
  M_o: number;       // Total overturning moment (IBP), ft-lb or kN-m
  
  // Freeboard sloshing
  d_max: number;    // Maximum sloshing wave height, ft or m
}
