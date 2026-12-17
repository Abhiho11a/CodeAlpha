# Responsive behavior

Chrome navigated directly at 1440×900 and 390×844. During the desktop run it resized each loaded route to 360×800, 390×844, 768×1024, 1024×768, 1280×720, 1440×900 and 1920×1080. Checks compare document width with viewport width (one pixel tolerance), nonempty page text, route-specific content, HTTP navigation response, uncaught exceptions and failed static assets. The mobile sidebar opened and navigated to My tasks. Horizontal board lanes and tab strips are intentional local scroll containers.

TF10 reproduced when shrinking the loaded analytics view. The previous chart width extended the document by 759 pixels in the first resize frame. The chart now has its own CSS containment boundary. The resize assertion remains active with the same tolerance.

The render matrix includes 13 private screens, four guest paths, two missing-page cases, invalid project IDs, deep links and signed-in redirects. Valid invitations are tested separately with unique links. See the views rows in the [ledger](07_E2E_TEST_CASES.md). Example screenshots are in qa-artifacts/screenshots with the run label, viewport width and board or landing suffix. These tests cannot rule out every overlap or prove physical-device usability.
