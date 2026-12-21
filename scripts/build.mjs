// Builds dist/ from src/. Run with: npm run build
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const year = new Date().getFullYear();

const banner = `/* Easy Scroll Dots ${pkg.version} --- https://github.com/Superhands89/EasyScrollDots
* Quickly add anchor points throughout your web page/application and have navigational dots automatically appear
* in a fixed position on the side of the page. This allows the user to click to scroll though sections of the page,
* and it updates as they scroll.
*
* By Superhands89 2019-${year} --- https://github.com/Superhands89/
*
* GPLv3 Licence for open source use only
* or purchase a Single Commercial License at https://gum.co/TdtEX
* or purchase an Extended Commercial License at https://gum.co/NGfmlw
*/`;

const common = {
    bundle: true,
    target: ['es2017', 'chrome61', 'firefox60', 'safari12', 'edge79'],
    banner: { js: banner, css: banner },
    legalComments: 'none',
    logLevel: 'info'
};

mkdirSync('dist', { recursive: true });

await Promise.all([
    // <script> tag builds: expose window.easyScrollDots
    build({ ...common, entryPoints: ['src/browser.js'], format: 'iife', outfile: 'dist/easyScrollDots.js' }),
    build({ ...common, entryPoints: ['src/browser.js'], format: 'iife', minify: true, outfile: 'dist/easyScrollDots.min.js' }),
    // bundlers and Node: import / require
    build({ ...common, entryPoints: ['src/easyScrollDots.js'], format: 'esm', outfile: 'dist/easyScrollDots.esm.js' }),
    build({ ...common, entryPoints: ['src/easyScrollDots.js'], format: 'cjs', outfile: 'dist/easyScrollDots.cjs' }),
    // styles
    build({ ...common, entryPoints: ['src/easyScrollDots.css'], bundle: false, outfile: 'dist/easyScrollDots.css' }),
    build({ ...common, entryPoints: ['src/easyScrollDots.css'], bundle: false, minify: true, outfile: 'dist/easyScrollDots.min.css' })
]);

copyFileSync('src/easyScrollDots.d.ts', 'dist/easyScrollDots.d.ts');
