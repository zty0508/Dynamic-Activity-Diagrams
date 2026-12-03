import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { optimizeLayout } from '../src/layout.js';
import { measure } from '../src/metrics.js';
import { parseDiagram } from '../src/model.js';
import { segmentHitsBox } from '../src/geometry.js';

const otherRoot = process.argv[2];
if (!otherRoot) throw new Error('Usage: node tests/compare-versions.mjs OTHER_REPO_PATH');

const context = vm.createContext({});
for (const file of ['layout.js', 'router.js']) {
  vm.runInContext(readFileSync(resolve(otherRoot, 'web', file), 'utf8'), context, { filename: file });
}

const adaptInput = (input) => ({
  lanes: input.lanes.map((lane, order) => ({ ...lane, name: lane.label, order })),
  nodes: input.nodes.map((node) => ({ ...node, lane: node.laneId })),
  edges: input.edges.map((edge) => ({ ...edge, from: edge.source, to: edge.target })),
});

function layoutOther(input) {
  context.graph = adaptInput(input);
  const diagram = vm.runInContext('computeSmartLayout(graph)', context);
  context.diagram = diagram;
  const { plans } = vm.runInContext('computeSchematicRoutes(diagram)', context);
  return {
    nodes: diagram.nodes,
    lanes: diagram.lanes,
    edges: plans.map(({ edge, pts }) => ({ ...edge, route: pts })),
  };
}

function summarize(diagram, input) {
  const nodeIds = diagram.nodes.map(({ id }) => id).sort();
  const expectedNodeIds = input.nodes.map(({ id }) => id).sort();
  const edgeTriples = diagram.edges.map(({ id, source, target }) => `${id}:${source}:${target}`).sort();
  const expectedTriples = input.edges.map(({ id, source, target }) => `${id}:${source}:${target}`).sort();
  const lanes = new Map(diagram.lanes.map((lane) => [lane.id, lane]));
  const expectedLanes = new Map(input.nodes.map((node) => [node.id, node.laneId]));
  const topologyPreserved = JSON.stringify(nodeIds) === JSON.stringify(expectedNodeIds) &&
    JSON.stringify(edgeTriples) === JSON.stringify(expectedTriples) &&
    diagram.nodes.length === input.nodes.length && diagram.edges.length === input.edges.length &&
    diagram.nodes.every((node) => lanes.has(node.laneId) && expectedLanes.get(node.id) === node.laneId);
  const orthogonal = diagram.edges.every(({ route }) => route?.length >= 2 && route.slice(1).every((p, i) =>
    p.x === route[i].x || p.y === route[i].y));
  const metrics = measure(diagram, { countIntersections: true });
  const selfLoop = diagram.edges.find((edge) => edge.source === edge.target);
  const selfLoopNode = diagram.nodes.find((node) => node.id === selfLoop?.source);
  const selfLoopThroughOwnNode = selfLoop ? selfLoop.route.slice(1).some((point, i) =>
    segmentHitsBox(selfLoop.route[i], point, selfLoopNode)) : null;
  return { topologyPreserved, orthogonal, selfLoopThroughOwnNode, ...metrics };
}

for (const name of ['branch', 'loop', 'parallel']) {
  const input = parseDiagram(readFileSync(new URL(`../examples/${name}.json`, import.meta.url), 'utf8'));
  const variants = [
    ['A', () => optimizeLayout(input).diagram],
    ['B-web', () => layoutOther(input)],
  ];
  const results = {};
  for (const [label, run] of variants) {
    run();
    const times = [];
    let diagram;
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      diagram = run();
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    results[label] = { ...summarize(diagram, input), medianMs: Number(times[2].toFixed(3)) };
    if (name === 'loop') {
      results[label].selfLoopRoute = diagram.edges.find((edge) => edge.source === edge.target)?.route;
    }
  }
  console.log(JSON.stringify({ case: name, input: { nodes: input.nodes.length, edges: input.edges.length }, results }));
}
