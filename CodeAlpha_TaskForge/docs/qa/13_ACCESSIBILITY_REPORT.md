# Accessibility

The browser suite evaluates axe-core in Chrome with WCAG A and AA rule tags through 2.2 on 16 rendered screens at desktop size. Initial scans reported issues on the 13 authenticated views. The accessible notification name omitted the visible count. Project navigation and board text also had insufficient contrast. TF08 and TF09 now include the count in the accessible name and use darker secondary colors. See metrics.axe in the JSON report for rule IDs, node counts and a representative target per rule.

Keyboard checks cover Tab on the landing page, Enter to open project creation, focus inside the native dialog and Escape to dismiss it. Column and position select controls offer alternatives to pointer dragging. The smoke test exercises actual pointer movement.

This is an automated sample. Screen-reader announcements, full keyboard traversal, magnification, forced colors, touch accuracy, chart interpretation and all modal states still need human review. No complete WCAG certification is claimed.
