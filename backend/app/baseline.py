"""Transparent, non-diagnostic individualized baseline calculations."""
from __future__ import annotations
from math import isfinite, sqrt
from statistics import mean, median, stdev


def summarize_baseline(values: list[float]) -> dict:
    clean = [float(v) for v in values if isfinite(float(v))]
    if len(clean) < 3:
        raise ValueError("At least 3 finite historical observations are required to create a prototype baseline.")
    avg = mean(clean)
    sd = stdev(clean) if len(clean) > 1 else 0.0
    return {
        "observation_count": len(clean),
        "mean": round(avg, 6),
        "median": round(median(clean), 6),
        "standard_deviation": round(sd, 6),
        "minimum": round(min(clean), 6),
        "maximum": round(max(clean), 6),
        "range_approx_95_percent": [round(avg - 1.96 * sd, 6), round(avg + 1.96 * sd, 6)],
    }


def evaluate_against_baseline(baseline_values: list[float], current_value: float) -> dict:
    if not isfinite(float(current_value)):
        raise ValueError("Current value must be finite.")
    summary = summarize_baseline(baseline_values)
    sd = summary["standard_deviation"]
    z_score = (float(current_value) - summary["mean"]) / sd if sd > 0 else None
    return {
        "baseline": summary,
        "current_value": round(float(current_value), 6),
        "difference_from_mean": round(float(current_value) - summary["mean"], 6),
        "z_score": round(z_score, 4) if z_score is not None else None,
        "interpretation": "within_observed_variability" if z_score is not None and abs(z_score) < 2 else "outside_approx_2_sd" if z_score is not None else "not_assessable_zero_variability",
        "notice": "Exploratory statistical comparison only. Not a clinical threshold, diagnosis, injury prediction or readiness decision. Review data quality, protocol and context before interpretation.",
    }
