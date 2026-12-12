export function assertNoRouteErrors(outcome) {
  if (outcome.externalBlocked?.length) {
    throw new Error('unexpected external requests were blocked: ' + outcome.externalBlocked.join(', '));
  }
  if (outcome.errors?.length) {
    throw new Error((outcome.id || 'route') + ' recorded browser errors: ' + outcome.errors.join('; '));
  }
}

export function assertGraphLoaded({ id, graphFrameCount, loadedFrameCount }) {
  if (graphFrameCount < 1) throw new Error(id + ' has no visible graph iframe');
  if (loadedFrameCount !== graphFrameCount) {
    throw new Error(id + ' loaded ' + loadedFrameCount + ' of ' + graphFrameCount + ' graph stub frames');
  }
}

export async function captureAndFinalizeOutcome(outcome, capture) {
  try {
    await capture();
  } catch (error) {
    outcome.errors.push('screenshot: ' + error.message);
  }
  try {
    assertNoRouteErrors(outcome);
    outcome.passed = true;
  } catch (error) {
    outcome.errors.push(error.message);
    outcome.passed = false;
  }
  return outcome;
}

export function storybookGateExitCode(report) {
  return report.passed ? 0 : 1;
}
