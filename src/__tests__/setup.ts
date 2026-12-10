/// <reference types="vitest/jsdom" />

// Node's native localStorage can shadow the browser storage provided by jsdom.
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  enumerable: true,
  writable: true,
  value: jsdom.window.localStorage,
})
