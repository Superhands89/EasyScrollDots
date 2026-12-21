/* Easy Scroll Dots 3.0.0 --- https://github.com/Superhands89/EasyScrollDots
* Quickly add anchor points throughout your web page/application and have navigational dots automatically appear
* in a fixed position on the side of the page. This allows the user to click to scroll though sections of the page,
* and it updates as they scroll.
*
* By Superhands89 2019-2026 --- https://github.com/Superhands89/
*
* GPLv3 Licence for open source use only
* or purchase a Single Commercial License at https://gum.co/TdtEX
* or purchase an Extended Commercial License at https://gum.co/NGfmlw
*/
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/easyScrollDots.js
var easyScrollDots_exports = {};
__export(easyScrollDots_exports, {
  default: () => easyScrollDots_default,
  easyScrollDots: () => easyScrollDots
});
module.exports = __toCommonJS(easyScrollDots_exports);
var DEFAULTS = {
  selector: "[data-scroll-indicator-title]",
  container: null,
  fixedNav: false,
  fixedNavId: "",
  fixedNavUpward: false,
  offset: 0,
  onChange: null
};
var TITLE_ATTR = "data-scroll-indicator-title";
var LINE_TOLERANCE = 2;
var CLICK_IDLE_MS = 200;
var LISTENER_OPTIONS = { passive: true };
var instances = /* @__PURE__ */ new Map();
function resolveElement(target) {
  if (!target) return null;
  if (typeof target === "string") return document.querySelector(target);
  return target.nodeType === 1 ? target : null;
}
function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function isRendered(el) {
  return el.getClientRects().length > 0;
}
function createScroller(container) {
  if (!container) {
    const doc = document.documentElement;
    return {
      target: window,
      root: document,
      top: () => 0,
      height: () => window.innerHeight,
      scrollTop: () => window.pageYOffset,
      scrollHeight: () => doc.scrollHeight,
      scrollTo: (top, behavior) => window.scrollTo({ top, left: 0, behavior })
    };
  }
  return {
    target: container,
    root: container,
    top: () => container.getBoundingClientRect().top + container.clientTop,
    height: () => container.clientHeight,
    scrollTop: () => container.scrollTop,
    scrollHeight: () => container.scrollHeight,
    scrollTo: (top, behavior) => container.scrollTo({ top, left: 0, behavior })
  };
}
function easyScrollDots(userOptions) {
  const options = Object.assign({}, DEFAULTS, userOptions || {});
  const offsetNumber = Number(options.offset);
  const offset = offsetNumber > 0 ? offsetNumber : 0;
  const fixedNav = options.fixedNav === true;
  const fixedNavId = typeof options.fixedNavId === "string" ? options.fixedNavId : "";
  const fixedNavUpward = options.fixedNavUpward === true;
  const onChange = typeof options.onChange === "function" ? options.onChange : null;
  let container = null;
  if (options.container) {
    container = resolveElement(options.container);
    if (!container) {
      console.error("easyScrollDots Error: The container option was set, but no matching element can be found in the DOM.");
      return null;
    }
  }
  const scroller = createScroller(container);
  const existing = instances.get(scroller.target);
  if (existing) existing.destroy();
  if (fixedNav && !fixedNavId) {
    console.error("easyScrollDots Error: fixedNav is true, but no fixedNavId has been given.");
  } else if (fixedNav && !document.getElementById(fixedNavId)) {
    console.error("easyScrollDots Error: A fixed navigation ID has been defined, but an element with the corresponding ID cannot be found in the DOM. Check you have spelled the fixedNavId correctly.");
  }
  let sections = [];
  let dots = [];
  let controller = null;
  let activeIndex = -1;
  let lockedIndex = -1;
  let lockTimer = null;
  let frame = null;
  let destroyed = false;
  function navHeight() {
    if (!fixedNav || !fixedNavId) return 0;
    const nav = document.getElementById(fixedNavId);
    return nav ? nav.clientHeight : 0;
  }
  function setActive(index) {
    if (index === activeIndex) return;
    activeIndex = index;
    dots.forEach(function(dot, i) {
      dot.classList.toggle("active", i === index);
    });
    if (onChange && sections[index]) onChange(index, sections[index]);
  }
  function update() {
    if (lockedIndex !== -1 || !sections.length) return;
    const line = scroller.top() + offset + LINE_TOLERANCE + navHeight();
    let index = 0;
    sections.forEach(function(section, i) {
      if (section.getBoundingClientRect().top <= line) index = i;
    });
    const scrollTop = scroller.scrollTop();
    const viewHeight = scroller.height();
    const scrollHeight = scroller.scrollHeight();
    if (scrollHeight > viewHeight && scrollTop > 0 && Math.ceil(scrollTop + viewHeight) >= scrollHeight - 1) {
      index = sections.length - 1;
    }
    setActive(index);
  }
  function position() {
    if (!container || !controller) return;
    const rect = container.getBoundingClientRect();
    const visibleTop = Math.max(rect.top, 0);
    const visibleBottom = Math.min(rect.bottom, window.innerHeight);
    const contentRight = rect.left + container.clientLeft + container.clientWidth;
    controller.style.visibility = visibleBottom > visibleTop ? "" : "hidden";
    controller.style.setProperty("--esd-contained-top", (visibleTop + visibleBottom) / 2 + "px");
    controller.style.setProperty("--esd-contained-right", document.documentElement.clientWidth - contentRight + "px");
  }
  function releaseLock() {
    const lockedSection = sections[lockedIndex];
    lockTimer = null;
    lockedIndex = -1;
    if (lockedSection) {
      const rect = lockedSection.getBoundingClientRect();
      const viewTop = scroller.top();
      if (rect.bottom > viewTop && rect.top < viewTop + scroller.height()) return;
    }
    update();
  }
  function restartLock() {
    clearTimeout(lockTimer);
    lockTimer = setTimeout(releaseLock, CLICK_IDLE_MS);
  }
  function goTo(target) {
    const index = typeof target === "number" ? target : sections.indexOf(target);
    const section = sections[index];
    if (!section || destroyed) return;
    const currentTop = scroller.scrollTop();
    let top = currentTop + section.getBoundingClientRect().top - scroller.top() - offset;
    const nav = navHeight();
    if (nav !== 0 && (!fixedNavUpward || top < currentTop)) {
      top -= nav;
    }
    lockedIndex = index;
    setActive(index);
    restartLock();
    scroller.scrollTo(Math.max(0, top), prefersReducedMotion() ? "auto" : "smooth");
  }
  function onScroll() {
    if (lockedIndex !== -1) {
      restartLock();
    } else if (frame === null) {
      frame = window.requestAnimationFrame(function() {
        frame = null;
        update();
      });
    }
    if (container) position();
  }
  function onResize() {
    if (container) position();
    if (lockedIndex === -1) update();
  }
  function build() {
    if (controller && controller.parentNode) controller.parentNode.removeChild(controller);
    controller = null;
    dots = [];
    activeIndex = -1;
    sections = Array.prototype.filter.call(scroller.root.querySelectorAll(options.selector), isRendered);
    if (!sections.length) return;
    controller = document.createElement("div");
    controller.className = "scroll-indicator-controller" + (container ? " indi-contained" : "");
    dots = sections.map(function(section) {
      const title = section.getAttribute(TITLE_ATTR) || "";
      const dot = document.createElement("div");
      const label = document.createElement("span");
      dot.setAttribute("data-indi-controller-id", title);
      label.textContent = title;
      dot.appendChild(label);
      dot.appendChild(document.createElement("div"));
      dot.addEventListener("click", function() {
        goTo(section);
      });
      controller.appendChild(dot);
      return dot;
    });
    document.body.appendChild(controller);
    position();
    update();
  }
  function refresh() {
    if (destroyed) return;
    clearTimeout(lockTimer);
    lockTimer = null;
    lockedIndex = -1;
    build();
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    scroller.target.removeEventListener("scroll", onScroll, LISTENER_OPTIONS);
    window.removeEventListener("resize", onResize, LISTENER_OPTIONS);
    if (container) window.removeEventListener("scroll", onScroll, LISTENER_OPTIONS);
    if (frame !== null) window.cancelAnimationFrame(frame);
    clearTimeout(lockTimer);
    if (controller && controller.parentNode) controller.parentNode.removeChild(controller);
    controller = null;
    sections = [];
    dots = [];
    if (instances.get(scroller.target) === instance) instances.delete(scroller.target);
  }
  const instance = {
    refresh,
    destroy,
    goTo,
    get activeIndex() {
      return activeIndex;
    },
    get sections() {
      return sections.slice();
    }
  };
  instances.set(scroller.target, instance);
  scroller.target.addEventListener("scroll", onScroll, LISTENER_OPTIONS);
  window.addEventListener("resize", onResize, LISTENER_OPTIONS);
  if (container) window.addEventListener("scroll", onScroll, LISTENER_OPTIONS);
  build();
  return instance;
}
var easyScrollDots_default = easyScrollDots;
