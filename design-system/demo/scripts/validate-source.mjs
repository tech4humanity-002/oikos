import { readFileSync } from 'node:fs';

const tokens = JSON.parse(readFileSync('../portfolio-tokens.json', 'utf8'));
const css = readFileSync('../portfolio-tokens.css', 'utf8');
const theme = readFileSync('../t4h-portfolio-theme.tsx', 'utf8');

const fail = (message) => {
  console.error('SOURCE VALIDATION FAILED:', message);
  process.exitCode = 1;
};

if (tokens.layers?.length !== 7) fail('Expected exactly seven workbook layers');
if (tokens.templates?.length !== 3) fail('Expected exactly three A/B/C templates');
if (tokens.layers?.map((x) => x.id).join(',') !== 'L1,L2,L3,L4,L5,L6,L7') fail('Layer IDs/order drifted');
if (tokens.templates?.map((x) => x.id).join(',') !== 'A,B,C') fail('Template IDs/order drifted');

for (const layer of tokens.layers || []) {
  const cssVars = [
    [`--t4h-l${layer.id.slice(1)}`, layer.primary],
    [`--t4h-l${layer.id.slice(1)}-dark`, layer.dark],
    [`--t4h-l${layer.id.slice(1)}-light`, layer.light],
  ];
  for (const [name, value] of cssVars) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const found = css.match(new RegExp(`\\${escaped}:\\s*(#[0-9A-Fa-f]{6})\\s*;`));
    if (!found || found[1].toUpperCase() !== value.toUpperCase()) {
      fail(`${name} does not match workbook-derived JSON value ${value}`);
    }
  }
  for (const value of [layer.primary, layer.dark, layer.light]) {
    if (!theme.toUpperCase().includes(value.toUpperCase())) fail(`Astryx theme is missing layer value ${value}`);
  }
}

if (!theme.includes("import {defineTheme} from '@astryxdesign/core/theme'")) fail('Astryx defineTheme import missing');
if (!theme.includes("import {neutralTheme} from '@astryxdesign/theme-neutral'")) fail('Astryx neutralTheme import missing');
if (!theme.includes('extends: neutralTheme')) fail('Astryx theme must extend neutralTheme');
if (process.exitCode) process.exit(process.exitCode);
console.log('SOURCE VALIDATION PASSED: 7 layers, 3 templates, CSS parity, Astryx API imports and palette parity.');
