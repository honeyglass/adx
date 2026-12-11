/**
 * The site's theme: VitePress's default theme without its font Inter, with adx's colors.
 *
 * default: the default theme; style.css sets the colors of brand/ and the system's font.
 *
 * `vitepress/theme` bundles Inter as 16 woff2 files and preloads one; this entry leaves them out,
 * so the site loads no font file.
 */
import DefaultTheme from 'vitepress/theme-without-fonts';
import './style.css';

export default DefaultTheme;
