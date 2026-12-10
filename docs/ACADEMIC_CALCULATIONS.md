# Academic calculations

The shared calculation functions operate on course attempts and optional projected courses for HKU BEng(CompSc), 2025–26. The frontend can call the functions without a network service. Rules and evidence come from the [academic source notes](ACADEMIC_SOURCES.md).

| Function | Output |
| --- | --- |
| `calculateHkuGpa(attempts, plan?)` | Recorded and optional projected semester and cumulative GPA, eligible and missing-grade credits, and the inclusion reason for every attempt. |
| `evaluateHkuDegree(attempts, { plan?, confirmations? })` | Credit and requirement allocations, unallocated courses, reasons and evidence for the recorded and optionally projected views. |
| `checkHkuPlannedCourses(attempts, plan, { completeHistory? })` | Individual prerequisite, corequisite, mutual-exclusion and repeat checks. Missing history or a tentative prerequisite can require confirmation. A missing rule means coverage is unavailable. |

Inputs use term IDs such as `2025-26-s1`, `2025-26-s2` and `2025-26-summer`. All attempts need stable unique IDs. Credits support up to three decimal places. A planned course can supply credits explicitly or inherit them from an in-progress record or the starter catalogue. Providing a grade for an in-progress course of the same code and term changes the projection only. GPA results are unrounded and use `null` when no credits are eligible.

HKU's credit-weighted GPA includes failed letter grades and later attempts individually. Pass/fail and transfer credits carry no grade points, and advanced standing needs explicit Board-approved grade treatment. Unentered grades are surfaced as missing credits. See the [University Assessment Policy, sections 7–8](https://handbook.hku.hk/ug/files/pdf/2025-26/University%20Assessment%20Policy.pdf#page=6) and [AASO guidance on retakes and prerequisites](https://aas.hku.hk/3minterm101/fulltext.html).

Degree progress applies a passed course only once across requirement groups. Recorded successes are preferred over projected alternatives when the same amount of credit is covered. Common Core uses the recorded area and microcredential classification. Elective allocations depend on the verified list or a separately reviewed classification. Completion, exemption and substitution records should be supplied only when confirmed. The projected degree view assumes a pass for a planned course with no expected grade. Prerequisite warnings and offerings still need to be checked separately from that credit scenario.

This evaluator reports modelled requirements rather than official graduation clearance. It uses selected course rules and elective entries. Graduation GPA, honours, offering availability, and unresolved individual or faculty exceptions remain separate from this calculation.
