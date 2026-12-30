import { registerHooks } from 'node:module';
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'three')
      return { shortCircuit: true, url: new URL('../dist/vendor/three.module.js', import.meta.url).href };
    return next(spec, ctx);
  },
});
