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
    let frame = null;
    let destroyed = false;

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

    function releaseLock() {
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

        const currentTop = scroller.scrollTop();
        let top = currentTop + section.getBoundingClientRect().top - scroller.top() - offset;
        const nav = navHeight();

        // a nav that is only sticky while scrolling up will be showing on arrival only if we scroll up
        if (nav !== 0 && (!fixedNavUpward || top < currentTop)) {
            top -= nav;
        }

        lockedIndex = index;
        setActive(index);
        restartLock();

        scroller.scrollTo(Math.max(0, top), prefersReducedMotion() ? 'auto' : 'smooth');
    }

    function onScroll() {
        if (lockedIndex !== -1) {
            restartLock();
        } else if (frame === null) {
            frame = window.requestAnimationFrame(function () {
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
        build();
    }

    function destroy() {
        if (destroyed) return;
        destroyed = true;
        scroller.target.removeEventListener('scroll', onScroll, LISTENER_OPTIONS);
        window.removeEventListener('resize', onResize, LISTENER_OPTIONS);
        if (container) window.removeEventListener('scroll', onScroll, LISTENER_OPTIONS);
        if (frame !== null) window.cancelAnimationFrame(frame);
        clearTimeout(lockTimer);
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
    window.addEventListener('resize', onResize, LISTENER_OPTIONS);
    if (container) window.addEventListener('scroll', onScroll, LISTENER_OPTIONS); // the page scrolling moves the container

    build();

    return instance;
}

export default easyScrollDots;
