/** First contact of Ancalagon with the intact, rendered summit. */
export const WRATH_IMPACT_PHASE = 0.38;
/** Sample just after contact so both the dragon and onset of failure paint. */
export const WRATH_IMPACT_CHECKPOINT = 0.382;

/** The authored nose reaches the intact central summit at scene phase .380
 * in both detail budgets. Keep the earlier fall visible with all three peaks
 * standing, then let the rock, fortress and dust share one destruction clock.
 * Catch up to the original settled aftermath, with unit slope at .59. */
export function wrathCollapseScenePhase(phase: number): number {
  const oldOnset = 0.31;
  const contact = WRATH_IMPACT_PHASE;
  const aftermath = 0.59;
  if (phase <= oldOnset || phase >= aftermath) return phase;
  if (phase <= contact) return oldOnset;
  const u = (phase - contact) / (aftermath - contact);
  // Monotone Hermite: accelerate immediately after contact, then return to
  // normal pace at the settled aftermath. The morph itself eases from zero.
  const t = u + 0.5 * u * (1 - u) ** 2 + 0.25 * u * u * (1 - u);
  return oldOnset + (aftermath - oldOnset) * t;
}
