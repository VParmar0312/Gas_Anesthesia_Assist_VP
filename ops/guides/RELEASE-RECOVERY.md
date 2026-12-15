# Gas 2.0 release and recovery plan

L-16 · 12 December 2026 · Owner controls deployment, uploads, distribution and release. This plan authorizes none of them. The [TestFlight sequence](../design/RELEASE-2.md) covers evaluation. This guide covers the decision to proceed and what to do if the candidate fails.

## Pair each candidate with a known recovery point

Record both columns privately before distribution. Use counts and synthetic fixture IDs only. Never put case text, credentials, real screenshots or raw storage in the repository.

| Record | Candidate | Last working version |
|---|---|---|
| Source SHA, build number, app version and EAS build ID | pending | pending |
| Channel, effective bundle ID, build profile, backend target checked on device | pending | pending |
| Function source SHA, deployed version, prompt version, applied migration IDs | pending | pending |
| Local format versions read and written, backup rehearsal and test device OS | pending | pending |
| Upgrade and cold-start results, owner decision and UTC time | pending | pending |

A branch name is insufficient. Compare About this build with the source SHA and signed build. Use the existing store record 6759681611 and bundle ID `app.rork.anesthassist-medical-suite`. The separate .dev variant cannot prove upgrade compatibility.

**Current stop for public release.** Since D-68 (15 Dec 2026) the EAS production profile points at gas-prod, but gas-prod has none of Gas's migrations, functions or Anthropic key yet (GAS2-PROD-2, L-27). Tester builds use the `testflight` profile on gas-dev and are never submitted for App Store review (D-80); their build line says gas-dev. A production build waits until gas-prod is set up and checked. Keep developer traffic separate. No backend change is needed for the local checks here.

## Before the decision

1. Recheck the exact candidate with [HANDOFF §3](../HANDOFF.md), including the mock filing tests and offline shift replay. Verify the installed build against the table. Repeat the synthetic week after upgrading in place from the previous signed version. Run separately on a clean installation. Never uninstall the only copy of a log.
2. Include an interrupted local save, stale edit, offline launch, unlock, denied permission, midnight boundary and incomplete filing. Check checklist identity, date, log count, pending confirmations, private notes and the filing link per label. Exercise data recovery only on disposable fixtures. Automated tests never contact the live ACGME site.
3. Confirm the applicable TestFlight rows on device, clinical and faculty evidence for public launch, privacy answers, support link, release model evaluation, data retention, app identity and backend isolation. Review new guideline requirements at submission. Open issues belong in the ledger. Keep all reference content available in the review build.
4. The owner records a go or hold decision and the approved scope. If a candidate changes, repeat affected checks on the new artifact. Never infer permission to upload, release, deploy or change distribution from a passing test.

## Respond to a failure

Stop advancing the affected candidate for any privacy exposure, missing or duplicated case, wrong-case edit, uncertain submission, unreliable clinical display or calculation, unavailable crisis path, startup crash or unavailable local recovery. Record the first bad build, last working build, affected path, device state and shortest synthetic reproduction. Escalate to the owner. Document scope without copying sensitive material.

| Failure | Immediate containment | Evidence required before resuming |
|---|---|---|
| Local store or migration | Preserve the affected installation. Stop writes. Keep any necessary recovery copies on the authorized device. Never reset as a first step. | A synthetic reproduction, compatible reader and matched per-case comparison across all related stores after relaunch. |
| ACGME uncertainty | Stop submission attempts. The resident checks the existing case list first. A timeout does not prove failure. | Exactly one matching row for the submitted label and date. Resolve ambiguities through reconciliation. Retry local status persistence separately. |
| Clinical discrepancy | Identify affected screens and version. Send the source conflict to the established D-52 and faculty process. | Cited correction record if changed, calculation and display regressions, applicable reviewer evidence. |
| Server incident | Keep offline paths usable. Identify exact function and schema pair. Owner decides any service action. | Verify the compatible function against both client versions and current schema in an isolated environment. Preserve append-only migrations. Never roll back user data to roll back code. |
| App regression | Keep the last working test build available where possible. Prepare a focused fix on a branch from the verified source. | Repeat upgrade and affected flows. Confirm the corrected signed binary and target before any owner-authorized distribution. |

## Recover forward

A source revert does not remove installed binaries. For TestFlight, only use an older available build on disposable data after proving it can read the new format. For the public app the owner can evaluate pausing a phased rollout where available. Plan for a corrective build with an incremented build number and appropriate version on the same record. Do not assume an over-the-air channel can repair a native or storage change. Never rewrite main or reuse a build identifier.

Store.updateAfter writes a previous value per key. The board, preparation, log and filing status do not share one atomic backup. Restoring a single key can revive a duplicate or erase the only evidence of an earlier submission. Compare current and previous versions against a matched synthetic snapshot and reconcile before considering any owner-approved recovery. The test in expo/tests/shift-recovery.test.ts covers interrupted writes, not a signed downgrade.

Close the incident only after the owner records the replacement versions, independent verification, unresolved limitations and date. Add the reproduction to regression coverage and update the handoff and TestFlight list.
