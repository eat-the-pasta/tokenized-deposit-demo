// Click handlers are injected by main.js through bindHandlers(), so that the
// views do not depend on the modules that call them.
export const handlers = {};

export function bindHandlers(bound) {
  Object.assign(handlers, bound);
}
