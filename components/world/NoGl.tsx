"use client";

import { Component, type ReactNode } from "react";

/**
 * Shows `fallback` instead of crashing the page when a 3D view throws, most often because the phone
 * refuses a WebGL context ("Error creating WebGL context"). R3F's own `fallback` only covers browsers with no canvas.
 */
export class NoGl extends Component<
  { fallback: ReactNode; onError?: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: Error) {
    console.warn("3D view failed:", e.message);
    this.props.onError?.();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
