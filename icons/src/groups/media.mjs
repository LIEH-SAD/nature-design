import { circle, line, poly, rrect } from '../grid.mjs';

export const group = {
  name: '影音',
  slug: 'media',
  icons: [
    {
      name: 'camera',
      cn: '相机',
      draw: () => [
        `<path d="${rrect(3, 7, 18, 13, 3)}"/>`,
        `<path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4A1.5 1.5 0 0 1 15.5 5.5V7"/>`,
        `<path d="${circle(12, 13.5, 3.2)}"/>`,
        `<path d="${line(17, 10.2, 18, 10.2)}"/>`
      ]
    }
  ]
};
