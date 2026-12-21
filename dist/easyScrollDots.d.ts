export interface EasyScrollDotsOptions {
    /** CSS selector for the sections that get a dot. Default: '[data-scroll-indicator-title]'. */
    selector?: string;
    /** A scrolling element (or a selector for one) whose sections get dots, instead of the whole page. Default: null (the page). */
    container?: Element | string | null;
    /** Set to true if you have a fixed or sticky nav at the top. Default: false. */
    fixedNav?: boolean;
    /** The id of the fixed nav element, measured to keep sections clear of it. Default: ''. */
    fixedNavId?: string;
    /** Set to true if the fixed nav is only shown while the user scrolls up. Default: false. */
    fixedNavUpward?: boolean;
    /** Extra pixels to leave above a section when scrolling to it. Default: 0. */
    offset?: number;
    /** Called when the active dot changes, including when the dots are first built. */
    onChange?: ((index: number, section: Element) => void) | null;
}

export interface EasyScrollDotsInstance {
    /** Re-find the sections and rebuild the dots, e.g. after sections are added, removed, shown or hidden. */
    refresh(): void;
    /** Remove the dots and stop listening for scrolling. */
    destroy(): void;
    /** Scroll to a section, by index or element. */
    goTo(target: number | Element): void;
    /** Index of the active section, or -1 if there are none. */
    readonly activeIndex: number;
    /** The sections that have dots, in order. */
    readonly sections: Element[];
}

/**
 * Builds the dots and returns an instance to control them.
 * Calling it again for the same page or container replaces the previous dots.
 * Returns null if the container option is set but no matching element exists.
 */
export declare function easyScrollDots(options?: EasyScrollDotsOptions): EasyScrollDotsInstance | null;

export default easyScrollDots;

declare global {
    interface Window {
        easyScrollDots: typeof easyScrollDots;
    }
}
