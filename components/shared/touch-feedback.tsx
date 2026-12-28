"use client";

import { useEffect } from "react";

const controls = [
  "a[href]",
  "button",
  "input",
  "textarea",
  "select",
  "label",
  "summary",
  '[role="button"]',
  '[role="option"]',
  '[role="menuitem"]',
  '[data-slot="drawer-overlay"]',
  '[data-slot="select-scroll-up-button"]',
  '[data-slot="select-scroll-down-button"]',
].join(",");

export function TouchFeedback() {
  useEffect(() => {
    let pressed: Element | null = null;
    let pointerId: number | undefined;

    function clear() {
      pressed?.removeAttribute("data-touch-pressed");
      pressed = null;
      pointerId = undefined;
    }

    function press(event: PointerEvent) {
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
      clear();
      if (!event.isPrimary || !(event.target instanceof Element)) return;

      const control = event.target.closest(controls);
      if (
        !control ||
        control.matches(':disabled, [aria-disabled="true"], [data-disabled]') ||
        (control instanceof HTMLLabelElement &&
          control.control?.matches(":disabled"))
      )
        return;

      pressed = control.matches('input[type="checkbox"]')
        ? (control.closest("label") ?? control)
        : control;
      pointerId = event.pointerId;
      pressed.setAttribute("data-touch-pressed", "");
    }

    function release(event: PointerEvent) {
      if (event.pointerId === pointerId) clear();
    }

    // Capture also covers portalled drawers and options that stop propagation.
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    document.addEventListener("pointerdown", press, options);
    document.addEventListener("pointerup", release, options);
    document.addEventListener("pointercancel", release, options);
    window.addEventListener("blur", clear, { signal: controller.signal });
    return () => {
      controller.abort();
      clear();
    };
  }, []);

  return null;
}
