import { readdirSync, readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { naiveLayout, optimizeLayout } from '../src/layout.js';
import { measure } from '../src/metrics.js';
import { parseDiagram } from '../src/model.js';

const { values } = parseArgs({
  options: {
    runs: { type: 'string', default: '5' },
    stress: { type: 'boolean' },
    previous: { type: 'string' },
  },
});
const runs = Number(values.runs);
if (!Number.isInteger(runs) || runs < 1 || runs % 2 === 0) throw new Error('--runs must be a positive odd number.');

const variants = [{ name: 'naive', layout: naiveLayout }];
if (values.previous) {
  const previous = await import(pathToFileURL(resolve(values.previous)).href);
  variants.push({ name: 'previous', layout: (input) => previous.optimizeLayout(input).diagram });
}
variants.push({ name: 'smart', layout: (input) => optimizeLayout(input).diagram });

const examples = new URL('../examples/', import.meta.url);
const stress = new URL('stress/', examples);
const directories = values.stress ? [stress] : [examples, stress];
const rows = [];
for (const directory of directories) {
  for (const file of readdirSync(directory).filter((entry) => entry.endsWith('.json'))) {
    const input = parseDiagram(readFileSync(new URL(file, directory), 'utf8'));
    const samples = variants.map(({ layout }) => ({ diagram: layout(input), times: [] }));
    for (let run = 0; run < runs; run++) {
      for (const [index, { layout }] of variants.entries()) {
        const start = performance.now();
        layout(input);
        samples[index].times.push(performance.now() - start);
      }
    }
    const measures = samples.map(({ diagram }) => measure(diagram, { countIntersections: true }));
    const row = { Example: file.replace('.json', ''), Nodes: input.nodes.length, Lanes: input.lanes.length, Edges: input.edges.length };
    for (const key of ['crossings', 'overlaps', 'intersections', 'obstructions', 'length', 'bends']) {
      row[key] = measures.map((metrics) => Math.round(metrics[key])).join(' → ');
    }
    row['ms (median)'] = samples.map(({ times }) => times.sort((a, b) => a - b)[Math.floor(runs / 2)].toFixed(2)).join(' → ');
    rows.push(row);
  }
}
console.log(variants.map(({ name }) => name).join(' → ') + ` (${runs} timed runs per variant after one warm-up)`);
console.table(rows);
