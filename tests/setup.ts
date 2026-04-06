/**
 * Global test setup — runs before each test file.
 * Provides localStorage stub and clears state between runs.
 */

// happy-dom provides window/localStorage automatically.
// Zustand stores are singletons; reset image/chat state before each suite
// by calling setState directly in the test files' beforeEach hooks.
