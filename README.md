<h1 align="center">Easy Scroll Dots :</h1>
<h2 align="center">Single page scroll JavaScript plugin</h2>
<p align="center"><strong>Quickly add anchor points throughout your web page/application and have vertical navigational dots automatically appear in a fixed position on the side of the page. This allows the user to click to scroll though sections of the page, and it updates as they scroll.</strong></p>
<p align="center"><em>Unlike some other plugins, Easy Scroll Dots does NOT require your web site or application to have a full page or full width slide design. Simply add your anchor points to any sections within your HTML and Easy Scroll Dots will do the rest.</em></p>
<p align="center"><img src="https://i.ibb.co/f4xMbHx/easy-Scroll-Dots-representation.jpg" alt="Easy Scroll Dots Representation" /></p>
<p align="center"><strong><a href="https://superhands89.github.io/EasyScrollDots/Demo/easyScrollDotsDemo.html">See the demo</a></strong></p>

# Browser/OS Support

<ul>
  <li><strong>Windows/Mac: </strong> Chrome &#10004; FF &#10004; Edge &#10004; Safari &#10004; Opera &#10004;</li>
  <li><strong>Android/IOS: </strong> Chrome &#10004; FF &#10004; Safari &#10004;</li>
</ul>
<p><em>Note: Easy Scroll Dots is vanilla JavaScript with no dependencies. It supports current versions of Chrome, Edge, Firefox, Safari and Opera. Internet Explorer is not supported.</em></p>

<p>See <a href="CHANGELOG.md">CHANGELOG.md</a> for what has changed in each version. Upgrading from 2.x? See <a href="#upgrading-from-2x">Upgrading from 2.x</a>.</p>

# Installation

## CDN

```html
<!-- CSS for Easy Scroll Dots, inside your head tag -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Superhands89/EasyScrollDots@3.1.0/dist/easyScrollDots.min.css" />

<!-- JS for Easy Scroll Dots, before the closing body tag -->
<script src="https://cdn.jsdelivr.net/gh/Superhands89/EasyScrollDots@3.1.0/dist/easyScrollDots.min.js"></script>
```

<p>For a module, import <code>easyScrollDots.esm.js</code> instead:</p>

```html
<script type="module">
  import { easyScrollDots } from 'https://cdn.jsdelivr.net/gh/Superhands89/EasyScrollDots@3.1.0/dist/easyScrollDots.esm.js';
  easyScrollDots();
</script>
```

## Download

<p>Download the latest release and find the files in the dist folder.</p>

```html
<!-- CSS for Easy Scroll Dots -->
<link rel="stylesheet" type="text/css" href="easyScrollDots.min.css" />

<!-- JS for Easy Scroll Dots -->
<script type="text/javascript" src="easyScrollDots.min.js"></script>
```

<p>Reference the CSS file within your head tag, and reference the JS file before the closing body tag. Update the paths depending on where you add the files within your project.</p>

| File in `dist` | Use it for |
| --- | --- |
| `easyScrollDots.min.js` / `easyScrollDots.js` | A `<script>` tag. Adds `easyScrollDots` to `window`. |
| `easyScrollDots.esm.js` | `import` in a bundler or `<script type="module">`. |
| `easyScrollDots.cjs` | `require()`. |
| `easyScrollDots.min.css` / `easyScrollDots.css` | The styles. |
| `easyScrollDots.d.ts` | TypeScript types. |

# Usage

## Add your anchor points

<p>Add the following attribute to the outer element of each section that should have a dot associated with it...</p>

```html
data-scroll-indicator-title="Hello World"
```

<p>e.g.</p>

```html
<div data-scroll-indicator-title="Hello World">
  Content in my section lorem ipsum dolor...
</div>
```

<p><strong>Update "Hello World" to represent the title for that section of the page.</strong> The title is shown next to the dot when it is hovered. Any text can be used, including quotes and apostrophes, and two sections can share the same title.</p>

## Initialise

<p>Call <code>easyScrollDots()</code> AFTER the script has loaded and your sections are in the page...</p>

```javascript
const dots = easyScrollDots({
  'fixedNav': false,
  'fixedNavId': '',
  'fixedNavUpward': false,
  'offset': 0
});
```

<p>All options are optional, so <code>easyScrollDots()</code> on its own works for a page without a fixed nav. It returns an object you can use to <a href="#methods">control the dots</a>.</p>

## Options

<p>Some sites have a fixed or sticky top navigation bar which gets in the way when easyScrollDots scrolls the browser window to the top of each section. Therefore you have to tell easyScrollDots if you have a <strong>fixed nav</strong>, and if so, you also need to provide the <strong>id of the navigation bar</strong>. You can also tell easyScrollDots if your fixed <strong>nav only appears when the user is scrolling upward</strong>. Finally, you can set an <strong>offset amount</strong> in order to adjust where the browser scrolls to when a dot is clicked.</p>

```javascript
easyScrollDots({
  'fixedNav': true, // Set to true if you have a fixed nav.
  'fixedNavId': 'myNav', // Set to the id of your navigation element if 'fixedNav' is true (easyScrollDots will measure the height of the element).
  'fixedNavUpward': true, // Set to true if your nav is only sticky when the user is scrolling up (requires 'fixedNav' to be true and 'fixedNavId' to be a value).
  'offset': 30, // Set to the amount of pixels you wish to offset the scroll amount by (any positive number).
  'selector': '[data-scroll-indicator-title]', // Which elements get a dot. The title is always read from data-scroll-indicator-title.
  'container': null, // A scrolling element (or a selector for one) to use instead of the whole page. See "Scrolling containers" below.
  'onChange': function (index, section) {} // Called when the active dot changes, including when the dots are first built.
});
```

<p>The height of the fixed nav is measured each time it is needed, so navs that change height (for example on smaller screens, or when they shrink on scroll) are handled. If <code>'fixedNavUpward'</code> is true, the nav's height is only allowed for when a dot above the current position is clicked, because that is the only time the nav will be showing when the page arrives.</p>

<p>If the user has turned on reduced motion in their operating system, clicking a dot jumps straight to the section instead of smooth scrolling.</p>

<p><strong>Lazy-loaded images and other layout changes</strong> are handled automatically. If images load (or anything else changes height) while the page is scrolling to a section, easyScrollDots keeps aiming at the section's new position so it still lands in the right place. If the user scrolls away themselves part-way, it stops steering.</p>

## Methods

```javascript
const dots = easyScrollDots({ /* options */ });

dots.refresh(); // Re-find the sections and rebuild the dots, e.g. after sections are added, removed, shown or hidden.
dots.goTo(2); // Scroll to a section by its index (from 0)...
dots.goTo(document.querySelector('#pricing')); // ...or by its element.
dots.destroy(); // Remove the dots and stop listening for scrolling.

dots.activeIndex; // Index of the active section.
dots.sections; // The sections that have dots, in order.
```

<p>Sections that are hidden (<code>display: none</code> on the section or a parent) do not get a dot. Calling <code>easyScrollDots()</code> again for the same page or container replaces the previous dots.</p>

## Styling

<p>Change the look by setting these CSS custom properties, on <code>:root</code> or on <code>.scroll-indicator-controller</code>. No build step needed.</p>

```css
:root {
  --esd-color: tomato;                       /* dot border, active dot and label colour */
  --esd-dot-background: rgba(0, 0, 0, 0.25); /* inactive dot fill */
  --esd-active-border: rgba(0, 0, 0, 0.25);  /* active dot border */
  --esd-dot-size: 20px;                      /* dot diameter */
  --esd-dot-gap: 10px;                       /* space between dots */
  --esd-right: 10px;                         /* distance from the right edge */
  --esd-right-wide: 20px;                    /* distance from the right edge, screens 1025px and wider */
  --esd-label-font: arial, sans-serif;       /* label font family */
  --esd-label-size: 16px;                    /* label font size */
  --esd-z-index: 999;                        /* stacking order */
  --esd-transition: 0.4s ease;               /* hover and active transition */
}
```

<p>The values above are the defaults. The active dot has the class <code>active</code>, and labels only show on devices that can hover.</p>

## Scrolling containers

<p>If your sections are inside a scrolling element rather than the page (for example a panel in an app), pass it as <code>container</code>:</p>

```javascript
easyScrollDots({ container: '#panel' });
```

<p>The dots are placed at the right edge of the container, centred on the part of it that is on screen, and clicking a dot scrolls the container. You can have dots for the page and for one or more containers at the same time.</p>

## Upgrading from 2.x

<p>Pages that include the script with a <code>&lt;script&gt;</code> tag and call <code>easyScrollDots({...})</code> keep working. Check the following if they apply to you:</p>

- **LESS and SCSS files have been removed.** Use the CSS file and set the [CSS custom properties](#styling) instead.
- **The globals `scrollIndiClicked`, `dotsThrottle` and `dotOffset`/`dotNavHeight`/etc. have been removed.** Use the [methods](#methods) on the object `easyScrollDots()` returns, e.g. `dots.goTo(i)` instead of `scrollIndiClicked(title)`.
- **The `indi-mobile` class is no longer added.** Labels are hidden on devices that cannot hover using CSS alone.
- **The default styles are written differently** (same look, using custom properties). If you override them, check your overrides still apply.

## Assumptions & Prerequisites

It is assumed that your application has a body tag. (easyScrollDots appends itself to the end of the body)

# Demo

<p>See a working demo: <a href="https://superhands89.github.io/EasyScrollDots/Demo/easyScrollDotsDemo.html">Easy Scroll Dots demo</a></p>

# Development

```bash
npm install   # first time only: installs esbuild
npm run build # builds dist/ from src/
```

<p>The source is in <code>src</code>. The files in <code>dist</code> are built from it, so edit <code>src</code> and rebuild rather than editing <code>dist</code>. The version number in the built files comes from <code>package.json</code>.</p>

# Commercial License

<p>To use easyScrollDots on commercial projects, a commercial license is required...</p>

## Single Commercial License

<p>This license grants you to use easyScrollDots for one project, for yourself or for one client, and for commercial use. Purchase a one-off single commercial license <a href="https://gum.co/TdtEX" target="_blank">here</a>. ($25 exc. VAT - Includes free support)</p>

## Extended Commercial License

<p>This license grants you to use easyScrollDots for an unlimited amount of projects for commercial use. Purchase a one-off extended commercial license <a href="https://gum.co/NGfmlw" target="_blank">here</a>. ($79 exc. VAT - Includes free support)</p>

# Open Source License

<p>If your application is open source and under a GNU GPL v3 compatible license, then you can use easyScrollDots without a commercial license.</p>
