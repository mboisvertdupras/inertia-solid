/**
 * Every adapter behaviour is a stub that throws, so a conformance test that
 * reaches one fails loudly instead of silently passing against nothing.
 */
export function notImplemented(name: string): never {
  throw new Error(`not implemented: ${name}`)
}
