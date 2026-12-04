// Prints WCAG contrast ratios for the design-system colour pairs.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => { const [r, g, b] = hex(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const c = { ivory: "#F5F4EF", paper: "#FBFAF6", forest: "#29483F", forestHover: "#1F3830", sage: "#A8B5A2", sand: "#D5C7AE", charcoal: "#263D35", muted: "#4F625A", error: "#9B3B2E", focus: "#29483F", brand: "#E8B931", brandHover: "#D4A21C" };
const pairs = [
  ["charcoal", "ivory"], ["charcoal", "paper"], ["muted", "ivory"], ["muted", "paper"], ["forest", "ivory"],
  ["ivory", "forest"], ["ivory", "forestHover"], ["charcoal", "sage"], ["charcoal", "sand"], ["forest", "sand"],
  ["sage", "ivory"], ["sand", "ivory"], ["error", "ivory"], ["ivory", "charcoal"],
  ["charcoal", "brand"], ["charcoal", "brandHover"], ["brand", "ivory"], ["brand", "charcoal"],
];
for (const [fg, bg] of pairs) {
  const r = ratio(c[fg], c[bg]);
  console.log(`${fg.padEnd(12)} on ${bg.padEnd(12)} ${r.toFixed(2)}  ${r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "large/UI only" : "FAIL"}`);
}
