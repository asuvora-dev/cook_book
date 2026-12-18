// iPhone screen sizes (portrait, CSS px) for iOS launch screens.
// iOS only shows a launch image whose media query matches the phone exactly.
export const DEVICES = [
  { w: 320, h: 568, r: 2 },  // SE (1st gen)
  { w: 375, h: 667, r: 2 },  // SE 2/3, 8
  { w: 414, h: 736, r: 3 },  // 8 Plus
  { w: 375, h: 812, r: 3 },  // X, XS, 11 Pro, 12/13 mini
  { w: 414, h: 896, r: 2 },  // XR, 11
  { w: 414, h: 896, r: 3 },  // XS Max, 11 Pro Max
  { w: 390, h: 844, r: 3 },  // 12, 13, 14, 16e
  { w: 428, h: 926, r: 3 },  // 12/13 Pro Max, 14 Plus
  { w: 393, h: 852, r: 3 },  // 14 Pro, 15, 15 Pro, 16
  { w: 430, h: 932, r: 3 },  // 14 Pro Max, 15 Plus/Pro Max, 16 Plus
  { w: 402, h: 874, r: 3 },  // 16 Pro, 17, 17 Pro
  { w: 440, h: 956, r: 3 },  // 16 Pro Max, 17 Pro Max
  { w: 420, h: 912, r: 3 },  // Air
];
export const splashName = (d) => `splash-${d.w * d.r}x${d.h * d.r}.png`;
