import { overallFromCriteria, roundToHalf } from "../scoring";
import type { CriteriaScore, InlineCorrection } from "../types";
import { canonicalCriterionKey } from "./schemas";
import { groundCorrections } from "./text-analysis";

interface GradedResult {
  overallBand: number;
  criteria: CriteriaScore[];
  inlineCorrections: InlineCorrection[];
}

/**
 * Makes AI output consistent: exactly one entry per criterion in the given order (matched through
 * aliases such as Task 1 "TA" → "TR") with canonical names, bands on the 0.5 grid, the overall band
 * recomputed with official IELTS rounding, and only corrections that quote the student's text.
 *
 * @param criteria ordered [key, display name] pairs
 */
export function normaliseGradedResult<T extends GradedResult>(
  result: T,
  criteria: readonly (readonly [key: string, name: string])[],
  studentText: string,
): T {
  const normalised = criteria.map(([key, name]) => {
    // The response schema rejects results missing a criterion, so `found` is always set here.
    const found = result.criteria.find((c) => canonicalCriterionKey(c) === key);
    return {
      key,
      name,
      band: roundToHalf(found?.band ?? result.overallBand),
      feedbackEn: found?.feedbackEn ?? "",
      feedbackVi: found?.feedbackVi ?? "",
    };
  });
  return {
    ...result,
    criteria: normalised,
    overallBand: overallFromCriteria(normalised.map((c) => c.band)),
    inlineCorrections: groundCorrections(studentText, result.inlineCorrections),
  };
}
