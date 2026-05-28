/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TankInputs, CalculationResults } from "./types";

/**
 * Perform all seismic calculations for a rectangular liquid storing tank
 * according to ACI 350.3-01.
 */
export function calculateSeismic(inputs: TankInputs): CalculationResults {
  const {
    unitSystem,
    L,
    B,
    H_L,
    H_w,
    t_w,
    t_r,
    w_add_roof,
    f_c,
    gamma_c,
    gamma_L,
    zone,
    soilType,
    importance,
    structureType,
    buriedStatus,
  } = inputs;

  // 1. Environmental constants based on Unit System
  const g = unitSystem === "US" ? 32.174 : 9.80665; // acceleration due to gravity (ft/s^2 or m/s^2)
  
  // Weights (or equivalent weights) and densities:
  const rho_c = gamma_c / g; // concrete mass density (slugs/ft^3 or kN-s^2/m^4)
  const rho_L = gamma_L / g; // liquid mass density (slugs/ft^3 or kN-s^2/m^4)

  // 2. Concrete elastic modulus E_c
  // E_c = 57000 * sqrt(f'_c) in psi.
  // In SI, E_c = 4700 * sqrt(f'_c) in MPa.
  let E_c = 0;
  if (unitSystem === "US") {
    E_c = 57000 * Math.sqrt(f_c); // psi
  } else {
    E_c = 4700 * Math.sqrt(f_c); // MPa
  }

  // 3. Tank weights
  // Total Liquid weight
  const W_L = L * B * H_L * gamma_L;

  // Walls weight
  // In ACI 350.3, we have walls perpendicular to the seismic force (each is of length B) 
  // and walls parallel to the seismic force (each is of length L).
  // average wall thickness is t_w. (converted: t_w / 12 for US, t_w / 1000 for SI)
  const tw_factor = unitSystem === "US" ? t_w / 12 : t_w / 1000;
  
  // Mass of one wall perpendicular to the force (B * H_w * tw * gamma_c):
  // Let's call it W_w_perp (or W'_w in Page 10)
  const W_w_perp = B * H_w * tw_factor * gamma_c;
  
  // Mass of one wall parallel to the force (L * H_w * tw * gamma_c):
  const W_w_para = L * H_w * tw_factor * gamma_c;

  // Total walls weight
  const W_w = 2 * W_w_perp + 2 * W_w_para;

  // Roof weight (W_r):
  let W_r = 0;
  if (t_r > 0) {
    const tr_factor = unitSystem === "US" ? t_r / 12 : t_r / 1000;
    const roof_self_weight = L * B * tr_factor * gamma_c;
    const roof_add_weight = L * B * w_add_roof;
    W_r = roof_self_weight + roof_add_weight;
  }

  // 4. Dynamic Masses of Accelerating Liquid (Page 34, Eq 9-1 & 9-2)
  const L_HL_ratio = L / H_L;
  
  // Impulsive mass factor: Wi / WL = tanh[0.866 * L / H_L] / (0.866 * L / H_L)
  const factor_i = Math.tanh(0.866 * L_HL_ratio) / (0.866 * L_HL_ratio);
  const W_i = W_L * factor_i;

  // Convective mass factor: Wc / WL = 0.264 * L/H_L * tanh[3.16 * H_L / L]
  const factor_c = 0.264 * L_HL_ratio * Math.tanh(3.16 / L_HL_ratio);
  const W_c = W_L * factor_c;

  // 5. Effective mass coefficient (epsilon) for walls (Page 38, Eq 9-34)
  // epsilon = [0.0151 * (L/H_L)^2 - 0.1908 * (L/H_L) + 1.021] <= 1.0
  let eps = 0.0151 * Math.pow(L_HL_ratio, 2) - 0.1908 * L_HL_ratio + 1.021;
  if (eps > 1.0) eps = 1.0;
  if (eps < 0.0) eps = 0.0; // bounding

  // Effective dynamic mass (epsilon * W_w + W_r)
  const W_e = eps * W_w + W_r;

  // 6. Heights to center of gravity (EBP - Excluding Base Pressure) (Page 34, Eq 9-3 to 9-5)
  // Used for cross-sectional bending moments just above the foundation base slab
  let h_i = 0;
  if (L_HL_ratio < 1.333) {
    h_i = H_L * (0.5 - 0.09375 * L_HL_ratio);
  } else {
    h_i = H_L * 0.375;
  }

  // Convective height hc/H_L:
  // hc/H_L = 1 - (cosh[3.16 * H_L/L] - 1) / (3.16 * H_L/L * sinh[3.16 * H_L/L])
  const ratio_c_height = 3.16 / L_HL_ratio;
  const cosh_val = Math.cosh(ratio_c_height);
  const sinh_val = Math.sinh(ratio_c_height);
  let hc_HL_factor = 1.0;
  if (sinh_val !== 0) {
    hc_HL_factor = 1.0 - (cosh_val - 1) / (ratio_c_height * sinh_val);
  } else {
    hc_HL_factor = 0.375; // fallback
  }
  const h_c = H_L * hc_HL_factor;

  // Wall and roof centers of gravity
  const h_w = 0.5 * H_w; // walls C.G is midheight
  const h_r = H_w; // roof is at the top of the wall (or approximately there)

  // 7. Heights to center of gravity (IBP - Including Base Pressure) (Page 34/35, Eq 9-6 to 9-8)
  // Used for full foundation overturning moments, accounting for slab pressure
  let h_i_prime = 0;
  if (L_HL_ratio < 0.75) {
    h_i_prime = H_L * 0.45;
  } else {
    // h_i'/HL = 0.866 * (L/HL) / (2 * tanh[0.866 * L/HL]) - 1/8
    const tanh_val = Math.tanh(0.866 * L_HL_ratio);
    h_i_prime = H_L * ((0.866 * L_HL_ratio) / (2 * tanh_val) - 0.125);
  }

  // Convective height hc'/H_L:
  // hc'/H_L = 1 - (cosh[3.16 * H_L/L] - 2.01) / (3.16 * H_L/L * sinh[3.16 * H_L/L])
  let hc_prime_HL_factor = 1.0;
  if (sinh_val !== 0) {
    hc_prime_HL_factor = 1.0 - (cosh_val - 2.01) / (ratio_c_height * sinh_val);
  } else {
    hc_prime_HL_factor = 0.45; // fallback
  }
  const h_c_prime = H_L * hc_prime_HL_factor;

  // 8. Natural Periods of Vibration
  // (a) Impulsive Period T_i:
  // Page 35: m = m_w + m_i
  // m_w = H_w * tw_factor * rho_c
  const m_w = H_w * tw_factor * rho_c;

  // m_i = (W_i / W_L) * (L / 2) * H_L * rho_L
  const m_i = factor_i * (L / 2) * H_L * rho_L;

  // Combined impulsive mass:
  const m_mass = m_w + m_i;

  // Stiffness calculation (Commentary R9.2.4 page 35):
  // h = (h_w * m_w + h_i * m_i) / (m_w + m_i)
  const h_effective = (h_w * m_w + h_i * m_i) / m_mass;

  // US Stiffness: k = (E_c / 48) * (t_w / h)^3 (E_c: psi, t_w: in, h: ft)
  // SI Stiffness: k = (E_c / (4 * 10^6)) * (t_w / h)^3 (E_c: MPa, t_w: mm, h: m)
  let k_stiffness = 0;
  if (unitSystem === "US") {
    k_stiffness = (E_c / 48) * Math.pow(t_w / h_effective, 3);
  } else {
    k_stiffness = (E_c / 4000000) * Math.pow(t_w / h_effective, 3);
  }

  // Omega_i = sqrt(k_stiffness / m_mass)
  let omega_i = 0;
  let T_i = 0.05; // standard low default if division-by-zero
  if (m_mass > 0 && k_stiffness > 0) {
    omega_i = Math.sqrt(k_stiffness / m_mass);
    T_i = (2 * Math.PI) / omega_i;
  }

  // (b) Convective Period T_c:
  // lambda = sqrt(3.16 * g * tanh[3.16 * H_L / L])
  // T_c = (2*pi / lambda) * sqrt(L)
  const lambda = Math.sqrt(3.16 * g * Math.tanh(3.16 / L_HL_ratio));
  const omega_c = lambda / Math.sqrt(L);
  const T_c = (2 * Math.PI) / omega_c;

  // 9. Seismic Coefficients (Methodology Dependent)
  let Z = 0.075;
  let S = 1.0;
  let I = 1.0;
  let R_wi = 2.75;
  let R_wc = 1.0;
  let C_i = 1.0;
  let C_c = 1.0;

  // ACI 350.3-20 Specific auxiliary calculations
  let S_DS = 0;
  let S_D1 = 0;
  let T_s = 0;
  let T_L = 8.0;
  let riskCategoryLabel = "";

  if (inputs.methodology === "ACI_350_3_20") {
    const S_s_val = inputs.S_s ?? 1.5;
    const S_1_val = inputs.S_1 ?? 0.6;
    const F_a_val = inputs.F_a ?? 1.2;
    const F_v_val = inputs.F_v ?? 1.5;
    T_L = inputs.T_L ?? 8.0;
    const riskCat = inputs.riskCategory ?? "II";

    S_DS = (2 / 3) * S_s_val * F_a_val;
    S_D1 = (2 / 3) * S_1_val * F_v_val;
    T_s = S_DS > 0 ? S_D1 / S_DS : 0.1;

    // Importance factor based on ACI 350.3-20 Table 4.1.1a
    if (riskCat === "I") {
      I = 1.00;
      riskCategoryLabel = "Risk Category I (Standard)";
    } else if (riskCat === "III") {
      I = 1.25;
      riskCategoryLabel = "Risk Category III (Emergency / Major)";
    } else if (riskCat === "IV") {
      I = 1.50;
      riskCategoryLabel = "Risk Category IV (Critical / Hazardous)";
    } else {
      I = 1.00; // Risk Category II (Typical)
      riskCategoryLabel = "Risk Category II (Typical)";
    }

    // Response modification factors based on ACI 350.3-20 Table 4.1.1b
    R_wc = 1.0;
    if (structureType === "anchored_flexible") {
      R_wi = buriedStatus === "buried" ? 3.5 : 3.25;
    } else if (structureType === "fixed_or_hinged") {
      R_wi = buriedStatus === "buried" ? 3.25 : 2.25;
    } else if (structureType === "unanchored") {
      R_wi = buriedStatus === "buried" ? 2.25 : 1.5;
    } else if (structureType === "elevated") {
      R_wi = 2.25;
    }

    // Spec Z & S as 1.0 to retain uniform force equations
    Z = 1.0;
    S = 1.0;

    // Impulsive Spectral Acceleration Coefficient C_i (Eq 9.4.1a & 9.4.1b)
    if (T_i <= T_s) {
      C_i = S_DS;
    } else {
      C_i = S_D1 / T_i;
      if (C_i > S_DS) {
        C_i = S_DS;
      }
    }

    // Convective Spectral Acceleration Coefficient C_c (Eq 9.4.2a & 9.4.2b)
    if (T_c <= T_L) {
      C_c = (1.5 * S_D1) / T_c;
      if (C_c > 1.5 * S_DS) {
        C_c = 1.5 * S_DS;
      }
    } else {
      C_c = (1.5 * S_D1 * T_L) / (T_c * T_c);
    }

  } else {
    // ACI 350.3-01 calculations
    if (zone === "1") Z = 0.075;
    else if (zone === "2A") Z = 0.15;
    else if (zone === "2B") Z = 0.20;
    else if (zone === "3") Z = 0.30;
    else if (zone === "4") Z = 0.40;

    if (soilType === "A") S = 1.0;
    else if (soilType === "B") S = 1.2;
    else if (soilType === "C") S = 1.5;
    else if (soilType === "D") S = 2.0;

    if (importance === "hazardous") I = 1.5;
    else if (importance === "emergency") I = 1.25;
    else I = 1.0;

    R_wc = 1.0;
    if (structureType === "anchored_flexible") {
      R_wi = 4.5;
    } else if (structureType === "fixed_or_hinged") {
      R_wi = buriedStatus === "buried" ? 4.0 : 2.75;
    } else if (structureType === "unanchored") {
      R_wi = buriedStatus === "buried" ? 2.75 : 2.0;
    } else if (structureType === "elevated") {
      R_wi = 3.0;
    }

    // C_i for impulsive portion (ACI 350.3-01 page 38, Eq 9-31 to 9-33):
    C_i = 2.75 / S;
    if (T_i <= 0.31) {
      C_i = 2.75 / S;
    } else {
      C_i = 1.25 / Math.pow(T_i, 2 / 3);
      if (C_i > 2.75 / S) {
        C_i = 2.75 / S;
      }
    }

    // C_c for convective portion (ACI 350.3-01):
    C_c = 6.0 / Math.pow(T_c, 2);
    if (T_c < 2.4) {
      const Cc_approx = 1.875 / Math.pow(T_c, 2 / 3);
      C_c = Math.min(Cc_approx, 2.75 / S);
    }
  }

  // 11. Dynamic Lateral Forces (Page 16, Eq 4-1 to 4-4)
  // Wall design force (Pw) - note that ACI specifies dynamic wall force using epsilon
  // Pw = Z * S * I * C_i * (eps * W_w / R_wi)
  const P_w = Z * S * I * C_i * ((eps * W_w) / R_wi);

  // Roof design force (Pr):
  // Pr = Z * S * I * C_i * (W_r / R_wi)
  const P_r = Z * S * I * C_i * (W_r / R_wi);

  // Impulsive liquid force (Pi):
  // Pi = Z * S * I * C_i * (W_i / R_wi)
  const P_i = Z * S * I * C_i * (W_i / R_wi);

  // Convective liquid force (Pc):
  // Pc = Z * S * I * C_c * (W_c / R_wc)
  const P_c = Z * S * I * C_c * (W_c / R_wc);

  // Total horizontal base shear (Page 16, Eq 4-5)
  // V = sqrt((P_i + P_w + P_r)^2 + P_c^2)
  const V = Math.sqrt(Math.pow(P_i + P_w + P_r, 2) + Math.pow(P_c, 2));

  // 12. Bending Moments excluding base pressure (EBP) (Page 17, Eq 4-6 to 4-10)
  const M_w = P_w * h_w;
  const M_r = P_r * h_r;
  const M_i = P_i * h_i;
  const M_c = P_c * h_c;

  // Combined bending moment at wall base:
  // M_b = sqrt((M_i + M_w + M_r)^2 + M_c^2)
  const M_b = Math.sqrt(Math.pow(M_i + M_w + M_r, 2) + Math.pow(M_c, 2));

  // 13. Overturning Moments including base pressure (IBP) (Page 17, Eq 4-6, 4-7, 4-11 to 4-13)
  const M_i_prime = P_i * h_i_prime;
  const M_c_prime = P_c * h_c_prime;

  // Combined overturning moment including base slab:
  // M_o = sqrt((M_i' + M_w + M_r)^2 + M_c'^2)
  const M_o = Math.sqrt(Math.pow(M_i_prime + M_w + M_r, 2) + Math.pow(M_c_prime, 2));

  // 14. Freeboard sloshing (d_max)
  // d_max = (L/2) * (Z * S * I * C_c) (See Page 30, R7.1 Eq (a))
  // Wait, is it Z * S * I * C_c? Let's check Page 30:
  // "dmax = (L/2) * (Z * S * I * C_c)"
  // Let's implement this exactly!
  const d_max = (L / 2) * (Z * S * I * C_c);

  return {
    W_L,
    W_w,
    W_w_perp,
    W_r,
    W_i,
    W_c,
    eps,
    W_e,
    h_i,
    h_c,
    h_w,
    h_r,
    h_i_prime,
    h_c_prime,
    T_i,
    T_c,
    omega_i,
    omega_c,
    k_stiffness,
    m_mass,
    Z,
    S,
    I,
    R_wi,
    R_wc,
    C_i,
    C_c,
    S_DS,
    S_D1,
    T_s,
    T_L,
    riskCategoryLabel,
    P_w,
    P_r,
    P_i,
    P_c,
    V,
    M_w,
    M_r,
    M_i,
    M_c,
    M_b,
    M_i_prime,
    M_c_prime,
    M_o,
    d_max,
  };
}
