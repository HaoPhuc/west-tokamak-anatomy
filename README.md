# WEST Tokamak · Phase 2

A study model of WEST at CEA Cadarache, France. The page is made by `npm run build`: open `dist/index.html`, or `dist/WEST.html`, which holds the same viewer in one portable file. Neither needs an account, a server or a network.

The viewer comes from [fusion-anatomy-frame](https://github.com/HaoPhuc/fusion-anatomy-frame), the same for every machine. It has Colour, Greyscale, Blueprint and Hologram. Choose an appearance from the cube menu. It is remembered locally and included in copied links. A link’s theme takes precedence over the stored choice. The material key is under Settings. Start with the assembled machine. **Cutaway** opens the front. **Run guide** follows the heat path. **Divertor example** jumps directly to a plasma-facing unit. **Lawson** shows the ignition line and four other machines. WEST has no point there, because no source opened here gives its triple product. **Install** lists the drawn joints with counts from the model, and prints them or saves them as CSV. The joints are illustrative. Unknown values read "Awaiting owner data". **Documentation** downloads the tagged study reference as HTML.

Reference only. This schematic identifies subsystems. It cannot establish as-built dimensions, tolerances, operating limits, assembly steps or maintenance procedures.

## Explore the lower target

1. Choose **Cutaway** and switch off **Plasma**. Select **Lower divertor** in the list or pick a visible sector. Choose **Inspect component**.
2. Select a sector or use the arrows. **Take apart** separates the cooled target, attachments and support plate. The small arrows beside All show the illustrative sequence.
3. Choose **Inside a PFU** or click a row in the focused sector. Pick any of the 38 plasma-facing units from the selector. The section opens successive layers along the tube. The tungsten, soft copper and CuCrZr tube stay bonded. Select the twisted insert to read its sheet.
4. Esc returns one level at a time. Done leaves inspection. Choose **All components** to return to the search list. A retained sheet stays with its component until closed with ×.

## Controls

| Action | Mouse, touch or keyboard |
| --- | --- |
| Orbit | Drag, or focus the canvas and press the arrow keys |
| Pan | Right-drag, Shift-drag or Shift with arrows |
| Zoom | Wheel, pinch or + and − |
| Frame | Home icon or 0 |
| Find and inspect | / to search, select then I, double-click, or the arrow in the list |
| Plasma | P in Cutaway |
| Explode and spread | E and [ or ] |
| Cycle pieces | Comma and period |
| Ghost other parts | G |
| Take apart | T for the lower target or illustrative ports |
| Sheets while inspecting | Click a sub-part to open its sheet. S shows or hides all sheets, L tidies them, Z zooms to a sub-part |
| Voice, hand control | V, X |
| Follow a connection | Use the link in the record. Backspace returns to the previous inspection |
| Share | Copy link. Local file links work on machines with the same path. For web links serve the static files together |
| Phone | Scroll down for the record. Diagram returns to the same view |

## What the sources establish

The model represents the 2021 full tungsten lower target. [CEA’s installation report](https://irfm.cea.fr/2021/09/west-s-habille-en-monobloc/) gives 456 units with 35 monoblocks each. The 12 sectors and 38 units per sector follow [the WEST research plan](https://irfm.cea.fr/wp-content/uploads/2024/12/WEST_research_plan_v1_2015_02-1.pdf#page=107). Earlier test articles have a different projected total. The sheet distinguishes the qualification dimensions from the tapered drawing.

Open Sources for the complete ledger and omissions. Select a published tag to open the corresponding document. Derived values include their arithmetic. Assumed values describe this drawing. Awaiting owner data denotes a gap. The plasma is a representative boundary, not a discharge simulation. Azimuths increase counterclockwise from the drawing’s +X axis viewed from above. They do not identify survey datums or official sector numbers.

The exterior is opened for study. The central stack, four external copper bands, six port assemblies, interfaces and mounting details are illustrative. Shields, iron return limbs, diagnostics and most plant services are omitted. The sector view uses simple outer surfaces. The single-unit view replaces these with bored solids and a longitudinal cutaway. Colours identify parts.

## Maintain the model

- `data.js` holds the evidence, sources, part records, glossary, connections, sheets, Lawson chart and Install text.
- `machine.js` builds the geometry in centimetres, with Z up. Angle and dimensional approximations are identified in the code and records.
- `config.js` holds the first view, material key, line drawing and plasma glow. `machine.css` holds styles only WEST needs.
- `page/` holds the title, tab icon and header mark. `checks/` holds the tests only WEST needs.
- The viewer, themes and shared checks are in the frame package. `package.json` pins its version and `package-lock.json` its hash. Change shared code there, never here: `npx fusion-frame where <word>` finds it.
- The unit view of the lower divertor is a part of the frame. `unit` at the end of `machine.js` describes it.

### Check locally

Use Node 22 or newer and Chrome, Chromium or Edge.

```sh
npm install
npm run check
npm run release
```

`check` runs the data, shared, offline and WEST suites. `release` adds the release rules and the layout gate in every theme.

<!-- fusion-anatomy-machines:start -->
## All Fusion Anatomy machines

This repository is one machine in the [Fusion Anatomy Hub](https://github.com/HaoPhuc/fusion-anatomy-hub). Shared viewer code lives in [fusion-anatomy-frame](https://github.com/HaoPhuc/fusion-anatomy-frame), and the build skill is [fusion-machine-anatomy](https://github.com/HaoPhuc/fusion-machine-anatomy).

- [C-2W](https://github.com/HaoPhuc/c-2w-anatomy)
- [DIII-D](https://github.com/HaoPhuc/diii-d-anatomy)
- [EU-DEMO](https://github.com/HaoPhuc/eu-demo-anatomy)
- [FuZE](https://github.com/HaoPhuc/fuze-anatomy)
- [GDT](https://github.com/HaoPhuc/gdt-anatomy)
- [ITER](https://github.com/HaoPhuc/iter-anatomy)
- [JET](https://github.com/HaoPhuc/jet-anatomy)
- [JT-60SA](https://github.com/HaoPhuc/jt-60sa-anatomy)
- [LHD](https://github.com/HaoPhuc/lhd-anatomy)
- [Magnum-PSI](https://github.com/HaoPhuc/magnum-psi-anatomy)
- [MAST Upgrade](https://github.com/HaoPhuc/mast-u-anatomy)
- [MinimaK SPM1](https://github.com/HaoPhuc/minimak-spm1-anatomy)
- [NIF](https://github.com/HaoPhuc/nif-anatomy)
- [OMEGA](https://github.com/HaoPhuc/omega-anatomy)
- [Polaris](https://github.com/HaoPhuc/polaris-anatomy)
- [RFX-mod](https://github.com/HaoPhuc/rfx-mod-anatomy)
- [SPARC](https://github.com/HaoPhuc/sparc-anatomy)
- [SSPX](https://github.com/HaoPhuc/sspx-anatomy)
- [STEP](https://github.com/HaoPhuc/step-anatomy)
- [Wendelstein 7-X](https://github.com/HaoPhuc/wendelstein-7x-anatomy)
- **[WEST](https://github.com/HaoPhuc/west-tokamak-anatomy) (this repository)**
- [Z Machine](https://github.com/HaoPhuc/z-machine-anatomy)
- [ZETA](https://github.com/HaoPhuc/zeta-anatomy)

<!-- fusion-anatomy-machines:end -->
