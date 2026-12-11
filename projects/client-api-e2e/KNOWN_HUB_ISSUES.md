# Known Hub viz issues

These classes are scoped to the viz frame. Unknown signatures remain failures.

| Signature matched | Status | Review by | Reason |
| --- | --- | --- | --- |
| Undefined `length` TypeError with `reverseIndexIncomingEdges` as the first stack frame | Known | 2027-03-01 | Some Hub viz builds access an undefined reverse-edge list during rendering. |
| Exact refusal for the `.selection.labels` subscribe request with its options, or unsubscribe request without options | Known | 2027-03-01 | The Hub viz subscription allowlist omits this selection path, and teardown also removes the refused subscription. |
| WebGL2 initialization failure | Report-only | 2027-03-01 | Renderer initialization can fail on environments without supported graphics. |
| Missing or unavailable WebGL/GL renderer | Report-only | 2027-03-01 | Renderer availability depends on the browser graphics environment. |
| `getParameter` failure | Report-only | 2027-03-01 | Hub renderer capability probes can fail on restricted graphics environments. |
| WebGL context loss | Report-only | 2027-03-01 | Browser graphics contexts can be lost during viz rendering. |
| No-GL initialization or support signature | Report-only | 2027-03-01 | The Hub renderer may not initialize when graphics support is unavailable. |
| Failed viz-frame POST to `/error` | Report-only telemetry | 2027-03-01 | Request failure transport is summarized by story; the captured error signature is classified separately. |
