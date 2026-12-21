/* Easy Scroll Dots 3.1.0 --- https://github.com/Superhands89/EasyScrollDots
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
var MAX_END_CORRECTIONS = 3;
var SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"];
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
  let pending = null;
  let frame = null;
  let destroyed = false;
  const resizeObserver = typeof window.ResizeObserver === "function" ? new window.ResizeObserver(onLayoutChange) : null;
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
  function scrollBehavior() {
    return prefersReducedMotion() ? "auto" : "smooth";
  }
  function targetTop(section, subtractNav) {
    let top = scroller.scrollTop() + section.getBoundingClientRect().top - scroller.top() - offset;
    if (subtractNav) top -= navHeight();
    const maxTop = scroller.scrollHeight() - scroller.height();
    return Math.max(0, Math.min(top, maxTop));
  }
  function reaim() {
    if (!pending) return;
    if (!pending.section.isConnected) {
      pending = null;
      return;
    }
    const top = targetTop(pending.section, pending.subtractNav);
    if (Math.abs(top - pending.aimedTop) > 1) {
      pending.aimedTop = top;
      scroller.scrollTo(top, scrollBehavior());
    }
  }
  function cancelPending() {
    if (lockedIndex === -1) return;
    pending = null;
    clearTimeout(lockTimer);
    lockTimer = null;
    lockedIndex = -1;
    scheduleUpdate();
  }
  function onUserInput() {
    if (pending) pending.userTouched = true;
  }
  function onKeyDown(event) {
    if (SCROLL_KEYS.indexOf(event.key) !== -1) onUserInput();
  }
  function followPending() {
    if (!pending) return true;
    const now = scroller.scrollTop();
    const towards = pending.aimedTop - pending.lastTop;
    const moved = now - pending.lastTop;
    pending.lastTop = now;
    if (pending.userTouched && Math.abs(moved) > 1 && (towards === 0 || moved > 0 !== towards > 0)) {
      cancelPending();
      return false;
    }
    return true;
  }
  function releaseLock() {
    if (pending && !pending.userTouched && pending.section.isConnected) {
      const top = targetTop(pending.section, pending.subtractNav);
      if (Math.abs(top - scroller.scrollTop()) > 1 && pending.corrections < MAX_END_CORRECTIONS) {
        pending.corrections++;
        pending.aimedTop = top;
        restartLock();
        scroller.scrollTo(top, scrollBehavior());
        return;
      }
    }
    pending = null;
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
    const scrollingUp = targetTop(section, false) < scroller.scrollTop();
    const subtractNav = navHeight() !== 0 && (!fixedNavUpward || scrollingUp);
    pending = {
      section,
      subtractNav,
      aimedTop: targetTop(section, subtractNav),
      lastTop: scroller.scrollTop(),
      userTouched: false,
      corrections: 0
    };
    lockedIndex = index;
    setActive(index);
    restartLock();
    scroller.scrollTo(pending.aimedTop, scrollBehavior());
  }
  function scheduleUpdate() {
    if (frame !== null) return;
    frame = window.requestAnimationFrame(function() {
      frame = null;
      update();
    });
  }
  function onScroll() {
    if (lockedIndex !== -1) {
      if (followPending()) {
        restartLock();
        reaim();
      }
    } else {
      scheduleUpdate();
    }
    if (container) position();
  }
  function onResize() {
    if (container) position();
    if (lockedIndex !== -1) reaim();
    else update();
  }
  function onLayoutChange() {
    if (destroyed) return;
    if (container) position();
    if (lockedIndex !== -1) reaim();
    else scheduleUpdate();
  }
  function observeLayout() {
    if (!resizeObserver) return;
    resizeObserver.disconnect();
    sections.forEach(function(section) {
      resizeObserver.observe(section);
    });
    if (container) {
      resizeObserver.observe(container);
      Array.prototype.forEach.call(container.children, function(child) {
        resizeObserver.observe(child);
      });
    } else {
      resizeObserver.observe(document.body);
    }
  }
  function build() {
    if (controller && controller.parentNode) controller.parentNode.removeChild(controller);
    controller = null;
    dots = [];
    activeIndex = -1;
    sections = Array.prototype.filter.call(scroller.root.querySelectorAll(options.selector), isRendered);
    observeLayout();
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
    pending = null;
    build();
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    scroller.target.removeEventListener("scroll", onScroll, LISTENER_OPTIONS);
    scroller.target.removeEventListener("wheel", onUserInput, LISTENER_OPTIONS);
    scroller.target.removeEventListener("touchstart", onUserInput, LISTENER_OPTIONS);
    window.removeEventListener("keydown", onKeyDown, LISTENER_OPTIONS);
    window.removeEventListener("resize", onResize, LISTENER_OPTIONS);
    if (container) window.removeEventListener("scroll", onScroll, LISTENER_OPTIONS);
    if (resizeObserver) resizeObserver.disconnect();
    if (frame !== null) window.cancelAnimationFrame(frame);
    clearTimeout(lockTimer);
    pending = null;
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
  scroller.target.addEventListener("wheel", onUserInput, LISTENER_OPTIONS);
  scroller.target.addEventListener("touchstart", onUserInput, LISTENER_OPTIONS);
  window.addEventListener("keydown", onKeyDown, LISTENER_OPTIONS);
  window.addEventListener("resize", onResize, LISTENER_OPTIONS);
  if (container) window.addEventListener("scroll", onScroll, LISTENER_OPTIONS);
  build();
  return instance;
}
var easyScrollDots_default = easyScrollDots;
