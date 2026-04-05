/**
 * Bridges the React 19 JSX namespace change.
 * React 19 moved JSX types into the react/jsx-runtime module.
 */
import type { JSX as ReactJSX } from 'react';

declare global {
  namespace JSX {
    interface Element extends ReactJSX.Element {}
    interface IntrinsicElements extends ReactJSX.IntrinsicElements {}
  }
}
