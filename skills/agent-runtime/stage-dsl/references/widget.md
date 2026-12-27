# Interactive and widget field reference

Describes `scene.content` when `scene.type` is `'interactive'`. Derived from the
shared interactive contract and the six `WidgetConfig` variants.

## Interactive content root and discriminator

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `type` | `'interactive'` | yes | Must match `scene.type` |
| `html` | `string` | conditional | Complete HTML document rendered via iframe `srcDoc` |
| `url` | `string` | conditional | Iframe `src` fallback used only when `html` is absent |
| `widgetType` | `WidgetType` | no | Top-level/historical widget discriminator |
| `widgetConfig` | `WidgetConfig` | no | Typed Ultra-mode widget configuration |

- At least one of `html` or `url` must be a string (`""` accepted for historical docs). When both exist, `html` drives `srcDoc`, `url` is fallback only.
- `patch_stage` closes `scene.content` to these five keys. Below `widgetConfig` the runtime validator stays tolerant for historical docs — treat the `WidgetConfig` union below as the authoring contract.
- **Legal `WidgetType` / `widgetConfig.type` values**: `simulation` · `diagram` · `code` · `game` · `visualization3d` · `procedural-skill`.
- Raw JSON Pointers can modify `widgetType` and `widgetConfig.type` independently; keep both discriminators identical whenever both exist.

## `WidgetConfig` variants (`/content/widgetConfig/...`)

### `simulation`

- **Required**: `type: 'simulation'`, `concept: string`, `description: string`, `variables: SimulationVariable[]`.
- **`SimulationVariable`**: required `name`, `label`, `min`, `max`, `default`; optional `unit`, `step`.
- **Optional**: `presets: { name: string, variables: Record<string, number> }[]`.
- **Unchecked semantics**: `min <= default <= max`, `step > 0`, preset keys match declared `variables[].name`.

### `diagram`

- **Required**: `type: 'diagram'`, `diagramType: 'flowchart' | 'mindmap' | 'hierarchy' | 'system'`, `description: string`, `nodes: DiagramNode[]`, `edges: DiagramEdge[]`.
- **`DiagramNode`**: required `id: string`, `label: string`; optional `position: { x: number, y: number }`, `details: string`, `type: 'default' | 'decision' | 'start' | 'end'`.
- **`DiagramEdge`**: required `id: string`, `from: string`, `to: string`; optional `label: string`.
- **Optional**: `revealOrder: string[]` (node ids in reveal sequence).
- **Unchecked semantics**: verify every edge `from`/`to` and `revealOrder` entry exists in `nodes`.

### `code`

- **Required**: `type: 'code'`, `language: 'python' | 'javascript' | 'typescript' | 'java' | 'cpp'`, `description: string`, `starterCode: string`, `testCases: CodeTestCase[]`, `hints: string[]`, `solution: string`.
- **`CodeTestCase`**: required `id: string`, `input: string`, `expected: string`; optional `description: string`, `isHidden: boolean`.
- **Notes**: `solution` and hidden test fields are omitted from `detail:"text"` (use `grep_stage scope:"source"`). Test-case `id` uniqueness and code syntax are not validator-checked.

### `game`

- **Required**: `type: 'game'`, `gameType: 'quiz' | 'puzzle' | 'strategy' | 'card'`, `description: string`, `scoring: { correctPoints: number, speedBonus?: number, comboMultiplier?: number, penalty?: number }`.
- **Optional `questions`** (`GameQuestion[]`): required `id: string`, `question: string`, `type: 'single' | 'multiple'`, `options: string[]`, `correct: number | number[]`; optional `explanation: string`, `points: number`. The schema type does not specify whether `correct` is 0-based, 1-based, or an option id — inspect a working game scene before editing and preserve its convention.
- **Optional `achievements`**: `{ id: string, name: string, description: string, icon: string, condition: string }[]` (`condition` expression grammar is renderer-defined).

### `visualization3d`

- **Required**: `type: 'visualization3d'`, `visualizationType: 'molecular' | 'solar' | 'anatomy' | 'geometry' | 'physics' | 'custom'`, `description: string`, `objects: Visualization3DObject[]`.
- **`Visualization3DObject`**: required `id: string`, `type: 'sphere' | 'box' | 'cylinder' | 'cone' | 'torus' | 'plane' | 'custom'`; optional `name: string`, `position: { x, y, z }`, `rotation: { x, y, z }`, `scale: number | { x, y, z }`, `children: Visualization3DObject[]`, `material: { type: 'basic' | 'lambert' | 'phong' | 'standard' | 'emissive', color?: string, emissive?: string, wireframe?: boolean, transparent?: boolean, opacity?: number }`, `animation: { type: 'orbit' | 'rotate' | 'bounce' | 'pulse', speed?: number, axis?: 'x' | 'y' | 'z' }`.
- **Optional root fields**:
  - `interactions`: `{ type: 'orbit' | 'zoom' | 'pan' | 'slider' | 'button' | 'toggle', target?: string, label?: string, param?: string, min?: number, max?: number, default?: number, step?: number }[]`
  - `camera`: `{ position: { x, y, z }, target: { x, y, z }, fov: number }`
  - `lighting`: ambient, directional, and point light definitions (`color: string`, `intensity: number`, optional `{ x, y, z }`)
  - `presets`: `{ name: string, description?: string, state: Record<string, unknown> }[]`
- **Renderer note**: units, handedness, ranges and `custom` payloads are renderer-defined — inspect the renderer instead of guessing.

### `procedural-skill`

- **Required**: `type: 'procedural-skill'`, `task: string`, `description: string`, `steps: ProceduralSkillStep[]`.
- **`ProceduralSkillStep`**: required `id: string`, `title: string`, `description: string`; optional `tools: string[]`, `successCriteria: string[]`.
- **Optional root fields**: `tools: string[]`, `successCriteria: string[]`.
- **Unchecked semantics**: step `id` uniqueness, step tool membership in root `tools`, and criterion checkability are not enforced by validation.

## HTML branch and `str_replace` rules

`/content/html` is a standalone HTML document rendered through iframe `srcDoc`
(not the slide prose HTML dialect). `patch_stage` stores it verbatim after
structural validation. `read_stage detail:"text"` strips scripts, styles and
tags and collapses whitespace for search only — it is not a sanitizer; iframe
sandbox/CSP policies are not defined by this schema.

### Editing `/content/html` and long strings with `str_replace`

Never rewrite a multi-kilobyte `/content/html` with `op: "set"` for a localized
edit — it wastes tokens and risks silent corruption.

1. Read `detail:"source"` (or locate with `grep_stage scope:"source"`) to get the exact substring in `/content/html`.
2. Patch with a short unique anchor:
   `{ "op": "str_replace", "path": "/content/html", "oldText": "<unique anchor>", "newText": "<replacement>" }`
3. Verify with `read_stage detail:"source"` and `grep_stage` (confirming old text is gone and new text is present).

**`str_replace` constraints**:
- `oldText` must match **exactly once** in the stored string (otherwise it fails; pass `replaceAll: true` for multiple matches).
- `newText: ""` deletes the matched anchor.
- Neither `oldText` nor `newText` may contain a `<… bytes omitted: …>` read-side media placeholder.
- Reserve `op: "set"` on `/content/html` for full-document replacement only.

## Common pitfalls

- `widgetType` and `widgetConfig.type` diverge, or `type` changes without the new variant's required fields.
- Pointer omits `/content` prefix (`/widgetConfig/...` instead of `/content/widgetConfig/...`).
- Rewriting `/content/widgetConfig` whole and dropping historical extension fields instead of patching a leaf.
- Out-of-range simulation `default`, broken diagram edge/reveal ids, or guessed game `correct` indexing.
- Expecting `detail:"text"` to show hidden code tests or `solution` (use `grep_stage scope:"source"`).
- Assuming write acceptance implies renderer validity (the validator is permissive below `widgetConfig`).

## Board companion data (`kind` + `data`)

Board-native pages add two keys to the embedded `widget-config` JSON (mirror in
`content.widgetConfig`; web ignores them). Keep the page's own variables and
`type`/`gameType` working — the board falls back to them without `kind`.

**Default is template-bound:** every interactive page uses one of the five kinds
(with `kind` + `data`); reshape into the closest kind when needed.
Only when the requirement/brief explicitly allows a custom/new interaction
("自由生成新模板", "不受已有模板限制", "custom interaction", or explicitly asks
for simulation/code/PBL/open 3D exploration) is free-template mode active
(`templateMode: "free"`): design freely, omit `kind`, board shows a guide card.

| `kind` | Activity | `data` |
| --- | --- | --- |
| `gap_fill` | word card fills a sentence gap | `{steps:[{pre,suf,ans,why,opts}]}` |
| `classify` | tap card, then its box | `{boxes:[{l}],cards:[{w,b,res}]}`, `b` 0-based |
| `quest` | pick one sentence per step (postcard/letter) | `{steps:[{lb,opts}]}` |
| `order` | order word chunks; optional structure diagram | `{nds:[{i,l}],ord:[ids],steps:[{cm,ans,opts}]}` |
| `hotspot` | tap object, then pick its word | `{objs:[{i,n,d,w,e}],opts}`, `d`: 1 near / 0 far |

Limits: `gap_fill` 2–8 steps, `opts` 2–4, `ans`≤16, `why`≤90; `classify` 2–4
boxes, 2–10 cards, `l`≤14, `res`≤16; `quest` 2–6 steps, 2–3 `opts`≤52, `lb`≤18;
`order` ≤6 nodes (`l`≤10), 2–6 steps, ≤6 chunks≤16, `cm`≤40; `hotspot` 2–6
objects, 2–4 `opts`, `w`/`opts`≤10, `e`≤30, `i` matches the object id. Plain
text only, no HTML/emoji. Teacher points at an object: `widget_setState`
`{ "selectedObject": "<objs[].i>" }`.

## Hard rules

- Keep `scene.type`, `content.type`, `widgetType`, and `widgetConfig.type` consistent.
- Patch leaves (e.g. `/content/widgetConfig/description`) and use `str_replace` on `/content/html` for localized edits; never rewrite whole configs or large HTML strings.
- Author to the full `WidgetConfig` contract even where validation is tolerant.
- Use `grep_stage scope:"source"` for hidden tests, `solution`, ids and widget state; read `detail:"source"` back after every write.
