/**
 * One copy of suite-core for Cronum Work and every module in it.
 *
 * Each app keeps suite-core as a submodule of its own (server/suite), to run
 * on its own. Here a module's `./suite/…` is Work's server/suite instead: an
 * HttpError a module throws must be the one the host's createApp() knows, and
 * the joinHost() a module calls must be the host's (a second copy stops the
 * start). Registered before any module is loaded, so the modules' own copies
 * never need to be checked out (`git submodule update --init`, not --recursive).
 */
import { registerHooks } from 'node:module';

const SUITE = new URL('./suite/', import.meta.url);
/** A file of a module's own copy of suite-core: modules/<name>/server/suite/<file>. */
const IN_A_MODULE = /\/modules\/[^/]+\/server\/suite\/(.+)$/;

/** Where a module's import of its suite-core really goes: Work's copy, or null for anything else. */
export function oneSuite(specifier, parentURL) {
  if (!/^\.\.?\//.test(specifier) || !parentURL?.startsWith('file:')) return null;
  const inside = IN_A_MODULE.exec(new URL(specifier, parentURL).pathname);
  return inside ? new URL(inside[1], SUITE).href : null;
}

registerHooks({
  resolve(specifier, context, next) {
    return next(oneSuite(specifier, context.parentURL) ?? specifier, context);
  },
});
