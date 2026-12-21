/* Easy Scroll Dots 2.1.0 --- https://github.com/Superhands89/EasyScrollDots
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

// a throttle function
// (no longer used by easyScrollDots itself; kept so that anything relying on the global keeps working)
function dotsThrottle(func, wait, options) {
    let context, args, result;
    let timeout = null;
    let previous = 0;
    if (!options) options = {};
    const later = function () {
        previous = options.leading === false ? 0 : Date.now();
        timeout = null;
        result = func.apply(context, args);
        if (!timeout) context = args = null;
    };
    return function () {
        const now = Date.now();
        if (!previous && options.leading === false) previous = now;
        const remaining = wait - (now - previous);
        context = this;
        args = arguments;
        if (remaining <= 0 || remaining > wait) {
            if (timeout) {
                clearTimeout(timeout);
                timeout = null;
            }
            previous = now;
            result = func.apply(context, args);
            if (!timeout) context = args = null;
        } else if (!timeout && options.trailing !== false) {
            timeout = setTimeout(later, remaining);
        }
        return result;
    };
};

// global fixed nav and offset options
let dotFixedNavPresent = false;
let dotFixedNavId = '';
let dotFixedNavUp = false;
let dotOffset = 0;
let dotNavHeight = 0;

// internal state
let dotSections = []; // the section elements, in document order
let dotItems = []; // the dot element for each section (same index)
let dotController = null;
let dotScrollHandler = null;
let dotScrollFrame = null;
let dotLockedIndex = -1; // dot chosen by a click; scroll tracking pauses until that scroll has finished
let dotLockTimer = null;
const dotLockIdleMs = 200; // no scroll events for this long = the click's scroll has finished
const dotListenerOptions = { passive: true };

// measure the fixed nav each time it is needed, so navs that change height still work
function dotsMeasureNav(reportMissing) {
    dotNavHeight = 0;
    if (dotFixedNavPresent === true) {
        const dotNavHeightElem = dotFixedNavId ? document.getElementById(dotFixedNavId) : null;
        if (dotNavHeightElem !== null) {
            dotNavHeight = dotNavHeightElem.clientHeight;
        }
        else if (reportMissing) {
            console.error('easyScrollDots Error: A fixed navigation ID has been defined, but an element with the corresponding ID cannot be found in the DOM. Check you have spelled the dotFixedNavId correctly.');
        }
    }
    return dotNavHeight;
}

function dotsSetActive(index) {
    dotItems.forEach(function (el, i) {
        el.classList.toggle('active', i === index);
    });
}

// the active section is the last one whose top has scrolled past the line (offset + fixed nav),
// or the last section once the page is scrolled to the bottom
function dotsUpdateActive() {
    if (dotLockedIndex !== -1 || !dotSections.length) return;

    const line = dotOffset + 2 + dotsMeasureNav(false);
    let activeIndex = 0;

    dotSections.forEach(function (section, i) {
        if (section.getBoundingClientRect().top <= line) {
            activeIndex = i;
        }
    });

    const doc = document.documentElement;
    const pageScrolls = doc.scrollHeight > window.innerHeight;
    const atBottom = window.pageYOffset > 0 && Math.ceil(window.pageYOffset + window.innerHeight) >= doc.scrollHeight - 1;
    if (pageScrolls && atBottom) {
        activeIndex = dotSections.length - 1;
    }

    dotsSetActive(activeIndex);
}

function dotsReleaseLock() {
    const lockedSection = dotSections[dotLockedIndex];
    dotLockTimer = null;
    dotLockedIndex = -1;

    // keep the clicked dot active while its section is on screen (e.g. a short section at the bottom of the page)
    if (lockedSection) {
        const rect = lockedSection.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) return;
    }
    dotsUpdateActive();
}

function dotsRestartLockTimer() {
    clearTimeout(dotLockTimer);
    dotLockTimer = setTimeout(dotsReleaseLock, dotLockIdleMs);
}

function dotsPrefersReducedMotion() {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function dotsScrollToSection(section) {
    const currentY = window.pageYOffset;
    let target = currentY + section.getBoundingClientRect().top - dotOffset;
    const navHeight = dotsMeasureNav(false);

    if (navHeight !== 0) {
        // a nav that is only sticky on upward scroll will be showing when we arrive only if we are scrolling up
        if (dotFixedNavUp !== true || target < currentY) {
            target -= navHeight;
        }
    }

    const index = dotSections.indexOf(section);
    if (index !== -1) {
        dotLockedIndex = index;
        dotsSetActive(index);
        dotsRestartLockTimer();
    }

    window.scrollTo({
        top: Math.max(0, target),
        left: 0,
        behavior: dotsPrefersReducedMotion() ? 'auto' : 'smooth'
    });
}

function dotsTeardown() {
    if (dotScrollHandler) {
        window.removeEventListener('scroll', dotScrollHandler, dotListenerOptions);
        window.removeEventListener('resize', dotScrollHandler, dotListenerOptions);
        dotScrollHandler = null;
    }
    if (dotScrollFrame !== null) {
        window.cancelAnimationFrame(dotScrollFrame);
        dotScrollFrame = null;
    }
    clearTimeout(dotLockTimer);
    dotLockTimer = null;
    dotLockedIndex = -1;
    if (dotController && dotController.parentNode) {
        dotController.parentNode.removeChild(dotController);
    }
    dotController = null;
    dotSections = [];
    dotItems = [];
}

// scroll indicator controller
// can be called again (e.g. after sections are added, removed, shown or hidden) to rebuild the dots
function easyScrollDots(dotfixedOptions) {
    const options = dotfixedOptions || {};
    const offset = Number(options.offset);

    dotFixedNavPresent = options.fixedNav === true;
    dotFixedNavId = typeof options.fixedNavId === 'string' ? options.fixedNavId : '';
    dotFixedNavUp = options.fixedNavUpward === true;
    dotOffset = offset > 0 ? offset : 0;

    dotsTeardown();

    if (dotFixedNavPresent === true && dotFixedNavId.length) {
        // there is a fixed nav and its id has been defined
        dotsMeasureNav(true);
    }

    // sections that are hidden (display: none on them or an ancestor) get no dot
    dotSections = Array.prototype.filter.call(document.querySelectorAll('[data-scroll-indicator-title]'), function (el) {
        return el.getClientRects().length > 0;
    });

    if (!dotSections.length) return;

    dotController = document.createElement('div');
    dotController.className = 'scroll-indicator-controller';
    if ((typeof window.orientation !== "undefined") || (navigator.userAgent.indexOf('IEMobile') !== -1)) { dotController.classList.add('indi-mobile'); }

    dotItems = dotSections.map(function (section) {
        const scrollIndiTitle = section.getAttribute('data-scroll-indicator-title');
        const dot = document.createElement('div');
        const label = document.createElement('span');

        dot.setAttribute('data-indi-controller-id', scrollIndiTitle);
        label.textContent = scrollIndiTitle;
        dot.appendChild(label);
        dot.appendChild(document.createElement('div'));
        dot.addEventListener('click', function () {
            dotsScrollToSection(section);
        });
        dotController.appendChild(dot);
        return dot;
    });

    document.body.appendChild(dotController);

    dotScrollHandler = function () {
        if (dotLockedIndex !== -1) {
            dotsRestartLockTimer();
            return;
        }
        if (dotScrollFrame === null) {
            dotScrollFrame = window.requestAnimationFrame(function () {
                dotScrollFrame = null;
                dotsUpdateActive();
            });
        }
    };

    window.addEventListener('scroll', dotScrollHandler, dotListenerOptions);
    window.addEventListener('resize', dotScrollHandler, dotListenerOptions);

    dotsUpdateActive();
};

// kept for backwards compatibility: scrolls to the first section with this title
function scrollIndiClicked(indiId) {
    const sections = document.querySelectorAll('[data-scroll-indicator-title]');
    for (let i = 0; i < sections.length; i++) {
        if (sections[i].getAttribute('data-scroll-indicator-title') === indiId) {
            dotsScrollToSection(sections[i]);
            return;
        }
    }
};
