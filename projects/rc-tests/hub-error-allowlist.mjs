export function getHubErrorAllowlist(intendedDiffs, baselineVersion) {
    const configuredEntries = intendedDiffs.hubErrorSignaturesByBaseline?.[baselineVersion]
        ?? (intendedDiffs.baseline === baselineVersion ? intendedDiffs.hubErrorSignatures || [] : []);
    const signatures = configuredEntries.map((entry) => typeof entry === 'string' ? entry : entry.signature);
    return {
        signatures: new Set(signatures),
        expectedSelectionGateSignature: signatures.find((signature) => signature.includes("path: '.selection.labels'") && signature.includes('graphistry-subscribe')),
    };
}
