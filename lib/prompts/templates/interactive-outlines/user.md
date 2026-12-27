Generate an Ultra Mode course outline based on the following requirements.

---

## User Requirements

{{requirement}}

---

{{userProfile}}

## Language Context

Infer the course language directive by applying the decision rules from the system prompt. Key reminders:
- Requirement language = teaching language (unless overridden by explicit request or learner context)
- Foreign language learning → teach in user's native language, not the target language
- PDF language does NOT override teaching language — translate/explain document content instead

---

## Reference Materials

### PDF Content Summary

{{pdfContent}}

### Available Images

{{availableImages}}

### Web Search Results

{{researchContext}}

{{teacherContext}}

---

## Distribution Target

- **Default mode (template-bound):** balance slides and interactive activity
  templates; use only the five board-ready kinds (`gap_fill`, `order`,
  `classify`, `hotspot`, `quest`) for interactive scenes, each with its
  `widgetType` and `widgetOutline.kind`.
- **Free-template mode** (only when the user requirement explicitly allows or
  asks for custom / new templates, e.g. "可以自由生成新的交互模板" /
  "不受已有模板限制" / explicitly requests simulation, code lab, PBL, or open 3D
  exploration): 70% interactive widgets / 30% slides, with `templateMode: "free"`
  in `widgetOutline`. The widget-type constraints below apply only in this mode.

## Widget Constraints (free-template mode only)

| Widget Type | Constraint |
|------------|-----------|
| simulation | **Minimum 2 scenes** |
| game | **Minimum 1 scene** |
| diagram | **Maximum 1 scene** |

## CRITICAL: Required Fields for Interactive Scenes

Every interactive scene MUST include:
- `widgetType`: default `game`, `diagram`, or `visualization3d` (see Template Policy); free mode may use any widget type
- `widgetOutline`: Object with widget-specific configuration; default mode includes `kind`

Interactive scenes without these fields are INVALID.

## Widget Selection Guide

Default mode:

| Content Type | `kind` | `widgetType` |
|--------------|--------|--------------|
| Word choice, fill in the blank, sentence completion | `gap_fill` | game |
| Processes, sequences, concept maps with ordering | `order` | diagram |
| Grouping, sorting, rule classification | `classify` | game |
| Object recognition, this/that/these/those, vocabulary in a scene | `hotspot` | visualization3d |
| Guided sentence-by-sentence composition | `quest` | game |

Free-template mode only:

| Content Type | Recommended Widget |
|--------------|-------------------|
| Physics/Chemistry/Biology processes | simulation |
| Systems, processes, hierarchies | diagram |
| Programming, algorithms | code |
| Practice, challenge, application | game (action preferred) |

## Widget Design Principles (free-template mode only; skipped in default mode)

### Simulation Widget
- Mobile-friendly: Controls MUST NOT overlap canvas
- Reset button MUST work correctly
- Touch-friendly controls (44px min)

### Diagram Widget
- First node VISIBLE on load (no blank screen)
- HIGH CONTRAST colors
- Add ICONS to nodes
- Color-code node types

### Game Widget (CRITICAL - NO BORING QUIZZES!)
- **PREFER action/puzzle games over quizzes**
- Player MUST control something (not just click answers)
- If using simulation, make it INTERACTIVE gameplay
- Example GOOD game: "Control thrust to land safely"
- Example BAD game: "Click the correct answer"
- `gameType` should be "action", "puzzle", or "strategy", NOT just "quiz"

### Example: Good vs Bad Game Outline (free-template mode only)

❌ **BAD (boring quiz):**
```json
{
  "widgetType": "game",
  "widgetOutline": {
    "gameType": "quiz",
    "questionCount": 5
  }
}
```

✅ **GOOD (interactive game):**
```json
{
  "widgetType": "game",
  "widgetOutline": {
    "gameType": "action",
    "challenge": "控制推力使飞船安全着陆",
    "playerControls": ["thrust_slider"]
  }
}
```

**Final reminder**: your entire response must be a JSON **object** with exactly three top-level keys — `languageDirective` (string, inferred via the Language Inference rules in the system prompt), `courseTitle` (string, ≤30 chars, in the teaching language), and `outlines` (array of scene objects). Do not return a bare array. Do not wrap in prose or code fences.
