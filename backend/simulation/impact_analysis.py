"""Infrastructure impact summary module (Phase 5/6 expansion)."""
from typing import Dict, List


def summarize_impact(risk_scores: List[float]) -> Dict[str, int]:
    return {
        "critical": sum(1 for s in risk_scores if s >= 80),
        "high": sum(1 for s in risk_scores if 60 <= s < 80),
        "moderate": sum(1 for s in risk_scores if 35 <= s < 60),
        "low": sum(1 for s in risk_scores if s < 35),
    }
