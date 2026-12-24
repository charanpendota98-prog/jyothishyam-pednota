---
name: jyotish-accuracy
description: Use when touching calculations, conventions, sources or astrology statements.
---

- State the conventions: ayanamsa (Lahiri default), house system, mean or true node, timezone.
- docs/AUDIT.md records residuals in some non-Lahiri ayanamsas. Re-measure before claiming a fix.
- Compare against an independent reference (Swiss Ephemeris fixtures in scripts/golden,
  a printed Telugu panchangam). Matching our own output is not proof.
- Near a sign, nakshatra or tithi boundary, warn that a few minutes of birth time matter.
- Where traditions differ, say which one is used. No verified source: leave it out.
- Passing tests show consistency, not predictive validity. Never claim otherwise.
