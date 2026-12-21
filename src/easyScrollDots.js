// Easy Scroll Dots: see the banner in the built files (scripts/build.mjs) for version and licence.

const DEFAULTS = {
    selector: '[data-scroll-indicator-title]',
    container: null,
    fixedNav: false,
    fixedNavId: '',
    fixedNavUpward: false,
    offset: 0,
    onChange: null
};

const TITLE_ATTR = 'data-scroll-indicator-title';
const LINE_TOLERANCE = 2; // px of rounding slack when deciding whether a section has reached the line
const CLICK_IDLE_MS = 200; // no scroll events for this long = the scroll started by a click has finished
const MAX_END_CORRECTIONS = 3; // extra scrolls allowed after a click's scroll finishes short (e.g. lazy images loaded)
const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar'];
const LISTENER_OPTIONS = { passive: true };

// one set of dots per scroller (the window or a container element); calling again for the same one replaces it
const instances = new Map();

function resolveElement(target) {
    if (!target) return null;
    if (typeof target === 'string') return document.querySelector(target);
    return target.nodeType === 1 ? target : null;
}

function prefersReducedMotion() {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isRendered(el) {
    // false for display: none on the element or any ancestor
    return el.getClientRects().length > 0;
}

// the window and a scrolling element, behind one interface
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
            scrollTo: (top, behavior) => window.scrollTo({ top: top, left: 0, behavior: behavior })
        };
    }
    return {
        target: container,
        root: container,
        top: () => container.getBoundingClientRect().top + container.clientTop,
        height: () => container.clientHeight,
        scrollTop: () => container.scrollTop,
        scrollHeight: () => container.scrollHeight,
        scrollTo: (top, behavior) => container.scrollTo({ top: top, left: 0, behavior: behavior })
    };
}

export function easyScrollDots(userOptions) {
    const options = Object.assign({}, DEFAULTS, userOptions || {});
    const offsetNumber = Number(options.offset);
    const offset = offsetNumber > 0 ? offsetNumber : 0;
    const fixedNav = options.fixedNav === true;
    const fixedNavId = typeof options.fixedNavId === 'string' ? options.fixedNavId : '';
    const fixedNavUpward = options.fixedNavUpward === true;
    const onChange = typeof options.onChange === 'function' ? options.onChange : null;

    let container = null;
    if (options.container) {
        container = resolveElement(options.container);
        if (!container) {
            console.error('easyScrollDots Error: The container option was set, but no matching element can be found in the DOM.');
            return null;
        }
    }

    const scroller = createScroller(container);
    const existing = instances.get(scroller.target);
    if (existing) existing.destroy();

    if (fixedNav && !fixedNavId) {
        console.error('easyScrollDots Error: fixedNav is true, but no fixedNavId has been given.');
    } else if (fixedNav && !document.getElementById(fixedNavId)) {
        console.error('easyScrollDots Error: A fixed navigation ID has been defined, but an element with the corresponding ID cannot be found in the DOM. Check you have spelled the fixedNavId correctly.');
    }

    let sections = [];
    let dots = [];
    let controller = null;
    let activeIndex = -1;
    let lockedIndex = -1; // dot chosen by a click; tracking pauses until that scroll has finished
    let lockTimer = null;
    let pending = null; // the scroll a click started: { section, subtractNav, aimedTop, corrections }
    let frame = null;
    let destroyed = false;
    // notices sections (or the page) changing size, e.g. lazy-loaded images arriving
    const resizeObserver = typeof window.ResizeObserver === 'function' ? new window.ResizeObserver(onLayoutChange) : null;

    // measured each time it is needed, so navs that change height are handled
    function navHeight() {
        if (!fixedNav || !fixedNavId) return 0;
        const nav = document.getElementById(fixedNavId);
        return nav ? nav.clientHeight : 0;
    }

    function setActive(index) {
        if (index === activeIndex) return;
        activeIndex = index;
        dots.forEach(function (dot, i) {
            dot.classList.toggle('active', i === index);
        });
        if (onChange && sections[index]) onChange(index, sections[index]);
    }

    // the active section is the last one whose top has passed the line (offset + fixed nav),
    // or the last section once the scroller is at the bottom
    function update() {
        if (lockedIndex !== -1 || !sections.length) return;

        const line = scroller.top() + offset + LINE_TOLERANCE + navHeight();
        let index = 0;
        sections.forEach(function (section, i) {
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

    // in container mode the dots sit at the right of the container, centred on its visible part
    function position() {
        if (!container || !controller) return;
        const rect = container.getBoundingClientRect();
        const visibleTop = Math.max(rect.top, 0);
        const visibleBottom = Math.min(rect.bottom, window.innerHeight);
        const contentRight = rect.left + container.clientLeft + container.clientWidth; // excludes the scrollbar
        controller.style.visibility = visibleBottom > visibleTop ? '' : 'hidden';
        controller.style.setProperty('--esd-contained-top', ((visibleTop + visibleBottom) / 2) + 'px');
        controller.style.setProperty('--esd-contained-right', (document.documentElement.clientWidth - contentRight) + 'px');
    }

    function scrollBehavior() {
        return prefersReducedMotion() ? 'auto' : 'smooth';
    }

    // where the scroller must be for the section to sit at the line, worked out from the layout right now
    function targetTop(section, subtractNav) {
        let top = scroller.scrollTop() + section.getBoundingClientRect().top - scroller.top() - offset;
        if (subtractNav) top -= navHeight();
        const maxTop = scroller.scrollHeight() - scroller.height();
        return Math.max(0, Math.min(top, maxTop));
    }

    // if the layout has changed since a click's scroll started (e.g. images loaded), aim at the section's new position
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

    // the user has taken over scrolling: stop steering towards the clicked section
    function cancelPending() {
        if (lockedIndex === -1) return;
        pending = null;
        clearTimeout(lockTimer);
        lockTimer = null;
        lockedIndex = -1;
        scheduleUpdate();
    }

    // wheel, touch or scroll keys during a click's scroll: from now on, stop steering as soon as
    // the page moves away from the section, and never correct the position at the end
    function onUserInput() {
        if (pending) pending.userTouched = true;
    }

    function onKeyDown(event) {
        if (SCROLL_KEYS.indexOf(event.key) !== -1) onUserInput();
    }

    // called on each scroll event during a click's scroll; returns false if the user has taken over
    function followPending() {
        if (!pending) return true;
        const now = scroller.scrollTop();
        const towards = pending.aimedTop - pending.lastTop;
        const moved = now - pending.lastTop;
        pending.lastTop = now;
        if (pending.userTouched && Math.abs(moved) > 1 && (towards === 0 || (moved > 0) !== (towards > 0))) {
            cancelPending();
            return false;
        }
        return true;
    }

    function releaseLock() {
        // the scroll has finished: if it stopped short (the layout changed after the last re-aim), correct it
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

        // keep the clicked dot active while its section is in view (e.g. a short section at the bottom)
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
        const index = typeof target === 'number' ? target : sections.indexOf(target);
        const section = sections[index];
        if (!section || destroyed) return;

        // a nav that is only sticky while scrolling up will be showing on arrival only if we scroll up
        const scrollingUp = targetTop(section, false) < scroller.scrollTop();
        const subtractNav = navHeight() !== 0 && (!fixedNavUpward || scrollingUp);

        pending = {
            section: section,
            subtractNav: subtractNav,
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
        frame = window.requestAnimationFrame(function () {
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
        sections.forEach(function (section) {
            resizeObserver.observe(section);
        });
        if (container) {
            resizeObserver.observe(container);
            Array.prototype.forEach.call(container.children, function (child) {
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

        controller = document.createElement('div');
        controller.className = 'scroll-indicator-controller' + (container ? ' indi-contained' : '');

        dots = sections.map(function (section) {
            const title = section.getAttribute(TITLE_ATTR) || '';
            const dot = document.createElement('div');
            const label = document.createElement('span');

            dot.setAttribute('data-indi-controller-id', title);
            label.textContent = title;
            dot.appendChild(label);
            dot.appendChild(document.createElement('div'));
            dot.addEventListener('click', function () {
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
        scroller.target.removeEventListener('scroll', onScroll, LISTENER_OPTIONS);
        scroller.target.removeEventListener('wheel', onUserInput, LISTENER_OPTIONS);
        scroller.target.removeEventListener('touchstart', onUserInput, LISTENER_OPTIONS);
        window.removeEventListener('keydown', onKeyDown, LISTENER_OPTIONS);
        window.removeEventListener('resize', onResize, LISTENER_OPTIONS);
        if (container) window.removeEventListener('scroll', onScroll, LISTENER_OPTIONS);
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
        refresh: refresh,
        destroy: destroy,
        goTo: goTo,
        get activeIndex() { return activeIndex; },
        get sections() { return sections.slice(); }
    };

    instances.set(scroller.target, instance);

    scroller.target.addEventListener('scroll', onScroll, LISTENER_OPTIONS);
    scroller.target.addEventListener('wheel', onUserInput, LISTENER_OPTIONS);
    scroller.target.addEventListener('touchstart', onUserInput, LISTENER_OPTIONS);
    window.addEventListener('keydown', onKeyDown, LISTENER_OPTIONS);
    window.addEventListener('resize', onResize, LISTENER_OPTIONS);
    if (container) window.addEventListener('scroll', onScroll, LISTENER_OPTIONS); // the page scrolling moves the container

    build();

    return instance;
}

export default easyScrollDots;
