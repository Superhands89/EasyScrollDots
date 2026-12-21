# Changelog

## 3.1.0

No changes are needed to upgrade from 3.0.x.

### Fixed

- **Clicking a dot now lands on the section when lazy-loaded images (or anything else) change the page's height during the scroll.** Previously the scroll stopped where the section *was* when the dot was clicked, so on pages with lazy images without `width`/`height` it could stop several sections short. easyScrollDots now re-aims while scrolling and, if needed, makes a final correction when the scroll ends.
- **The active dot updates when the layout changes without scrolling**, e.g. when an image above the current section finishes loading.
- In container mode, the dots now re-centre when the container itself changes size, not only when the window does.

### Changed

- If the user takes over during a click's scroll (wheel, touch or scroll keys) and scrolls away from the section, easyScrollDots stops steering and never pulls them back.

## 3.0.0

Pages that include the script with a `<script>` tag and call `easyScrollDots({...})` keep working. See "Breaking changes" if you used the LESS/SCSS files, the old globals, or override the default styles.

### Added

- **ESM and CommonJS builds and TypeScript types**, alongside the `<script>` tag build. All builds can be loaded from the jsDelivr CDN.
- **`easyScrollDots()` returns an object** with `refresh()`, `destroy()`, `goTo(indexOrElement)`, `activeIndex` and `sections`.
- **`onChange(index, section)` option**, called when the active dot changes.
- **`container` option** for sections inside a scrolling element instead of the page. The dots sit at the container's right edge. Page and container dots can be used together.
- **`selector` option** to choose which elements get a dot.
- **Theming with CSS custom properties** (`--esd-color`, `--esd-dot-size`, `--esd-dot-gap`, `--esd-right` and more), set on `:root` or `.scroll-indicator-controller`.
- Transitions are turned off when the user prefers reduced motion.
- The demo is hosted on GitHub Pages again.
- Clear console errors when `fixedNav` is true without a `fixedNavId`, or when `container` matches nothing.

### Breaking changes

- The LESS and SCSS files have been removed. Use the CSS file and the custom properties instead.
- The globals `scrollIndiClicked`, `dotsThrottle`, `dotFixedNavPresent`, `dotFixedNavId`, `dotFixedNavUp`, `dotOffset` and `dotNavHeight` have been removed. Use the returned object instead (e.g. `dots.goTo(i)`).
- The `indi-mobile` class is no longer added. Labels are hidden on devices that cannot hover with the `(hover: none)` media query.
- The default styles have been rewritten using custom properties. They look the same, but check any overrides you have still apply.

### Changed

- The source is now in `src/` and `dist/` is built from it with esbuild (`npm run build`).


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
