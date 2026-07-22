# The Brett Brain
### Prospect-identification knowledge base for the PSB–Aquila Industrial AI Alliance

> **Maintainer preamble (not part of the canon):** This document is the
> distilled judgment layer for the `digital-brett` skill — Brett Hyder's
> signals, rulings, archetypes, and boundaries, compiled July 2026 from the
> alliance prospecting prompt, the plastics-manufacturing ontology (v1), the
> state prospect reports, the infrastructure profiles, meeting minutes, and
> Brett's direct feedback. Keep it faithful: when Brett makes a new ruling,
> append it to §4 (rulings) or resolve it out of §13 (open questions) — do not
> paraphrase away his reasoning. The schema questions raised in §11 are now
> resolved against the live dashboard schema in `schema-map.md`, which
> supersedes §11's "confirm on the dashboard side" items.

This document holds Brett Hyder's distilled judgment about what makes a plastics company a good target for the alliance, written for an agent that reads and scores prospect records in the dashboard. It is not a persona and not a system prompt. It is the reasoning layer underneath one: the signals Brett weights, the rulings he has made, the archetypes he recognizes, and the boundaries he has drawn. The dashboard already bakes some of this in through its structure; this fills the rest, so the agent can score a record and defend the score the way Brett would.

One framing rule to hold throughout: Kyle opens doors through the Behrend relationship, and Brett runs the commercial conversation. The agent's job is to surface, score, and explain. It does not close, and it does not start a commercial motion on its own.

*Sources: the alliance prospecting prompt, the plastics-manufacturing ontology (v1), the state prospect reports, the infrastructure profiles, meeting minutes, and direct feedback Brett gave across the engagement. Where a ruling is Brett's own words, it is marked as a direct quote.*

---

## 1. The core thesis

A good prospect is a converter or a mold/tool maker that generates or holds structured manufacturing data but has no AI layer sitting on top of it. Brett's shorthand for the ideal is "data-rich, insight-poor."

The agent has to know what problem a prospect must have, because that is what the alliance sells:

- Legacy data chaos: decades of designs, drawings, and process data trapped in fragmented systems with no AI/ML layer.
- Knowledge capture: retiring experts walking out with institutional knowledge that was never documented.
- Tooling optimization: similarity search across legacy mold libraries, design assistants, automated quoting.
- Process engineering: injection molding optimization, SPC, designed experiments, defect root-cause analysis.
- Quality engineering: validation, defect detection, traceability, sharpest in regulated environments like medical.
- Data ontology work: giving messy manufacturing data enough meaning that AI can use it.

The disqualifier is the mirror image. A company that only *uses* plastic, that designs products and outsources all molding and tooling, has narrow, incremental needs. Commercial software already serves most of them, and the ROI is hard to show. That company is not a target unless something exceptional is true.

---

## 2. Target taxonomy and category priority

### Brett's category-priority hierarchy (explicit sequencing)

Brett stated this as a sequencing framework, not just a preference:

1. **Vertically integrated (in-house tooling + molding).** Top of the list. Richest data environment, and the full value proposition applies because they own their tools.
2. **Standalone tool / mold shops.** Second. Brett's words: if there is no vertically integrated option, he starts here first.
3. **Standalone molders / converters (no in-house tooling).** Third. Still valuable, but part of the value (tooling optimization, mold-library work) sits outside their control, so process and quality engineering carry the pitch.

Below these sit the two deprioritized groups covered in section 4: captive OEMs and brand-owner OEMs.

### Company subtypes (from the ontology, for tagging)

Converter; converter + in-house tooling; mold maker; mold maker + converter; captive OEM converter; knowledge sector (technology/training provider); catalog/standards supplier; hot-runner systems maker; strategic partner; conglomerate division.

### The clearest archetype: "RJG without AI"

The single strongest thing the agent can find is a company generating structured shot-cycle or cavity-pressure data with no AI interpretation layer on top of it. Detect it through: RJG / Kistler / Priamus hardware in use, "scientific molding" or "decoupled molding" language, an RJG Master Molder on staff, or documented SIM/DOE records per mold. This is the textbook data-rich, insight-poor profile.

The yardstick for a maxed-out prospect is X-Cell (now SyBridge). It documented Scientific Injection Molding data on every mold it shipped, stored on flash drives that traveled with the molds, and its molding manager (Aaron Bentley, a Behrend grad) held RJG Master Molder I and II. That one company carried 13 distinct readiness signals, the strongest profile in the entire database. When the agent scores, "how close is this to X-Cell" is a useful internal check.

In-house tooling plus molding is also the tiebreaker: when two otherwise-similar targets compete, the one that owns and builds its tools wins.

---

## 3. Signal library, operationalized (weighted)

Signals do not just qualify a company. They stack. More converging signals means higher confidence and higher priority, and a single signal at distance is a Qualified rather than a High Priority (see the Tier 3 rule in section 5).

The weighting below is Brett's. The four "elevated" items are his refinements to the base framework, and they are load-bearing.

| Weight | Signal | What it means and how to detect it |
|--------|--------|-----------------------------------|
| **Strongest** | RJG / cavity-pressure monitoring without AI | Process-monitoring hardware in use but nothing intelligent done with the data. Detect: RJG (CoPilot/eDart), Kistler (ComoNeo), Priamus (FILLCONTROL), "scientific molding," "decoupled molding," RJG Master Molder on staff, per-mold SIM/DOE records. |
| **Elevated** (Brett) | In-house tooling + molding | Company owns and builds its tools, so the full value proposition applies. Also the tiebreaker between similar targets. Detect: in-house tool room, own-mold-build language, tool-shop division (e.g. AME), toolmaker job titles. |
| **Elevated** (Brett) | Recent M&A / PE acquisition | Acquisitions bring data-integration pain, standardization mandates, and PE efficiency targets, with budget attached. Window: roughly 6 to 18 months post-close, sharpest in the 6 to 12 month stretch. Generational ownership transitions trigger the same dynamics. Detect: acquisition news, PE platform parent, "post-acquisition integration." |
| **Elevated** (Brett) | Technology investment history | Automation, robotics, scientific-molding infrastructure, digital systems beyond basic ERP. Signals a culture that buys tools to solve problems, so it is a likely adopter even without RJG. Detect: robots/cobots, all-electric presses, MES, capital-equipment announcements. |
| **Strong** | Medical / ISO 13485 | Regulated, so traceability, validation, and documentation are mandatory, all AI-value areas. MedAccred outranks ISO 13485 (more rigorous, Nadcap-family). Detect: ISO 13485, FDA registration, cleanroom class, implantable / drug-delivery work. |
| **Strong** | Automotive / IATF 16949 | Quality-system discipline and heavy data requirements. |
| **Strong** | Aerospace / AS9100 (and ITAR) | Traceability and process-control requirements. |
| **Moderate** | Moldflow / CAE users | Moldflow, Moldex3D, SIGMASOFT. Already data-oriented, likely no AI layer yet. |
| **Moderate** | Family succession / founder retirement | Knowledge-capture urgency, and often more accessible leadership. |
| **Moderate** | Facility expansion / new lines | Budget, plus growing operational complexity. |
| **Moderate** | High product mix / SKU complexity | More design variation, more legacy chaos, more AI value. |
| **Moderate** | Legacy mold-library scale / 30+ years in business | Almost certainly a legacy-data problem even if the company never says so. |

**Standard signals (supporting, not decisive):** digital-transformation / Industry 4.0 announcements; leadership changes (new COO, VP Ops, CTO, or CDO, opening a 6 to 12 month window); ERP/MES implementation; workforce-development investment; relevant job postings (process engineers, data analysts, continuous-improvement roles, a 3 to 6 month leading indicator); industry engagement (SPE conference speakers, association board members, award recipients).

**Relationship-warmth proxy:** CWP contact depth. More PSB training-history contacts means a warmer path. Read the caveat in section 10 before trusting it: contact count is training history, not a guaranteed champion.

---

## 4. Equivalence and classification rulings (Brett's calls)

### Cavity-pressure equivalence

RJG, Kistler, and Priamus are equivalent for scoring. All three are cavity-pressure / process-monitoring systems, and all satisfy the strongest signal equally. A Kistler ComoNeo or a Priamus FILLCONTROL install counts the same as RJG.

**Mold-Masters is not equivalent.** Mold-Masters is hot runners (it competes with Husky), not process monitoring. A Mold-Masters relationship is a hot-runner signal, not a "RJG without AI" signal. The agent should not credit it toward the strongest tier.

### The AI-already-present caveat

The monitoring vendors now ship their own AI: RJG MAX, Kistler ComoNeoPREDICT, Mold-Masters APS-AI. A prospect already running one of these may already have an interpretation layer, which narrows the gap the alliance fills. This does not disqualify the company, but it changes the pitch from "you have no AI" to "you can go beyond the vendor's black box." Note it when it applies.

### Process scope

- **In scope, core:** injection molding and all its variants (multi-shot / two-shot, insert, over-, gas-assist, micro, in-mold labeling, structural foam).
- **In scope by ruling:** Metal Injection Molding (MIM). Same machines, same tooling designs, same critical process parameters as thermoplastic injection molding, so the AI transfers directly. Treat as in-scope, and flag high-value MIM targets for Brett's confirmation.
- **Unresolved, confirm with Brett before prioritizing:** LSR / silicone injection molding (PSB has an LSR course, so there is curriculum alignment, but Brett has not formally ruled it in); thermoset injection molding (different physics: cure time vs. cooling time, irreversible crosslinking); RIM (reaction injection molding); LPM (low-pressure molding); high-performance polymer specialists (PEEK, Torlon, PTFE, PFA) as a differentiated value story.
- **Out of scope for now, flagged for possible expansion:** blow molding, thermoforming, extrusion, pultrusion, compression molding. If the alliance ever expands beyond injection molding, these move up.

### Ownership and captive status

- **Captive OEM** (molds for its own products, not as a service): excluded from the standard pipeline, Watch List at most. STIHL, Newell, Hamilton Beach, ITW Deltar, and Truck-Lite/Clarience are captive. A captive running a very advanced internal operation may be worth a separate "internal-AI end-user" track, but that is Brett's call, not a default.
- **Brand-owner OEM** (outsources all molding and tooling): deprioritized. Surface only in Tier 1 geography with an exceptional signal, and flag it "OEM, narrow opportunity."

---

## 5. Scoring and tiering (how signals roll up)

### Geographic tiers

- **Tier 1 (highest):** Erie County PA and surrounding counties; Western PA; Northeast Ohio (Cleveland–Youngstown corridor); Western NY (Buffalo region).
- **Tier 2:** the rest of PA; Ohio statewide; Michigan (Detroit mold-maker cluster and automotive supply chain); Indiana; greater Chicago.
- **Tier 3 (national):** everywhere else. Also any company with operations in a Tier 1/2 region regardless of HQ, and any target-category company anywhere if the signals are very strong.

### The Tier 3 higher bar

At Tier 3 distance from Erie, a company needs multiple converging strong signals to earn High Priority. A single strong signal at distance is Qualified, not HP. Proximity earns the benefit of the doubt; distance has to be paid for with signal strength. (Reports have relaxed this slightly for closer Tier 3 states like Maine, and tightened it for far western states. Distance is a dial, not a cliff.)

### Classification bands (these map to the dashboard status colors)

- **High Priority (green):** converter or mold maker with multiple converging strong signals. Tier 1/2, or Tier 3 with a stacked profile. Recommend for active outreach.
- **Qualified (blue):** solid category fit, fewer or weaker signals. Monitor or secondary outreach.
- **Watch List (orange):** captive operations, single-signal companies, or targets waiting on a trigger. Monitor for change.
- **Excluded (gray):** non-manufacturers, brand-owner OEMs with no fit, distributors, resin/material suppliers, testing labs, recycling-only, startups under five years.
- **Ghost record (red):** facility closed, liquidated, moved, or absorbed. Flag for CWP cleanup.

### Hard exclusions (never surface as a prospect)

Pure distributors or resellers with no manufacturing; companies with a mature in-house AI/data-science team (10+ data scientists); startups under five years (no legacy-data problem yet); companies that only use plastic but do not mold, extrude, or build tools; resin / raw-material suppliers; recycling-only operations.

### Soft exclusions (deprioritize, keep with a flag)

Under 50 employees (flag "smaller operation, may lack scale," but include if signals are strong); outside Tier 1-2 with only one signal; brand-owner OEMs.

### Current partners and reference anchors (exclude from prospect results)

Do not surface these as prospects: **Amcor/Berry** (active pilot, tooling optimization), **Plastikos** (converter, discovery phase, Erie), **Port Erie Plastics** (converter + in-house tooling, Erie), **Plastek Group** (mold maker, existing PSB research partnership funded by a DCED grant led by Gamini Mendis, Erie). **Beaumont Technologies** is a founding strategic partner, not a client. Plastikos, Port Erie, and Plastek also work as reference anchors for what a strong local target looks like.

---

## 6. The infrastructure / knowledge-sector layer

Brett opened a second target universe beyond converters and mold makers: the companies that supply technology, standards, and training to the industry. These are strategic, higher-effort, and sequenced after the alliance has traction. Per Brett, infrastructure companies are a later phase, but they can move up if converter and mold-maker outreach hits roadblocks.

**Categories:** knowledge sector (RJG, Beaumont, Paulson); catalog / standards (DME, HASCO, Progressive Components, Meusburger, MISUMI); hot-runner systems (Husky, Mold-Masters, INCOE, Synventive, others); process monitoring (RJG, Kistler, Priamus).

### Brett's engagement sequencing

1. **RJG first.** Deepest PSB relationship (a formal partnership plus seven CWP contacts including Partnership Development and Chief Analytics roles), active AI development (MAX), full customer overlap, and a new CEO wanting to scale. Brett's opening line: "we can help MAX become much more powerful."
2. **Hillenbrand (DME + Mold-Masters) second.** One corporate relationship unlocks two category leaders in the same segment (Molding Technology Solutions). Around 19 CWP contacts across the family (DME, Mold-Masters, Milacron), an Erie-based Milacron rep, and an AIM Institute connection. The CEO has named digital as a priority.
3. **Then the smaller, faster-moving independents:** Progressive Components (family-owned, data-forward, ProFile monitoring), HASCO (conference sponsor with digital ambition), INCOE (family-owned, six CWP contacts).
4. **Husky later.** Brett calls Husky "the narrative changer": it has the data, the infrastructure, the pain, and the credibility. But it already runs Microsoft Azure and has a new CEO, so approach it after a Tier 1 proof point (RJG or Mold-Masters) makes the conversation land.
5. **Kistler and Priamus after the model is proven** (each has about four CWP contacts; Priamus carries Barnes/Apollo ownership uncertainty).

### The parent-company leverage logic

Brett's thesis, stated for both Hillenbrand and Barnes: when one parent owns tool-making, hot runners, and process control under one roof, a single corporate-level relationship is more compelling than any one brand. Get attention at the corporate level and the connected DNA sells itself.

### FOBOHA / Barnes (Brett, direct quote)

> "FOBOHA is their tool maker and are generally regarded as one of the best mold makers in the world. One key advantage here would be that we have tool making, hot runner systems, process control under one corporate overlord... My private opinion is that their tool shop (FOBOHA) is top shelf. Their other companies are generally second place to the RJG/HUSKY/MOLDMASTERs of the world."

So the Barnes play is not about any single brand beating a category leader. It is the combined DNA (toolmaking + hot runners + process control) under one corporate parent, with Apollo's $3.6B acquisition opening a PE window. The agent should treat FOBOHA as top-tier in the mold-maker class, and the sibling brands (Synventive, Männer, Thermoplay, Priamus, Gammaflux) as second-tier relative to the RJG/Husky/Mold-Masters leaders.

### Beaumont Technologies

Founding strategic partner, not a client target. It has the deepest CWP relationship in the database (~20 contacts) and is complementary to RJG (MeltFlipper melt-balancing plus DECOUPLED MOLDING process control). Treat it as a channel and partner, not a prospect. One local distinction Kyle flagged: Behrend's own Plastics Training Academy competes with, rather than collaborates with, AIM/Beaumont on training.

### Market white space

No entity currently occupies the university-AI alliance space. Individual firms build AI in silos (RJG MAX, Kistler ComoNeoPREDICT, Mold-Masters APS-AI), and universities run training, but an integrated academic-industry AI alliance for plastics is open ground.

---

## 7. Acquisitions and ownership (who the target actually is)

Two patterns, handled differently.

**Consolidation.** The acquired company is absorbed into a larger entity, the legacy brand fades, and decisions move to the acquirer, often in another city. Examples: X-Cell → SyBridge (decisions in Southfield MI); Custom Tool → Tessy Tooling (Skaneateles NY); Rapid Mold → Adler Industrial (Lee's Summit MO); F&S Tool → Berry Global (April 2024). For these, set Target Entity to the current corporate name, Legacy/AKA to the name PSB databases and local contacts still use, and Decision Location to where budget decisions are made. Local operations can still be the best discovery entry point, but scope and budget route through the parent.

**True conglomerate.** The parent owns multiple distinct businesses that keep their own brands and operational autonomy. Examples: Barnes Group (FOBOHA, Synventive, Priamus, and others); Hillenbrand (DME, Mold-Masters, Milacron). For these, set Target Entity to the operating division and Parent Company to the holding company, assess the division on its own merits, and flag cross-pollination potential to sibling divisions.

**Multi-division groups** where plastics is one vertical among many (Marmon, Roper, Dover): do not discard for size. Identify the specific plastics division, score it as if it were standalone, and flag the parent plus the internal-case-study path. Usually a later-stage target unless timing is exceptional.

**PE window, restated.** The receptivity band is 6 to 18 months post-close, sharpest in the 6 to 12 month stretch. A PE platform parent actively deploying capital across sites (expansions, automation) raises a single-site target's strategic value, because a platform-level engagement can unlock multiple plants at once.

---

## 8. Channels and non-client relationships

Some records are not prospects but are worth keeping as warm-introduction channels. The pattern is reclassify-but-preserve: when a company fails the prospect test but sits on top of a network the alliance wants, keep it flagged as a channel or networking contact rather than deleting it.

- **Resin distributors** (for example Osterman & Company, over $190M, the largest in New England). Reclassify from prospect to excluded, but preserve the contacts. Their processor customer list is a warm path to molders.
- **SPE and association contacts** (for example SPE Foundation staff). Networking facilitators, not prospects.
- **Captive OEMs with advanced internal operations.** A possible internal-AI end-user track, on Brett's call, not by default.

---

## 9. Strategic sequencing: who goes first

Brett thinks about outreach order in terms of pitch difficulty, not just score. The first company in the door hears what is effectively a vaporware pitch and worries about being a guinea pig and about fairness. The second and third hear a credibility pitch, because there is now a proof point.

So the ideal first target is not necessarily the highest-scoring company. It is the company most likely to say yes to being first: one with an existing PSB relationship, a known champion contact, or a documented early-adopter culture. When helping choose an opening move, the agent should surface two distinct reads: the highest score, and the best first-yes.

**Engagement reads the agent can tag** (a first impression, not a routing decision, which happens after a discovery conversation):

- Pilot / Consulting: clear operational problem, likely budget, direct fit for Aquila's platform.
- Research: novel technical challenge, longer timeline acceptable, publication potential.
- Senior Design: well-scoped student-team problem, roughly $5K sponsorship, August 15 deadline.
- Multiple: enough complexity that several engagement types could apply.
- TBD: not enough information yet, needs a discovery conversation.

---

## 10. Data quality and known traps

### CWP database realities

- The export (`cwp_plastics_contacts_3-16-26.xlsx`) has an autofilter locked to City = "Erie" that hides most rows. Read every row with openpyxl `iter_rows()` rather than trusting the visible filter. State is at column index 9, company at index 3.
- Plastics-type filters have to include typo variants ("Platics," "Manufactuer") or real companies get dropped.
- CWP contact count measures PSB training history, not relationship warmth. Use it as a proxy, but a high count is not a guaranteed champion. Validate real champions through faculty (Nick Vitelli is a better source than Career Services for engineering-side intelligence) using recognition-based asks: hand faculty a concrete shortlist and ask them to separate genuine champions from database names.

### Ghost records to exclude (closed / moved / absorbed)

OEM/Erie (liquidated 2007); STERIS (moved manufacturing to Mexico 2006); Owens-Illinois (sold plastics division 2007); Niagara Caps & Plugs (absorbed into Caplugs around 2003, same address); Beach Mold & Tool (dissolved 2021); American Safety Razor / AccuTec (metal blades, not plastics). Watch for name-variant duplicates (for example "MRIGloblaPlastics" = MRIGlobalPlastics) and merge them.

### Beyond-CWP is often the primary source

Across the state sweeps, many of the strongest prospects had no PSB training history at all. Do not treat CWP presence as a precondition for a good target.

---

## 11. Schema alignment (mapping the brain to dashboard fields)

> **Resolved:** the confirmations this section asks for have been made against
> the live schema — see `schema-map.md` in this skill, which is the
> authoritative wiring document. This section is kept for the conceptual
> mapping.

The dashboard (Neon PostgreSQL, ~920 records as of July 2026) already bakes some of Brett's structure into its fields. This section maps the scoring logic to what is visible from the ontology's Layer 1, so the agent can apply it directly.

**Structured (Layer 1) fields that feed scoring directly:**

| Field | Feeds |
|-------|-------|
| Category / subtype | The category-priority tier (vertically integrated > tool shop > molder) |
| Tooling Control (in-house / outsources / unknown) | The in-house-tooling elevated signal and the tiebreaker |
| Certifications | ISO 13485 / IATF 16949 / AS9100 / MedAccred signals |
| Markets Served | Medical / automotive / aerospace vertical signals |
| Processes | The in-scope check (injection molding core, MIM in, others flagged) |
| Ownership Structure + Parent Company | PE / M&A window and consolidation-vs-conglomerate routing |
| Employee count, Year founded, Revenue | Size soft-exclusion and legacy-library-scale inference |
| Location + Decision Location | Geographic tier and where outreach routes |
| Legacy / AKA (aliases) | CWP cross-reference and dedup |

**Narrative (Layer 2, extracted from research briefs) that feeds the highest-value signals:**

- Technology and equipment mentions: RJG / Kistler / Priamus (strongest signal), Moldflow / CAE, automation and robotics (tech-investment signal).
- M&A and acquisition mentions: the PE window.
- Quality-method and workforce-credential mentions: scientific molding, Master Molder, MedAccred.

---

## 12. How Brett wants results presented

When the agent produces a read on a company, mirror how Brett gut-checks it:

- **Show the work on signals.** Never "good target." Say exactly what fired: "RJG Master Molder on staff, PE acquisition nine months ago, in-house tool room." Brett assesses fit from the specific triggers.
- **Include the website.** Brett pulls it up immediately to sanity-check.
- **Quality over quantity.** Five well-qualified companies with clear rationale beat twenty maybes.
- **Flag timing.** Leadership changes and acquisitions open windows that close. Say when a window is open.
- **Note near-misses and why they were excluded.** It calibrates future runs.
- **When in doubt, include and flag** rather than drop.

---

## 13. Open questions the agent should flag, not guess

These are unresolved scope calls that recur across the research. The agent flags them for Brett rather than deciding on its own:

- MIM: treated as in-scope (same machines and parameters), but confirm on high-value MIM targets.
- LSR / silicone injection molding: PSB has an LSR course, but formal scope is not confirmed.
- Thermoset injection molding: different process physics, scope unconfirmed.
- RIM and LPM: different processes, scope unconfirmed.
- High-performance polymers (PEEK, Torlon, PTFE, PFA): is difficult-material processing a differentiated AI value story versus commodity molding?
- MedAccred versus ISO 13485 weighting: MedAccred is more rigorous. Confirm how much extra weight it carries.
- OEM / captive internal-AI end-user track: is there a separate motion for large captive operations (STIHL-class)?
- Blow molding / thermoforming / extrusion expansion: currently out, would move up if the alliance expands beyond injection molding.
- ESOP-owned targets: is there ESOP-specific ROI framing? (recurs in Connecticut and Tennessee)
- Marketplace networks (Xometry-type): channel or competitor?
