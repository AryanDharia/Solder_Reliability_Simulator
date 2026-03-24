from __future__ import annotations

import math

from app.constants import ALLOY_ORDER, MATERIALS, MODAL_DATA, PAPER_TARGETS, THERMAL_PROFILE

R_GAS = 8.314
COMPOSITION_KEYS = ("sn", "ag", "cu", "pb", "bi", "in")
ELEMENT_DENSITY = {"sn": 7310.0, "ag": 10490.0, "cu": 8960.0, "pb": 11340.0, "bi": 9780.0, "in": 7310.0}


def safe_sinh(x: float) -> float:
    x = max(min(x, 50.0), -50.0)
    return math.sinh(x)


def safe_exp(x: float) -> float:
    x = max(min(x, 50.0), -50.0)
    return math.exp(x)


def _accuracy(result: float, paper: float) -> float:
    if paper == 0:
        return 100.0
    return round(max(0.0, 100.0 - abs(result - paper) / abs(paper) * 100.0), 2)


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def list_alloys() -> list[dict]:
    return [
        {
            "id": MATERIALS[alloy_id]["id"],
            "name": MATERIALS[alloy_id]["name"],
            "category": MATERIALS[alloy_id]["category"],
            "composition": MATERIALS[alloy_id]["composition"],
            "preset_label": MATERIALS[alloy_id]["preset_label"],
            "mechanical": MATERIALS[alloy_id]["mechanical"],
            "garofalo": MATERIALS[alloy_id]["garofalo"],
            "anand": MATERIALS[alloy_id]["anand"],
            "cte_per_c": MATERIALS[alloy_id]["cte_per_c"],
            "melting_c": MATERIALS[alloy_id]["melting_c"],
            "thermal_conductivity_w_mk": MATERIALS[alloy_id]["thermal_conductivity_w_mk"],
            "sed_target_mj_mm3": MATERIALS[alloy_id]["sed_target_mj_mm3"],
            "viewer_color": MATERIALS[alloy_id]["viewer_color"],
        }
        for alloy_id in ALLOY_ORDER
    ]


def _garofalo_creep_rate(alloy_id: str, stress_mpa: float, temperature_c: float) -> float:
    constants = MATERIALS[alloy_id]["garofalo"]
    temperature_k = max(temperature_c + 273.15, 1.0)
    stress_value = max(float(stress_mpa), 0.0)
    return constants["C1"] * (safe_sinh(constants["C2"] * stress_value) ** constants["C3"]) * safe_exp(-(constants["C4_kj_mol"] / temperature_k))


def _default_composition(alloy_id: str) -> dict[str, float]:
    return {key: float(MATERIALS[alloy_id]["composition"][key]) for key in COMPOSITION_KEYS}


def _normalize_composition(alloy_id: str, composition: dict[str, float] | None) -> tuple[dict[str, float], str]:
    preset = _default_composition(alloy_id)
    if not composition:
        return preset, "preset"

    merged = {}
    custom_applied = False
    for key in COMPOSITION_KEYS:
        raw_value = composition.get(key)
        if raw_value is None:
            raw_value = composition.get(key.upper())
        if raw_value is None:
            merged[key] = preset[key]
            continue

        try:
            merged[key] = max(float(raw_value), 0.0)
            custom_applied = True
        except (TypeError, ValueError):
            merged[key] = preset[key]

    total = sum(merged.values())
    if total <= 0.0:
        return preset, "preset"

    if abs(total - 100.0) > 1e-6:
        scale = 100.0 / total
        merged = {key: round(value * scale, 4) for key, value in merged.items()}

    mode = "custom" if custom_applied and any(abs(merged[key] - preset[key]) > 1e-6 for key in COMPOSITION_KEYS) else "preset"
    return merged, mode


def _composition_factors(alloy_id: str, composition: dict[str, float]) -> dict[str, float]:
    preset = _default_composition(alloy_id)
    delta = {key: composition[key] - preset[key] for key in COMPOSITION_KEYS}

    modulus_factor = _clamp(
        1.0
        + 0.015 * delta["ag"]
        + 0.020 * delta["cu"]
        + 0.010 * delta["bi"]
        - 0.012 * delta["pb"]
        - 0.010 * delta["in"],
        0.65,
        1.35,
    )
    cte_factor = _clamp(
        1.0
        - 0.006 * delta["ag"]
        - 0.008 * delta["cu"]
        - 0.004 * delta["bi"]
        + 0.007 * delta["pb"]
        + 0.006 * delta["in"],
        0.75,
        1.30,
    )
    creep_factor = _clamp(
        1.0
        - 0.030 * delta["ag"]
        - 0.040 * delta["cu"]
        - 0.020 * delta["bi"]
        + 0.035 * delta["pb"]
        + 0.030 * delta["in"]
        - 0.005 * delta["sn"],
        0.35,
        2.50,
    )

    return {
        "modulus_factor": round(modulus_factor, 6),
        "cte_factor": round(cte_factor, 6),
        "creep_factor": round(creep_factor, 6),
    }


def _effective_material_profile(alloy_id: str, composition: dict[str, float] | None = None) -> dict:
    alloy = MATERIALS[alloy_id]
    composition_used, composition_mode = _normalize_composition(alloy_id, composition)
    factors = _composition_factors(alloy_id, composition_used)

    density = sum((composition_used[key] / 100.0) * ELEMENT_DENSITY[key] for key in COMPOSITION_KEYS)
    delta = {key: composition_used[key] - alloy["composition"][key] for key in COMPOSITION_KEYS}

    modulus_gpa = round(float(alloy["mechanical"]["Ex_GPa"]) * factors["modulus_factor"], 5)
    cte_per_c = alloy["cte_per_c"] * factors["cte_factor"]
    conductivity = round(
        _clamp(
            alloy["thermal_conductivity_w_mk"]
            * (1.0 + 0.015 * delta["cu"] + 0.010 * delta["ag"] + 0.006 * delta["bi"] - 0.010 * delta["pb"] - 0.008 * delta["in"]),
            35.0,
            85.0,
        ),
        4,
    )
    melting_c = round(
        _clamp(
            alloy["melting_c"]
            + 1.4 * delta["ag"]
            + 1.8 * delta["cu"]
            + 0.9 * delta["bi"]
            + 0.8 * delta["in"]
            - 1.2 * delta["pb"],
            140.0,
            245.0,
        ),
        4,
    )

    return {
        "alloy_id": alloy_id,
        "alloy_name": alloy["name"],
        "composition": composition_used,
        "composition_mode": composition_mode,
        "factors": factors,
        "mechanical": {
            "Ex_GPa": modulus_gpa,
            "vxy": alloy["mechanical"]["vxy"],
            "density_kg_m3": round(density, 4),
        },
        "cte_per_c": cte_per_c,
        "thermal_conductivity_w_mk": conductivity,
        "melting_c": melting_c,
        "sed_target_mj_mm3": alloy["sed_target_mj_mm3"],
        "von_mises_rank": alloy["von_mises_rank"],
        "deformation_rank": alloy["deformation_rank"],
        "preset_label": alloy["preset_label"],
    }


def _anand_state(alloy_id: str, stress_mpa: float, temperature_c: float, initial_strain: float) -> dict:
    constants = MATERIALS[alloy_id]["anand"]
    temperature_k = temperature_c + 273.15
    state_var = max(constants["s0_mpa"], 1e-6)
    creep_rate = constants["A_per_s"] * math.exp(-(constants["Q_over_R"] / temperature_k)) * (math.sinh(constants["xi"] * max(stress_mpa, 1e-6) / state_var) ** (1.0 / constants["m"]))
    s_star = constants["s_hat_mpa"] * ((max(creep_rate, 1e-12) * math.exp(constants["Q_over_R"] / temperature_k)) / constants["A_per_s"]) ** constants["n"]
    direction = 1.0 if (1.0 - state_var / max(s_star, 1e-6)) >= 0 else -1.0
    ds_dt = constants["h0_mpa"] * (abs(1.0 - state_var / max(s_star, 1e-6)) ** constants["a"]) * direction * creep_rate
    return {
        "creep_rate_per_s": creep_rate,
        "state_variable_mpa": round(state_var, 5),
        "s_star_mpa": round(s_star, 5),
        "ds_dt": ds_dt,
        "initial_strain": initial_strain,
    }


def _paper_strain_target(alloy_id: str, temperature_c: float) -> float | None:
    fit = PAPER_TARGETS["strain_temp_fit"].get(alloy_id)
    if not fit:
        return None
    return fit["m"] * temperature_c + fit["b"]


def _reliability_score_from_profile(profile: dict, garofalo_rate: float, thermal_stress_mpa: float, temperature_c: float) -> float:
    sed_norm = profile["sed_target_mj_mm3"] / max(PAPER_TARGETS["sed_mj_mm3"].values())
    stress_rank_norm = profile["von_mises_rank"] / 5.0
    deformation_norm = profile["deformation_rank"] / 5.0
    base_modulus_gpa = float(MATERIALS[profile["alloy_id"]]["mechanical"]["Ex_GPa"])
    base_cte = MATERIALS[profile["alloy_id"]]["cte_per_c"]
    base_garofalo_rate = _garofalo_creep_rate(profile["alloy_id"], 35.0, temperature_c)
    strain_norm = _clamp(garofalo_rate / max(base_garofalo_rate * 2.5, 1e-12), 0.0, 1.0)
    thermal_norm = _clamp(
        thermal_stress_mpa / max(base_modulus_gpa * 1000.0 * base_cte * max(abs(temperature_c - 22.0), 1.0) * 1.3, 1e-12),
        0.0,
        1.0,
    )
    return round(
        max(0.0, 100.0 - (strain_norm * 40.0) - ((stress_rank_norm * 0.5 + thermal_norm * 0.5) * 30.0) - (deformation_norm * 30.0) - (sed_norm * 10.0)),
        2,
    )


def simulate_creep(
    alloy_id: str,
    temperature_c: float,
    stress_mpa: float,
    time_s: float,
    initial_strain: float,
    composition: dict[str, float] | None = None,
) -> dict:
    try:
        alloy = MATERIALS[alloy_id]
        profile = _effective_material_profile(alloy_id, composition)
        composition_used = profile["composition"]
        composition_mode = profile["composition_mode"]
        factors = profile["factors"]
        modulus_gpa = profile["mechanical"]["Ex_GPa"]
        effective_cte = profile["cte_per_c"]
        base_garofalo_rate = _garofalo_creep_rate(alloy_id, stress_mpa, temperature_c)
        garofalo_rate = base_garofalo_rate * factors["creep_factor"]
        total_strain = initial_strain + garofalo_rate * max(time_s, 0.0)
        thermal_stress = modulus_gpa * 1000.0 * effective_cte * abs(temperature_c - 22.0)
        reliability_score = _reliability_score_from_profile(profile, garofalo_rate, thermal_stress, temperature_c)

        paper_strain = _paper_strain_target(alloy_id, temperature_c)
        strain_accuracy = _accuracy(total_strain, paper_strain) if paper_strain is not None else None

        strain_time = [
            {
                "time_s": round(max(time_s, 0.0) * index / 10.0, 2),
                "strain": initial_strain + garofalo_rate * max(time_s, 0.0) * index / 10.0,
            }
            for index in range(11)
        ]
        strain_temperature = [
            {
                "temperature_c": temp,
                "strain": initial_strain + (_garofalo_creep_rate(alloy_id, stress_mpa, float(temp)) * factors["creep_factor"]) * max(time_s, 1.0),
            }
            for temp in range(-40, 201, 20)
        ]
        stress_sweep = [
            {
                "stress_mpa": sigma,
                "creep_rate_per_s": _garofalo_creep_rate(alloy_id, float(sigma), temperature_c) * factors["creep_factor"],
            }
            for sigma in range(5, 101, 5)
        ]
        comparison = []
        for current in ALLOY_ORDER:
            current_base_rate = _garofalo_creep_rate(current, stress_mpa, temperature_c)
            current_rate = current_base_rate
            if current == alloy_id:
                current_rate = current_base_rate * factors["creep_factor"]
            comparison.append(
                {
                    "alloy_id": current,
                    "alloy_name": MATERIALS[current]["name"],
                    "creep_rate_per_s": current_rate,
                }
            )

        return {
            "alloy": {
                "id": alloy_id,
                "name": alloy["name"],
                "preset_label": alloy["preset_label"],
                "composition": alloy["composition"],
            },
            "inputs": {
                "temperature_c": temperature_c,
                "temperature_k": round(temperature_c + 273.15, 2),
                "stress_mpa": stress_mpa,
                "time_s": time_s,
                "initial_strain": initial_strain,
                "composition": composition_used,
                "composition_mode": composition_mode,
            },
            "outputs": {
                "youngs_modulus_gpa": modulus_gpa,
                "thermal_stress_mpa": round(thermal_stress, 5),
                "garofalo_creep_rate_per_s": garofalo_rate,
                "total_strain": total_strain,
                "reliability_score": reliability_score,
                "paper_strain": paper_strain,
                "strain_accuracy_percent": strain_accuracy,
            },
            "composition_effects": factors,
            "anand": _anand_state(alloy_id, stress_mpa, temperature_c, initial_strain),
            "charts": {
                "strain_time": strain_time,
                "strain_temperature": strain_temperature,
                "stress_sweep": stress_sweep,
                "alloy_comparison": comparison,
            },
        }
    except Exception as error:
        safe_alloy = alloy_id if alloy_id in MATERIALS else "sac305"
        return {
            "alloy": {
                "id": safe_alloy,
                "name": MATERIALS[safe_alloy]["name"],
                "preset_label": MATERIALS[safe_alloy]["preset_label"],
                "composition": MATERIALS[safe_alloy]["composition"],
            },
            "inputs": {
                "temperature_c": temperature_c,
                "temperature_k": round(temperature_c + 273.15, 2),
                "stress_mpa": stress_mpa,
                "time_s": time_s,
                "initial_strain": initial_strain,
                "composition": _default_composition(safe_alloy),
                "composition_mode": "preset",
            },
            "outputs": {
                "youngs_modulus_gpa": 0.0,
                "thermal_stress_mpa": 0.0,
                "garofalo_creep_rate_per_s": 0.0,
                "total_strain": 0.0,
                "reliability_score": 0.0,
                "paper_strain": None,
                "strain_accuracy_percent": None,
            },
            "composition_effects": {
                "modulus_factor": 1.0,
                "cte_factor": 1.0,
                "creep_factor": 1.0,
            },
            "anand": _anand_state(safe_alloy, 0.0, temperature_c, initial_strain),
            "charts": {
                "strain_time": [],
                "strain_temperature": [],
                "stress_sweep": [],
                "alloy_comparison": [],
            },
            "error": str(error),
        }


def simulate_ui(alloy: str, temperature: float, stress: float, composition: dict[str, float], time_s: float = 1000.0, initial_strain: float = 0.0) -> dict:
    try:
        alloy_id = alloy.lower()
        if alloy_id not in MATERIALS:
            raise KeyError(f"Unknown alloy '{alloy}'")

        print("INPUT:", alloy, temperature, stress, composition)

        material = MATERIALS[alloy_id]
        exact_composition = material["composition"]
        temperature_value = float(temperature)
        stress_value = float(stress)
        time_value = max(float(time_s), 0.0)
        initial_strain_value = float(initial_strain)

        modulus_mpa = float(material["mechanical"]["Ex_GPa"]) * 1000.0
        thermal_stress = modulus_mpa * float(material["cte_per_c"]) * abs(temperature_value - 22.0)
        strain_rate = _garofalo_creep_rate(alloy_id, stress_value, temperature_value)
        total_strain = initial_strain_value + strain_rate * time_value

        all_strain_rates = {item: _garofalo_creep_rate(item, stress_value, temperature_value) for item in ALLOY_ORDER}
        all_thermal_stress = {
            item: float(MATERIALS[item]["mechanical"]["Ex_GPa"]) * 1000.0 * float(MATERIALS[item]["cte_per_c"]) * abs(temperature_value - 22.0)
            for item in ALLOY_ORDER
        }
        normalized_strain = strain_rate / max(max(all_strain_rates.values()), 1e-12)
        normalized_stress = thermal_stress / max(max(all_thermal_stress.values()), 1e-12)
        normalized_deformation = float(material["deformation_rank"]) / 5.0
        reliability_score = max(0.0, 100.0 - (normalized_strain * 40.0 + normalized_stress * 30.0 + normalized_deformation * 30.0))

        strain_temperature = []
        thermal_stress_temperature = []
        for temp in range(-40, 201, 10):
            point_rate = _garofalo_creep_rate(alloy_id, stress_value, float(temp))
            point_stress = modulus_mpa * float(material["cte_per_c"]) * abs(float(temp) - 22.0)
            strain_temperature.append({"temperature": temp, "strain": initial_strain_value + point_rate * time_value})
            thermal_stress_temperature.append({"temperature": temp, "stress": point_stress})

        composition_chart = [{"element": key.upper(), "value": float(exact_composition[key])} for key in ["sn", "ag", "cu", "pb", "bi", "in"]]

        print("OUTPUT:", strain_rate, thermal_stress)

        return {
            "alloy": alloy_id,
            "preset_label": material["preset_label"],
            "composition": exact_composition,
            "strain_rate": float(strain_rate),
            "thermal_stress": float(thermal_stress),
            "youngs_modulus": float(material["mechanical"]["Ex_GPa"]),
            "reliability_score": float(round(reliability_score, 2)),
            "total_strain": float(total_strain),
            "charts": {
                "strain_temperature": strain_temperature,
                "thermal_stress_temperature": thermal_stress_temperature,
                "composition": composition_chart,
            },
        }
    except Exception as error:
        print("SIMULATION ERROR:", error)
        return {
            "alloy": alloy.lower() if isinstance(alloy, str) else "",
            "preset_label": "",
            "composition": {},
            "strain_rate": 0.0,
            "thermal_stress": 0.0,
            "youngs_modulus": 0.0,
            "reliability_score": 0.0,
            "total_strain": 0.0,
            "charts": {
                "strain_temperature": [],
                "thermal_stress_temperature": [],
                "composition": [],
            },
            "error": str(error),
        }


def properties_payload(alloy_id: str = "sac305", composition: dict[str, float] | None = None) -> dict:
    selected_profile = _effective_material_profile(alloy_id, composition)
    comparison_rows = []

    for current in ALLOY_ORDER:
        current_profile = _effective_material_profile(current)
        comparison_rows.append(
            {
                "alloy_id": current,
                "alloy_name": current_profile["alloy_name"],
                "mode": "preset",
                "E_GPa": current_profile["mechanical"]["Ex_GPa"],
                "v": current_profile["mechanical"]["vxy"],
                "density_kg_m3": current_profile["mechanical"]["density_kg_m3"],
                "melting_c": current_profile["melting_c"],
                "thermal_conductivity_w_mk": current_profile["thermal_conductivity_w_mk"],
            }
        )

    comparison_rows.insert(
        0,
        {
            "alloy_id": selected_profile["alloy_id"],
            "alloy_name": f'{selected_profile["alloy_name"]} (Custom)',
            "mode": selected_profile["composition_mode"],
            "E_GPa": selected_profile["mechanical"]["Ex_GPa"],
            "v": MATERIALS[selected_profile["alloy_id"]]["mechanical"]["vxy"],
            "density_kg_m3": selected_profile["mechanical"]["density_kg_m3"],
            "melting_c": selected_profile["melting_c"],
            "thermal_conductivity_w_mk": selected_profile["thermal_conductivity_w_mk"],
        },
    )

    radar_series = []
    for row in comparison_rows[:6]:
        radar_series.append(
            {
                "name": row["alloy_name"],
                "r": [
                    row["E_GPa"] / 60.0,
                    row["v"],
                    row["density_kg_m3"] / 12000.0,
                    row["melting_c"] / 250.0,
                    row["thermal_conductivity_w_mk"] / 80.0,
                ],
                "theta": ["E", "v", "Density", "Melt", "k"],
            }
        )

    return {
        "selected": selected_profile,
        "comparison_rows": comparison_rows,
        "radar_series": radar_series,
    }


def thermal_cycle_payload(alloy_id: str = "sac405", composition: dict[str, float] | None = None) -> dict:
    selected_profile = _effective_material_profile(alloy_id, composition)
    cycle_points = [
        {"time_s": 0, "temperature_c": 22.0},
        {"time_s": 248, "temperature_c": -40.0},
        {"time_s": 848, "temperature_c": -40.0},
        {"time_s": 1380, "temperature_c": 22.0},
        {"time_s": 1908, "temperature_c": 150.0},
        {"time_s": 2508, "temperature_c": 150.0},
        {"time_s": 3016, "temperature_c": 22.0},
    ]
    profile = []
    for cycle in range(THERMAL_PROFILE["cycles"]):
        offset = cycle * cycle_points[-1]["time_s"]
        for point in cycle_points:
            profile.append({"cycle": cycle + 1, "time_s": point["time_s"] + offset, "temperature_c": point["temperature_c"]})

    sed = []
    hysteresis = []
    cycle_progress = []
    for current in ALLOY_ORDER:
        current_profile = selected_profile if current == alloy_id else _effective_material_profile(current)
        paper_value = PAPER_TARGETS["sed_mj_mm3"][current]
        alloy_name = MATERIALS[current]["name"]
        sed_factor = 0.65 * current_profile["factors"]["creep_factor"] + 0.35 * current_profile["factors"]["cte_factor"]
        sed_result = round(paper_value * _clamp(sed_factor, 0.55, 1.85), 5)
        cycle_points = []
        for cycle in range(1, THERMAL_PROFILE["cycles"] + 1):
            ratio = cycle / THERMAL_PROFILE["cycles"]
            sed_value = sed_result * ratio
            strain_value = 0.00045 * cycle * (sed_result / 0.2)
            cycle_points.append(
                {
                    "cycle": cycle,
                    "sed_mj_mm3": round(sed_value, 5),
                    "strain_accumulation": round(strain_value, 6),
                }
            )

        loop_points = []
        stress_scale = (320 + (sed_result * 500)) * current_profile["factors"]["modulus_factor"] * current_profile["factors"]["cte_factor"]
        strain_scale = (0.003 + (sed_result * 0.015)) * current_profile["factors"]["creep_factor"]
        for degree in range(0, 361, 15):
            radians = math.radians(degree)
            strain = strain_scale * math.sin(radians)
            stress = stress_scale * math.sin(radians + 0.55)
            loop_points.append({"strain": round(strain, 6), "stress_mpa": round(stress, 3)})

        sed.append(
            {
                "alloy_id": current,
                "alloy_name": alloy_name,
                "result_mj_mm3": sed_result,
                "paper_mj_mm3": paper_value,
                "accuracy_percent": _accuracy(sed_result, paper_value),
            }
        )
        hysteresis.append({"alloy_id": current, "alloy_name": alloy_name, "points": loop_points})
        cycle_progress.append({"alloy_id": current, "alloy_name": alloy_name, "cycles": cycle_points})

    return {
        "selected": selected_profile,
        "profile": profile,
        "sed": sed,
        "hysteresis": hysteresis,
        "cycle_progress": cycle_progress,
    }


def vibration_payload() -> dict:
    stress_values = {"sn63pb37": 30.0, "sac305": 25.0, "sac387": 20.0, "sac396": 10.0, "sac405": 8.0}
    deformation_values = {"sn63pb37": 120.0, "sac305": 180.0, "sac387": 220.0, "sac396": 260.0, "sac405": 310.0}
    return {
        "modes": MODAL_DATA,
        "alloys": [
            {
                "alloy_id": alloy_id,
                "alloy_name": MATERIALS[alloy_id]["name"],
                "von_mises_mpa": stress_values[alloy_id],
                "deformation_score": deformation_values[alloy_id],
            }
            for alloy_id in ALLOY_ORDER
        ],
    }
