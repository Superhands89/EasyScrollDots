# Changelog

## 2.1.0

No changes are needed to upgrade from 2.0.x: the options, the `.scroll-indicator-controller` markup and the CSS classes are the same.

### Fixed

- **The active dot no longer "wanders" when a dot is clicked (#4).** The clicked dot becomes active straight away and stays active while the page scrolls to it, instead of each dot in between lighting up in turn.
- **The last dot now becomes active at the bottom of the page**, even when the last section is too short for its top to reach the top of the screen.
- **`fixedNavUpward`: clicking a dot above the current position now lands on the section.** In 2.0.3 the correcting scroll used a stale scroll position and could land well past the section.
- **Titles containing quotes or apostrophes** (e.g. `Who We're For`) now work. Titles are shown as text rather than inserted as HTML.
- **Sections with the same title** each get their own working dot.
- Calling `easyScrollDots()` with no options, or with `fixedNav: true` but no `fixedNavId`, no longer throws an error.
- `offset` given as a string (e.g. `'30'`) is now treated as a number.
- Removed `will-change: transition`, which is not a valid value, from the CSS.

### Changed

- **`easyScrollDots()` can be called again to rebuild the dots**, e.g. after sections are added, removed, shown or hidden. The old dots and scroll listener are removed first. (Based on the idea in PR #2.)
- **Hidden sections** (`display: none` on the section or an ancestor) no longer get a dot. (From PR #2.)
- The fixed nav's height is re-measured when needed, so navs that change height on resize or scroll are handled.
- The active dot is set correctly when the page loads part-way down (e.g. after a refresh), not only after the first scroll.
- The active dot updates once per animation frame instead of on a 300ms throttle.
- Clicking a dot respects `prefers-reduced-motion` and jumps instead of smooth-scrolling.
- easyScrollDots no longer adds a hidden `indiEnd` element to your page after the last section.
- `scrollIndiClicked(title)` still works and scrolls to the first section with that title. The dots no longer use inline `onclick` handlers.
- `dotsThrottle` is no longer used internally. It is kept as a global for compatibility and will be removed in 3.0.
