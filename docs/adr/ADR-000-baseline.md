# ADR-000: Baseline commitments — Accepted

*Amended 2026-12-23 by [ADR-004](ADR-004-connector.md): "no platform write actions, ever" no longer holds. `index.html` still sends nothing; a separate window can apply your changes.*

The project is fully client-side with zero non-user-initiated egress, MIT-licensed and public, and export-reading only (no platform write actions, ever). Consequences: no server costs or accounts possible; cross-device sync permanently out of scope; the privacy claim is mechanically verifiable forever. Supersedable only by a successor project.
