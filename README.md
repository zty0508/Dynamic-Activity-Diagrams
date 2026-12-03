# Activity Studio

Activity Studio lays out directed UML and SysML activity graphs, lets users adjust the arrangement in a browser, and exports geometry that another renderer can reuse. It is the layout and editing component of a larger process-algebra modeling system. The application uses rectangles, swimlanes, and directed arrows. The upstream system supplies nodes, transitions, and optional semantic data. The scope covers arrangement and editing of that graph. Process-algebra parsing, transition-graph generation, professional UML notation, and reverse translation are handled by other components.

## Run locally

Serve the repository root over HTTP and open [http://localhost:8000/](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The browser loads JavaScript modules and example files using relative URLs. A recent Chrome, Edge, Firefox, or Safari release can run the app. The project uses plain HTML, CSS, and JavaScript with zero runtime dependencies, a static host, and localStorage.

## Edit a diagram

1. The first visit opens **Order fulfillment**. Use **Load Example** to open any of the six original examples or five stress diagrams, **Import JSON** for a file from another tool, or **New Diagram** for a blank diagram.
2. Drag a node to move it within its swimlane. Connected edges follow the node. Drag a swimlane header to reorder lanes with their contents. Drag its right edge to resize it or use the **Inspector** for width, shared height, and lane order. Use **Add Swimlane** to make another lane.
3. Use **Add Node** to choose a label and a lane. Use **Add Edge** and select the source and target, in that order. If you already selected a source node, choose only the target. A node can connect to itself. Press **Esc** to cancel.
4. Click an edge to expose its route handles. Drag a circle to reposition a waypoint. Drag a square to move a segment. **Add Waypoint** inserts a point on the longest segment. Select a circle and choose **Remove Waypoint** or press **Delete**. Select a node or edge and use **Delete** to delete it. Deleting a node also deletes its incident edges.
5. Drag the background to pan. Use the mouse wheel or the zoom controls to zoom. **Fit** brings the diagram and any outlying waypoints into view. **Undo** and **Redo** track edits and explicit layout changes. The Inspector edits labels.
6. **Auto Layout** regenerates coordinates and routes on demand. It asks for confirmation when the current arrangement includes manual edits.
7. Use **Save** to store the working diagram in this browser. **Open** lists local copies by title and save time. Use **Export JSON** to transfer the full diagram to another machine, browser, or renderer.

## Teacher demonstration

1. Choose **Load Example → Regional emergency coordination** and click **Fit**. This is the largest test, with 46 nodes, 8 swimlanes, and 81 directed edges. The Layout Quality panel shows **108 → 2** crossings and **17 → 0** edges through nodes. Zoom in to inspect the parallel response paths, their join at **Combine field status**, and the return from **Authorize recovery** to **Mobilize teams**.
2. Open **Service provisioning and rollback** for a case where routing has a measurable trade-off. Crossings fall from **60 to 0** and edges through nodes from **8 to 0**, while route length and bend count rise. Open **Laboratory sample triage** to see how a graph with one baseline crossing can still have 14 edge–node intersections.
3. Open **Payment dispute and recovery**. Drag a node, select an edge, add or drag a waypoint, and click **Save**. Switch to another example, then use **Open** to restore the saved copy. Check the node and waypoint before and after. The comparison column changes to **Current** after editing.
4. Compare all five fixtures and reproduce the timings with `npm run metrics -- --stress`. The benchmark counts every intersected edge–node pair. The in-app panel counts each obstructed edge once.

## Smart initial placement

- **Graph layering.** The first candidate uses iterative directed DFS from entry nodes and treats DFS back edges and self-loops as feedback. For cyclic graphs within the search budget, a second candidate orders edges by progress from the nearest entry. It accepts each edge unless it would close a cycle in the accepted graph. Both candidates assign longest-path ranks to the resulting forward graph, placing joins and merges below their forward predecessors. Independent branches can share a rank and disconnected components occupy separate vertical blocks.
- **Swimlane optimization.** Connections between lanes form a weighted adjacency graph. The span search considers every permutation up to five lanes and uses seeded pair swaps for larger sets. Promising orders and the input order are evaluated with their own node ordering and routing. When crossings remain, the engine can try up to three additional orders formed by swapping neighboring lanes near the best arrangement. Each lane is sized from its widest row, all lanes have aligned bounds, and node membership stays fixed.
- **Crossing reduction.** Long edges contribute temporary vertices on intermediate ranks. Eight alternating barycenter sweeps reorder vertices within their lane and rank by the positions of neighbors above and below. The best sweep is selected using adjacent-rank inversions and span. Actual node positions use the resulting constrained order.
- **Routing.** Each edge gets spaced ports along the source and target. The router checks orthogonal candidates in row gaps, along lane gutters, and around the perimeter. Precomputed segment and route bounds let it skip disjoint candidates during crossing and shared-run checks. It reroutes edges in several passes to favor fewer crossings and shared runs. Feedback edges favor paths around the main flow while retaining their original source and target.
- **Final scoring.** The engine evaluates routed configurations lexicographically by overlapping node pairs, obstructed edges, crossings, then edge length plus a bend penalty. Candidate counts and refinement passes are bounded for larger graphs.

### Measured comparison

The naive baseline uses the DFS-based ranks, input lane and within-rank node order, center ports, and simple midpoint routes. A crossing is a proper transverse intersection between two routes. Shared runs, endpoint contacts, and tangencies are excluded. Overlaps count node pairs with intersecting interiors. Edge–node intersections count each distinct edge and unrelated node pair. The panel's **Edges through nodes** metric counts each obstructed edge once. Length is the sum of Euclidean segment lengths in diagram units, rounded for display. Bends count direction changes after compacting redundant points.

The following results were generated with `npm run metrics`. Each cell shows naive → smart.

| Example | Crossings | Overlaps | Obstructed edges | Length | Bends |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Travel request](examples/sequence.json) | 0 → 0 | 0 → 0 | 0 → 0 | 180 → 180 | 0 → 0 |
| [Access decision](examples/branch.json) | 0 → 0 | 0 → 0 | 0 → 0 | 1,140 → 709 | 12 → 8 |
| [Content release](examples/parallel.json) | 1 → 0 | 0 → 0 | 0 → 0 | 2,100 → 1,273 | 14 → 8 |
| [Document review](examples/loop.json) | 0 → 0 | 0 → 0 | 0 → 0 | 1,264 → 1,261 | 14 → 16 |
| [Order fulfillment](examples/fulfillment.json) | 0 → 0 | 0 → 0 | 0 → 0 | 2,192 → 1,764 | 12 → 16 |
| [Incident response](examples/incident.json) | 3 → 0 | 0 → 0 | 0 → 0 | 5,388 → 4,022 | 22 → 28 |

The fulfillment input puts Warehouse between Customer and Order operations. The smart layout moves Order operations next to Customer and reduces total edge length by about 20%. The incident example combines an unfavorable lane order, a decision, parallel branches, a retry loop, and a disconnected node. Its total edge length falls by about 25%. The comparison panel updates after manual edits. When graph structure changes, it clears the previous baseline until the next Auto Layout run.

### Stress-test results

The five fixtures were fixed before benchmarking. Their input lane orders separate lanes that exchange work, and their node arrays scramble execution stages and reverse some within-stage orders. Each graph has decisions, parallel branches, a join, feedback cycles, and cross-lane dependencies. The largest also has a self-loop and an independent radio-check component.

Every metric cell shows **naive → previous smart → revised smart**. The previous smart layout is the implementation at commit `56b2c1e`. Counts come from the full routed geometry. Length is rounded to diagram units.

| Fixture | Nodes / lanes / edges | Edge crossings | Node overlaps | Edge–node pairs | Edge length | Bends | Median layout time (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Laboratory sample triage](examples/stress/lab-sample.json) | 18 / 3 / 24 | 1 → 0 → 0 | 0 → 0 → 0 | 14 → 0 → 0 | 6,440 → 6,806 → 6,806 | 28 → 52 → 52 | 0.19 → 260.50 → 53.34 |
| [Cargo diversion and clearance](examples/stress/cargo-diversion.json) | 24 / 4 / 36 | 39 → 0 → 0 | 0 → 0 → 0 | 25 → 0 → 0 | 22,229 → 24,285 → 24,285 | 72 → 112 → 112 | 0.33 → 731.33 → 201.73 |
| [Payment dispute and recovery](examples/stress/payment-recovery.json) | 32 / 5 / 52 | 77 → 0 → 0 | 0 → 0 → 0 | 15 → 0 → 0 | 26,997 → 26,032 → 20,510 | 86 → 150 → 110 | 0.31 → 1,534.61 → 359.39 |
| [Service provisioning and rollback](examples/stress/service-provisioning.json) | 40 / 6 / 70 | 60 → 3 → 0 | 0 → 0 → 0 | 21 → 0 → 0 | 28,758 → 40,086 → 36,914 | 98 → 189 → 187 | 0.39 → 2,330.36 → 693.69 |
| [Regional emergency coordination](examples/stress/emergency-coordination.json) | 46 / 8 / 81 | 108 → 6 → 2 | 0 → 0 → 0 | 32 → 0 → 0 | 56,822 → 52,192 → 35,893 | 120 → 213 → 184 | 0.51 → 3,272.62 → 939.31 |

The revised smart layout reduced crossings and edge–node intersections on every graph versus naive placement. Two crossings remain in the emergency graph. Overlaps were already zero. Revised smart routing used more bends on all five graphs and increased edge length on laboratory, cargo, and service provisioning. The laboratory and cargo graphs retained the previous smart scores with shorter runtime. Naive placement was faster in every case.

Timing used Node.js 20.19.5 on macOS arm64. Each fixture and variant ran once to warm up, then five times in an interleaved order. The table reports median wall-clock time. Timing covers the full layout call, including candidate scoring and baseline computation inside the smart calls. File parsing, drawing, and the separate reporting pass are excluded.

To reproduce the three-way comparison, extract the original engine and run both versions against the current fixtures.

```sh
prior_layout=$(mktemp -d)
git archive 56b2c1e src package.json | tar -xf - -C "$prior_layout"
npm run metrics -- --stress --previous "$prior_layout/src/layout.js"
```

## JSON integration

### Graph input

The version 1 object requires ordered `lanes`, `nodes`, and `edges` arrays. Each entity has a unique nonempty string `id` within its array. A node's `laneId` identifies an existing swimlane. An edge's `source` and `target` identify existing nodes. Parallel edges and self-loops are supported. `version` defaults to `1` and `title` defaults to `"Untitled diagram"`.

```json
{
  "version": 1,
  "title": "Request review",
  "lanes": [
    { "id": "author", "label": "Author" },
    { "id": "reviewer", "label": "Reviewer" }
  ],
  "nodes": [
    { "id": "draft", "label": "Draft request", "laneId": "author", "type": "action" },
    { "id": "check", "label": "Review request", "laneId": "reviewer", "type": "decision" }
  ],
  "edges": [
    { "id": "submit", "source": "draft", "target": "check", "metadata": { "event": "submit" } }
  ],
  "metadata": { "processId": "request-review" }
}
```

Optional `label` values must be strings. Node `width` and `height` are optional positive dimensions for layout. Optional lane dimensions act as minimum size hints on graph-only input. `type`, `metadata`, and other JSON attributes on the diagram, lanes, nodes, and edges are preserved by layout, editing, and export. Use a `metadata` object for integration-specific attributes.

### Arranged output

[See the edited fulfillment export](examples/saved/edited-order.json) for a full file. Geometry is expressed as absolute diagram coordinates, with the origin at the upper left and positive y pointing down.

| Location | Geometry and meaning |
| --- | --- |
| `layout` | Indicates a complete arrangement. Requires positive `width` and `height`. Optional `manual` marks an edited arrangement. Optional `baseline` contains `crossings`, `overlaps`, `obstructions`, `length`, and `bends` from the automatic layout run. |
| Lane | `x`, `y`, `width`, `height` describe the outer rectangle including the 44-unit header. Array order is left to right, with aligned tops and heights. |
| Node | `x`, `y`, `width`, `height` describe the node rectangle within the body of its lane. Node and lane dimensions are positive. |
| Edge | `route` is an array of at least two finite `{ "x": number, "y": number }` points in source-to-target order. The first and last points are attachments, and intermediate points are waypoints. Draw the arrow toward the last point. Manual routes can extend beyond the nominal bounds. |

For a graph-only input, omit `layout`, all node and lane `x` and `y` values, and all edge `route` arrays. To provide saved geometry, include all of those fields together. The importer reports malformed JSON, unsupported versions, duplicate IDs, missing references, partial layouts, and node or lane bounds violations.

## Saving and restoring

Saving keeps graph topology, lane order and dimensions, node positions and dimensions, all route points, labels, and semantic metadata. Multiple diagrams can be saved by using **New Diagram**, **Load Example**, or **Import JSON** before saving. Repeated saves of an open local copy update that copy. Reloading the app opens the most recently saved copy. The view fits the restored geometry to the current screen.

Local saves live in the current browser profile and origin. A complete JSON import and a local reopen both use the stored geometry directly. Automatic layout runs on graph-only import, example load, and explicit **Auto Layout**. Editing and reopening do not invoke the layout engine. Viewport pan and zoom and the undo history belong to the current session.

## Code and tests

| Area | Files |
| --- | --- |
| Validation and geometry conventions | `src/model.js`, `src/geometry.js` |
| Layering, lane and node ordering, placement, routing, metrics | `src/layers.js`, `src/layout.js`, `src/routing.js`, `src/metrics.js` |
| Editor operations and history | `src/editor.js` |
| Browser UI and SVG rendering | `index.html`, `src/app.js`, `src/render.js`, `src/style.css` |
| Local saves and JSON I/O | `src/persistence.js` |
| Stress fixtures and benchmark | `examples/stress/`, `tests/report.mjs` |

With Node.js 20 or later, run the tests and reproduce the metrics.

```sh
npm test
npm run metrics
```

**Executed results.** Node.js 20 ran 29 tests, with 29 passing and zero failures. The suite checks topology and edge directions, swimlane containment, cycle handling, deterministic layouts, crossing and intersection counts, and editing and persistence. It exercises every stress graph and verifies exact restoration of manually edited stress geometry from local storage and JSON.

Headless Chrome loaded all five stress diagrams through the existing menu under the GitHub Pages-style repository subpath. The browser checks exercised editing, undo and redo, JSON export and import, and mobile sizing. A manually moved node and adjusted route in **Payment dispute and recovery** retained exactly the same coordinates after **Save**, **Open**, and browser reload.

## GitHub Pages

1. Commit the files and push them to the repository's `main` branch.
2. Open the repository's [Pages settings](https://github.com/zty0508/activity-diagram-layout/settings/pages). Choose **Deploy from a branch**, select **main** and **/(root)**, and click **Save**. [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. Wait for GitHub's Pages deployment to succeed. Open the published [Activity Studio](https://zty0508.github.io/activity-diagram-layout/) URL. For a fork, GitHub Pages uses the fork owner's hostname and repository path.

The root `index.html` is the entry point, `.nojekyll` serves the files as-is, and the relative paths work at project subpaths. GitHub Pages can deploy the source directly without a separate build workflow.

## Known limitations

- Placement and routing use bounded heuristics. The additional lane and cycle searches are capped at 100 edges. Dense graphs can retain crossings, overlapping runs, and detours. Shared edge runs are penalized during routing and excluded from the crossing count.
- Feedback classification follows graph structure. In graphs with shortcuts or nested cycles, the chosen feedback edges can differ from the activities a modeler expects to read as retries. The source, target, and swimlane membership remain the same.
- Vertical alignment describes graph execution ranks. Fork, join, decision, and action types retain their semantic tags and share the same rectangular rendering.
- Manual routes and node positions can introduce overlaps and crossings. This gives users direct control over the geometry. Node moves remain constrained to their assigned lanes.
- Browser storage is local to a profile and site origin. Export JSON for backups or transfer. The editor supports one diagram at a time and has no real-time collaboration.
