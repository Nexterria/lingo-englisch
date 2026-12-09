"use client";

import { useEffect } from "react";

/** The nearest element that scrolls vertically (or the page). */
const scrollParent = (el: HTMLElement): HTMLElement => {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p);
    if (/(auto|scroll)/.test(overflowY) && p.scrollHeight > p.clientHeight)
      return p;
  }
  return document.scrollingElement as HTMLElement;
};

/**
 * Scrolls the learning path to the current lesson when the page opens, so
 * you continue where you stopped without scrolling down.
 */
export const ScrollToCurrent = () => {
  useEffect(() => {
    const target = document.getElementById("current-lesson");
    if (!target) return;
    // only vertically: the path is indented sideways
    const parent = scrollParent(target);
    const box = target.getBoundingClientRect();
    const view =
      parent === document.scrollingElement
        ? { top: 0, height: window.innerHeight }
        : parent.getBoundingClientRect();
    parent.scrollTo({
      top:
        parent.scrollTop + box.top - view.top - (view.height - box.height) / 2,
      behavior: "instant",
    });
  }, []);

  return null;
};
