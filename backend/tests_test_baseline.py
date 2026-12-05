from app.baseline import evaluate_against_baseline, summarize_baseline


def test_baseline_summary_is_individual_and_transparent():
    result = summarize_baseline([50, 51, 49, 50, 52])
    assert result["observation_count"] == 5
    assert result["mean"] == 50.4
    assert result["minimum"] == 49.0


def test_current_value_is_compared_to_own_history():
    result = evaluate_against_baseline([50, 51, 49, 50, 52], 51)
    assert result["current_value"] == 51.0
    assert result["z_score"] is not None
    assert "Not a clinical" in result["notice"]
