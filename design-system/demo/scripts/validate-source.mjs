import { readFileSync } from 'node:fs';

const tokens = JSON.parse(readFileSync('../portfolio-tokens.json', 'utf8'));
const css = readFileSync('../portfolio-tokens.css', 'utf8');
const theme = readFileSync('../t4h-portfolio-theme.tsx', 'utf8');

const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

check(tokens.layers?.length === 7, 'Expected exactly seven workbook layers');
check(tokens.templates?.length === 3, 'Expected exactly three A/B/C templates');
check(tokens.layers?.map((x) => x.id).join(',') === 'L1,L2,L3,L4,L5,L6,L7', 'Layer IDs/order drifted');
check(tokens.templates?.map((x) => x.id).join(',') === 'A,B,C', 'Template IDs/order drifted');

for (const layer of tokens.layers || []) {
  const suffix = layer.id.slice(1);
  const expected = [
    [`--t4h-l${suffix}`, layer.primary],
    [`--t4h-l${suffix}-dark`, layer.dark],
    [`--t4h-l${suffix}-light`, layer.light],
  ];
  for (const [name, value] of expected) {
    check(css.includes(`${name}: ${value};`), `${name} does not match workbook JSON value ${value}`);
    check(theme.toUpperCase().includes(value.toUpperCase()), `Astryx theme is missing layer value ${value}`);
  }
}

check(theme.includes("import {defineTheme} from '@astryxdesign/core/theme'"), 'Astryx defineTheme import missing');
check(theme.includes("import {neutralTheme} from '@astryxdesign/theme-neutral/built'"), 'Astryx neutralTheme import missing');
check(theme.includes('extends: neutralTheme'), 'Astryx theme must extend neutralTheme');

if (failures.length) {
  console.error('SOURCE VALIDATION FAILED:', failures.join('; '));
  process.exit(1);
}
console.log('SOURCE VALIDATION PASSED: 7 layers, 3 templates, CSS parity, Astryx API imports and palette parity.');
