import { nodeResolve } from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import { terser } from 'rollup-plugin-terser';
import polyfillNode from 'rollup-plugin-polyfill-node';

const production = !process.env.ROLLUP_WATCH;

export default [
  {
    input: 'src/index.js',
    output: [
      {
        file: 'dist/deathvnc.js',
        format: 'umd',
        name: 'DeathVNC',
        sourcemap: true,
        exports: 'named'
      },
      {
        file: 'dist/deathvnc.esm.js',
        format: 'esm',
        sourcemap: true
      }
    ],
    plugins: [
      polyfillNode(),
      nodeResolve({
        browser: true,
        preferBuiltins: false
      }),
      commonjs(),
      production && terser()
    ],
    onwarn: (warning, defaultHandler) => {
      if (warning.code === 'PLUGIN_WARNING') {
        return;
      }
      defaultHandler(warning);
    }
  },
  {
    input: 'src/index.js',
    output: {
      file: 'dist/deathvnc.min.js',
      format: 'iife',
      name: 'DeathVNC',
      sourcemap: true,
      plugins: [terser()]
    },
    plugins: [
      polyfillNode(),
      nodeResolve({
        browser: true,
        preferBuiltins: false
      }),
      commonjs(),
      terser()
    ]
  }
];
