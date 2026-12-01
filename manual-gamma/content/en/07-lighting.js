/* Part 7 — Lighting (English) */
(function () {
  const { ui, kbd, ref, fig, vid, steps, note, table, grid } = window.H;
  window.MANUAL.chapters.push({
    id: "lighting", no: "Part 7", short: "7", tab: "Lighting",
    title: "Lighting — Simple and Detail",
    lead: "Set the rig in Theatre design → Equipment placement. Lighting opens in Simple, where positions combine their roles. Use Detail for finer changes.",
    sections: [
      {
        id: "light-layers", editions: ["studio", "company"], title: "The two working layers (equipment placement / light design), and the disabled “light pieces”", status: "verified",
        keywords: ["lighting", "light", "lamp", "fixture", "difference", "layers", "where", "equipment placement", "light design", "piece", "lx", "cue", "lights panel", "hidden", "disabled", "legacy", "beta"],
        html: `
${table(["Layer", "Where", "What it decides", "Best for"], [
  ["Light pieces", "Not in Gamma (this was the old beta's " + ui("Lights") + " panel)", "Rough “light of this kind about here” pieces: four kinds (overhead, side, front, floor)", "— Not available; new shows have no use for it"],
  ["Equipment placement", ui("Theatre design") + " → " + ui("Equipment placement") + " (" + kbd("2") + ")", "Hang fixtures on the theatre's battens and stands; set number, type, height and angle", "A first rig plan: what hangs where"],
  ["Light design", ui("Lighting") + " tab (" + kbd("3") + ")", "LX cues per scene: colour, level, direction, spread and movement for each fixture, then apply to the show", "Showing in rehearsal; show paperwork"]
])}
${note("The Lights panel is hidden", "The " + ui("Lights") + " panel that used to sit in the Stage tab's left column (name a piece and press Add, or " + ui("Build from preset") + ") is always hidden in Gamma and cannot be opened. There is no other way in either — not the tool row, a keyboard shortcut or a menu — so Gamma has no way to place a new light piece. Build lighting by going straight to " + ui("Equipment placement") + ", then " + ui("Light design") + ". The one exception is importing a beta show: its Lights panel data is converted automatically into equipment placement and LX cues (" + ref("light-legacy", "7-8") + "). The old light-piece data itself survives that conversion inside the show file, but it is never drawn on the Stage tab's views.", true)}
<p>To draw the lights from equipment placement and light design on the Stage tab's views, use ${ui("Lighting effects")} (${kbd("C")}) and the ${ui("How the light looks")} setting (${ref("light-render", "7-3")}).</p>
<p>The sample “Romeo and Juliet” has a basic mid-size hall rig (37 fixed fixtures plus 4 moving heads) and LX cues for every scene. To see a finished state, open ${ui("Light design")} with that sample.</p>
${fig("67-light-design-rj", "Light design in the sample “Romeo and Juliet” (scene 1-3): fixed fixtures on four battens, beams in the front view.", "Romeo and Juliet light design")}`
      },
      {
        id: "light-pieces", editions: ["studio", "company"], title: "Old beta “light pieces” (cannot be placed new in Gamma — for reference)", status: "sourced",
        keywords: ["light piece", "overhead", "side light", "front light", "floor light", "diameter", "intensity", "target height", "fixture height", "depth", "across", "light routes", "add", "lights panel", "hidden", "disabled", "legacy", "beta"],
        html: `
${note("You cannot place new ones in Gamma", "The " + ui("Lights") + " panel on the Stage tab is always hidden, and there is no way to add a light piece in Gamma today (" + ref("light-layers", "7-1") + "). This page is for reference, to understand the old data that stays inside a show imported from the beta. To make new lighting, use " + ui("Equipment placement") + " then " + ui("Light design") + ".", true)}
<p>In the old beta, typing a name in the ${ui("Lights")} panel and pressing ${ui("Add")} placed a light piece. There were four kinds.</p>
${table(["Kind", "From where", "Use"], [
  ["Overhead", "Straight down from a batten", "Basic area light"],
  ["Side light", "Across from the wings", "Shapes the body; has a target height (for example 1.3 m)"],
  ["Front light", "From above the house onto faces", "Lights faces"],
  ["Floor light", "From the floor onto the body", "Light from below"]
])}
<p>A piece held a diameter, light intensity, across position, depth, fixture height and target height (floor / body); moving-light pieces had routes, and pieces in the same group moved together. When you import a beta show, this lighting is converted automatically into equipment placement and LX cues (${ref("light-legacy", "7-8")}). The old data stays inside the show after conversion but is never drawn in Gamma's views.</p>`
      },
      {
        id: "light-render", editions: ["studio", "company"], title: "Lighting effects (C) and work lights (G) — pools, beams, darkness, costume tint", status: "verified",
        keywords: ["lighting effects", "light pool", "beam", "work lights", "darken", "how the light looks", "slow", "heavy", "c", "g", "tint", "haze", "fog", "smoke"],
        html: `
<p>How much of the scene's lighting is drawn in the Stage tab's front view and plan is chosen in Settings under ${ui("How the light looks")}, in four steps (default ${ui("Off (simple marks)")}). The lower steps make drawing heavier.</p>
${table(["How the light looks", "What is drawn"], [
  [ui("Off (simple marks)"), "Light pools and beams are not drawn"],
  [ui("Light pools"), "Where each lit fixture's light lands"],
  [ui("+ Light beams"), "Light pools plus the beam from each fixture to where it lands. Beams show up where there is haze"],
  [ui("Show-level darkness"), "Work lights off; only lit areas are visible. Applies to the front view, plan and 3D"]
])}
<p>${ui("Lighting effects")} (${kbd("C")}) at the top left of the drawing shows or hides the lighting on the spot, and ${ui("Work lights")} (${kbd("G")}) turns work lights on and off. With ${ui("Tint costumes with the light colour")} on in Settings (off by default), performers in a pool are drawn tinted by that light (it has no effect when How the light looks is off).</p>
${grid([
  fig("22-light-render-on", "Lighting effects on (F-1, a static cue).", "Lighting effects on"),
  fig("23-worklight-off", "Work lights off as well. Areas without light go dark.", "Work lights off")
])}
<p>Haze is one value per scene, set with the haze control in Light design. It is fixed in the world, so it stays in place as you move around in 3D.</p>`
      },
      {
        id: "placement", editions: ["studio", "company"], title: "Theatre design → Equipment placement (tab 2) — hanging fixtures on battens", status: "verified",
        keywords: ["equipment placement", "batten", "hang", "fixture", "stand", "boom", "number", "type", "height", "depth", "space evenly", "mirror", "copy to opposite side", "group", "border", "cyclorama", "front light", "floor", "side light", "1000 mm", "side view"],
        html: `
<p>${ui("Theatre design")} → ${ui("Equipment placement")} has display switches along the top (equipment, number, movement range, grid, border, legs), ${ui("Add equipment")} and ${ui("Equipment")} on the left, ${ui("Plan view")} in the middle, three elevations below (stage right, front, stage left) and ${ui("Selected equipment")} on the right.</p>
${fig("31-tab-placement", "Equipment placement (older tab layout; now open Theatre design → Equipment placement): battens (horizontal lines) and fixtures (L01…, M05…) in the plan; the selected batten's depth and height on the right.", "Equipment placement tab")}
<h4>Add equipment (top left)</h4>
<ul>
<li>${ui("Presets")} — place a basic rig in one go. Choose from “Rigs fitted to the theatre” (the Standard set and small / mid-size / large proscenium) or “Rigs by purpose” (${ref("light-presets", "7-7")}).</li>
<li>${ui("Add batten")} — add a batten. The right panel sets its name, ${ui("Depth")} (mm from upstage) and ${ui("Height")}; ${ui("Hang fixtures on this batten")} adds fixtures; ${ui("Delete batten")} removes it.</li>
<li>Rigging / ${ui("Front light")} / side light / ${ui("Floor")} — choose a kind and place a fixture. The cyc buttons (${ui("Floor cyc: present")} / ${ui("Upper cyc: none")}) set whether there are cyc lights.</li>
<li>${ui("Add caption")} / ${ui("Front border")} / ${ui("Leg")} — show where the borders and legs are. (“Add caption” is the app's English label for adding a border curtain.)</li>
<li>${ui("Mirror placement")} — when on, a fixture placed on one side is copied to the other.</li>
</ul>
<h4>With a fixture selected (right)</h4>
<ul>
<li>${ui("Name")}, ${ui("Type")}, ${ui("Number")}, ${ui("Height")}, ${ui("Depth")} and position across the stage.</li>
<li>${ui("Space evenly")}, ${ui("Copy to opposite side")}, ${ui("Delete")}. In the list, ${ui("Select the row")} selects every fixture on the same batten.</li>
<li>${ui("Group selected fixtures")} — make your own group (for example “all moving heads”) to select together in Light design.</li>
</ul>
<p>${ui("Snap to 1000 mm")} in the plan snaps to whole metres. The stage size appears at the top right of the plan (for example “12400mm × 9600mm”). The three elevations below show stand and boom heights and the house side; ${ui("Distance: fixed range")} fixes the depth band. The front elevation always uses 3D. Choose a viewpoint (for example the balcony) from the seat dropdown; use ${ui("Fixtures")} to show or hide fixture marks.</p>
<p>Reading the numbers (the testing ground's rig as an example): L01… are fixed fixtures, M05… moving heads, marks like ◆16 are stands or floor units, LT4 and MT3 are on the upstage truss, L11 and L12 are booms in the wings, and L09 and M10 are front-of-house.</p>`
      },
      {
        id: "light-design", editions: ["studio", "company"], title: "Lighting (tab 3) — Simple and detailed LX cues", status: "verified",
        keywords: ["light design", "lx cue", "cue", "colour", "level", "direction", "spread", "type", "adjust", "moving head", "sweep", "circle", "strobe", "chase", "laser", "cyclorama", "haze", "gobo", "pattern", "shutter", "solo", "copy", "paste", "follow scene", "fixed light", "warning"],
        html: `
<h4>Start with a lighting function in Simple</h4><p>The standard set supports front-facing venues and stages without a defined audience layout: 48 fixtures with both wings, 40 without wings, or 44 with one wing. Omitted fixture numbers remain gaps. Side lighting is disabled without wings and shows the reason. Three-sided and two-sided seating are not supported yet. Supported venues in the round, including custom round stages, use the 44-fixture rig described below. If a cue uses wing fixtures, Apply is disabled for a venue without those wings. Both the lighting note and status show why; the original venue and cues are kept. Choosing a venue with those wings enables Apply again.</p><p>The standard set with both wings has 48 fixtures. Each batten has four spots and four washes. Front lighting uses four moving washes. Downstage and upstage floor groups each have four washes and two moving spots. Two lasers, two follow spots, the mirror ball and its pin, four side lights and two cyclorama units remain. Four fixed LED PAR washes (50°), two high in each wing, form separate High side, stage right / stage left positions. They offer Light the floor and Side light; set their fixed aim in Rig layout. These four additions stay off when an old show is migrated. Strobe uses flashing spots and washes; UV cannot be newly selected. Opening an old standard 26-, 44- or 46-fixture show creates a new version and keeps the original as a backup. Migration waits while a lighting draft exists. UV and the old left/right floor lights go dark, and front lighting and strobe appearance change. An already active spot takes priority over a strobe at the same position. Check affected layers in Detail. Older releases can open the new version in Detail, but their Simple lighting does not support the new rig.</p><p>Switching cues or scenes with an unsaved preview opens a warning and stops navigation. Save or undo first. The top bar shows both scene and cue numbers and names. The scene name is shortened first when space is limited.</p><p>Use All, Light people, Colour the stage, Outline &amp; shadow or Effects above the lighting types to filter the buttons. Hiding the selected type keeps its selection and preview lighting. All restores the 13 choices. The filter is not saved in the show and returns to All on reload.</p><p>Light the floor offers ten areas: all, left/right halves, downstage/upstage halves, centre and four corners. Left and right are viewed from the audience (right is stage left). Moving heads aim into the area; new front-of-house moving washes aim into the selected area. Legacy fixed units still select lights by their fixed aim, disabling unavailable areas. Moving-head floor, background and backlight layers offer Parallel or Cross. Legacy Upstage wash and Downstage wash appear as floor areas and retain their resolved lights until edited. Choose a type to preview it, adjust colour or level, then use Save LX cues to save.</p><p>The shared top bar provides Save LX cue and Play lighting, marked with a fixture icon. The neighbouring play triangle runs the timeline. Use Detail in the top bar to change modes. Types, positions and layers appear in the right column. Browsing functions and positions does not change lighting. Hover or focus a position to temporarily show the fixture body outlines in the preview, even when unlit or behind a curtain. The outlines disappear when you leave the position.</p><p>Lighting normally opens in Simple. A supported rig preset is required. For an unsupported rig, ${ui("Arrange using a rig preset")} creates a new version with the standard set and opens Simple. Cancel leaves the show unchanged. The source stays available. The new version retains cue IDs, names and timing, but its lighting needs setting again.</p><p>Click Adjust or the layer title to open its controls directly below the row. Click again to close; only one layer opens at a time. Fixture beam spread (°) replaces the visible diameter control while saved sizes are retained. Fixture count offers 2 or 6 lights, capped by the position: pin spots default to 2 and other types to 6. Old layers retain their original lights. New lasers use both standard-set fixtures; Sides selects one. Old position 1/2 layers retain that single source. Laser spread is a fan angle, so its separate label remains.</p>
<ol><li>Lighting layers shows each function, position and level. The power icon toggles ON/OFF while retaining colour, aim and level. Select opens that layer for editing.</li><li>Choose a lighting function. Its button shows how many positions currently use it.</li><li>Position to use lists physically capable positions. Occupied positions are disabled with a reason. To change a role, Select its layer, choose a function, then Save LX cue.</li><li>Preview colour, level (horizontal slider or number), target and spot diameter, then Save LX cue. Other positions stay intact, so a background colour and a person spot can be combined. Choose transition time in each LX-cue row; it applies to that cue as a whole. The former top field is removed. Existing untimed cues remain Not set (cut at 0s). Press Save LX cue after a time-only edit too. A new cue inherits the preceding cue in the same scene, or 3s if there is no predecessor or its time is unset. Detailed out-fade, delay and curve settings are retained. Repeat the top Undo button or ⌘Z (Ctrl+Z on Windows) until all unsaved preview changes are restored. Redo remains available.</li><li>Use Detail in the top bar for fine adjustments. Save or undo unsaved previews before switching. Replacing detailed work requires confirmation. Adjusted in detail retains the level-only path, preserving detailed colour and aim.</li></ol><p>Viewpoint above the preview uses the same seats as the Stage tab. It is remembered on this device only and does not change lighting, show data or Undo.</p>
<p>Use “Turn work lights off” beside Viewpoint to toggle the preview work lights. They are off by default. This choice is also remembered on this device only; it does not change lighting, drafts, Undo or the detailed editor’s display settings.</p><p>One role per position. Fixed aim belongs to the rig; supported LED colour and moving-head aim can change per scene. A person target captures the current position, not tracking: select its pin-spot position and Apply to re-aim after moving them. The 22-fixture and floor-extended 24-fixture presets adapt placement to stage size without adding fixtures. Conditional layouts require detailed coverage checks.</p><p>Lower the rendering resolution in Settings if needed; fixture counts, colours and authored levels stay unchanged. Curtain lighting, masking and scrim transparency are illustrative approximations. Legacy Simple suggestions from consultation still target the common24 rig.</p><p>In Adjust, each fixture has a power icon shaped for its type. A slash at the lower right means the fixture is off. Fixtures outside the area or count/side selection cannot be switched on. Keep one fixture on, or switch the whole layer off. Floor washes and floor spots each have separate downstage and upstage groups. Partial or differing legacy floor settings keep their lighting and must be edited in Detail. Older versions preserve the resolved lighting when opening and saving, but rebuilding that layer there loses area, cross and individual OFF settings.</p><p>Searchlight offers nine forms: Sweep, Cross, Circle, Chase, Wander on stage, Wander across stage and audience, Mirror, Moving fan, and Converge. It uses the selected position's fixtures from eight 16° spots in the standard rig: four on each batten. Follow spots and washes are excluded. Converge holds still at the centre of the stage floor. Audience wandering is unavailable when the venue has no audience regions.</p>
<p>Older moving layers display Sweep (legacy motion), retaining their fixtures, motion and short periods. Choosing a form explicitly switches to the new motion; Undo restores the legacy motion. New forms use periods of at least one second. Opening and saving in an older version preserves the resolved lighting, but rebuilding the layer there returns it to the legacy sweep.</p>
<p>Select, hover over or focus a type button to read its description in the right-hand controls. Searchlight also describes the selected form. Reading descriptions alone does not change the lighting.</p>
<h4>Detailed fixture editing</h4>
<p>Fixture bodies use black fill and white outlines, and a single selected fixture can be adjusted. Resize fixture, LX-cue and view panels at their boundaries; equipment presets use the available width. A loading message shows when 3D is preparing.</p>
<p>Detailed display controls are grouped above the front view. Borders and legs use a single visibility switch, with no outlines. Movement range remains on. Simple lighting has larger presets and a preview that keeps the stage floor visible. F enlarges the front view and P enlarges the plan view.</p><p>Timeline playback and scene transitions move performers and sets with the Stage tab's timing and positions. Create LX cues in Light design first, then choose an existing Q with the timeline + or drag its Q number onto the LX lane. Unplaced Qs have no assigned time. Repositioning does not change their numbers. A cut changes brightness immediately, but moving-head direction travel can still take time; its countdown explicitly says that brightness is cut.</p>
${fig("release059-lighting", "The Light design tab: light pools in the plan, beams in the front view, and on the right a warning that fixed fixtures point differently in different scenes.", "Light design tab")}
<h4>LX cues (second column)</h4>
${steps([
  "Choose a scene with the previous and next buttons above the centre of the drawings, or from the " + ui("Scene list") + " there. With " + ui("Follow scene") + " on in the LX cue panel, it follows the scene selected on the Stage tab.",
  "Press + New to author a Q from the current lighting. Check its Q number and name; its time is unspecified until placed on the timeline.",
  "Select fixtures in the plan or list, and in " + ui("Fixture details") + " → " + ui("Adjust") + " set " + ui("Colour") + ", " + ui("Level") + ", " + ui("Facing") + " and " + ui("Beam spread") + ". Choose whether it applies to " + ui("This scene only") + " or " + ui("All scenes") + ".",
  ui("Type") + " applies a lighting preset to the selected fixtures (" + ui("Apply a preset to selected lights") + "): " + ui("Movement settings") + ", " + ui("Set lit area") + ", " + ui("Set movement area…") + ", " + ui("Change path") + ", " + ui("Stop movement") + ", " + ui("Apply to this area") + ".",
  "▶ and Space play or stop the timeline. Shift+Space plays or stops lighting-program motion.",
  ui("Save LX cues") + " sends the cues to the show (" + ref("lx-apply", "7-6") + ")."
])}
<p>Viewing a Q alone does not trigger an apply confirmation. Changes to colour, level or other lighting values remain in the draft until you choose ${ui("Save LX cues")}.</p>
<p>Simple lighting places the preview on the left and presets, adjustments and adoption controls on the right, in a 7:4 ratio. Drag the divider to resize; double-click it to reset. The right column stays at least 280 px wide. Windows at most 600 px wide stack the panels. Widths are remembered on this device.</p>
<p>In detailed mode, the front view sits immediately below the plan. Spare height stays below the centre column. Drag either column divider to resize the left, centre and right columns; all four drawings retain the same scale per metre. The right column has a 280 px minimum. Double-click a divider or use the layout reset control to restore the default widths.</p>
<p>The wing view offers ${ui("Full height")} and ${ui("Low view (2 m)")} in Light design mode. The default is 2 m above the floor. Full height matches the front view and reduces the fixture and LX lists above it. This device remembers your choice, including when the view is enlarged with ${kbd("O")}.</p>
<p>The front-view controls are seat, fixtures, curtains, numbers, ${ui("On stage")}, names and work lights off, in that order. On stage switches performers, set pieces and props together. Grid is in the plan heading and also controls the side-view grid. Work lights off is a two-state switch: on means 100% darkening; off means 0%. Switching it on replaces any former intermediate amount with 100%.</p>
<p>At the top of the colour box, ${ui("Automation")} switches between one ${ui("Light colour")} row and two rows: ${ui("Start colour")} and ${ui("End colour")}. The same layout works for one fixture and multiple selected fixtures. Start and end colours are edited independently.</p>
<h4>Lighting fixtures (left)</h4>
<p>${ui("Search number / name")}, filters ${ui("All")} / ${ui("Off")} / ${ui("On")} / ${ui("Movement")}, and ${ui("Group selected fixtures")}. Your groups (for example “◆ ムービング全部 — 4 fixtures, select together”) appear here. The eye icon hides a fixture from the views.</p>
<h4>Fixture details (right)</h4>
<p>${ui("Reset")}, ${ui("Solo")} (only that light on), ${ui("Copy")}, ${ui("Paste")}. When a fixed fixture points, is coloured or spreads differently in different scenes, a <strong>red warning</strong> appears: fixed fixtures are set at the focus session, so in reality they cannot change between scenes. The “match scene …” buttons under the warning copy one scene's values to the others.</p>
<h4>What you can build</h4>
${table(["Kind", "What it covers", "Try it in"], [
  ["Static cues", "Colour, level, gobo, shutters, costume tint", "F-1"],
  ["Moving heads", "Sweeps, circles and other movement; movement range and path", "F-2"],
  ["Strobe and chases", "Flashing and lighting fixtures in sequence", "F-3"],
  ["Lasers, cyc and haze", "Beam, sheet and tunnel lasers, cyclorama colour, amount of haze", "F-4"]
])}
<p>To show one view large: ${kbd("F")} for the front, ${kbd("p")} for the plan, ${kbd("O")} for the side view. The ${ui("Wing")} heading has a ${ui("Stage left")} / ${ui("Stage right")} selector. Each diagram has its enlargement icon to the left of its yellow heading. Work lights make the wings and floor visible; switch them off to inspect the lighting result. The interface skin (warm black / blue black) applies here as on the Stage tab.</p>
${vid("lighting-cue-apply", "In F-1, create an LX cue in Lighting Design and apply it to the show.")}`
      },
      {
        id: "lx-apply", editions: ["studio", "company"], title: "Applying LX cues (to the show, backups, other tabs)", status: "sourced",
        keywords: ["apply", "send to show", "apply lx cues", "save", "backup", "export", "import", "unapplied", "another tab", "overwrite", "lost", "design name", "create new"],
        html: `
<p>Changes made in Light design <strong>do not reach the show until you press ${ui("Save LX cues")}</strong>. The status line tells you where you are:</p>
${table(["Message", "Meaning"], [
  ["Showing the show's lighting. After editing, use “Save LX cues” to send it to the show.", "You are looking at the lighting stored in the show"],
  ["Not applied", "You have changed something that is not yet in the show"],
  ["Applying… / Applied · lighting saved to this browser's show.", "Applying has finished"],
  ["Browser edition: backup saved in this browser / Mac edition: backup saved on this Mac / Backup pending", "A working backup is kept automatically on this device (separate from the show)"],
  ["The backup cannot be saved. Use Backup / export to keep a file.", "Browser storage is short. Use " + ui("Backup / export") + " → " + ui("Export to file")],
  ["The show was updated in another tab. Keep the lighting with Backup / export, then reload.", "The same show was changed in another tab. Save a file first to avoid overwriting"]
])}
<p>(The messages above are paraphrased from the app's English strings.) When you leave ${ui("Light design")} with unapplied changes, you are asked whether to apply them. ${ui("Backup / export")} offers ${ui("Design name")}, ${ui("Create new")}, ${ui("Export to file")} and ${ui("Import from file")} to pass a lighting design around on its own.</p>
<p><strong>In the Mac app, when it cannot determine which file an older lighting draft belongs to, that draft is not restored automatically into the open document.</strong> The “Earlier drafts are available” notice identifies this case. The original draft is retained; you choose which one to load.</p>
${steps([
  "Open " + ui("Backup / export") + " and find " + ui("Recover lighting drafts") + ". Check the name and saved date, then expand the backup's entry.",
  "First use " + ui("Export original record") + " to keep the selected draft's unaltered content. " + ui("Export all lighting drafts") + " saves all draft backups together in a file.",
  "Check the destination document, then press " + ui("Load as a draft for this document") + " on the required entry. This imports a lighting draft and retains the original backup.",
  "Check the imported lighting. Press " + ui("Save LX cues") + " only when you want to apply it to the show."
])}
<p>Open a Q’s time button to choose Cut or Fade, in/out seconds and delays, then press Apply. Only the numeric field being edited receives a focus border. In low windows the body scrolls while the title and actions stay visible. With a maximum-height timeline, the settings window temporarily appears above it; closing the window keeps the timeline height and position.</p>
<p>Applied lighting is included in the show's export file. <strong>Open shows with Gamma lighting in Gamma</strong>; the beta does not understand this extra information.</p>
<p><strong>Do not re-save a v0.3.82 show in Mac version 0.3.81 or earlier.</strong> The older app rewrites fixed-light settings (colour, target and extra fields). Update the Mac app to 0.3.82 before saving. See ${ref("prefs-overview", "Part 12, 12-1")} for checking the save location and status.</p>`
      },
      {
        id: "light-presets", editions: ["studio", "company"], title: "Lighting equipment presets (rigs to suit a venue type)", status: "sourced",
        keywords: ["preset", "rig", "basic", "proscenium", "small", "medium", "large", "standard set", "simple", "fitted to the theatre", "by purpose", "install", "all off", "bring in", "does not fit"],
        html: `
<p>${ui("Presets")} in ${ui("Equipment placement")} places a rig in one go. The window has two headings.</p>
<ul>
<li><strong>Rigs fitted to the theatre</strong> — the ${ui("Standard set")} (built from the theatre's dimensions; 48, 44 or 40 lights for front-facing seating, depending on the wings) and the standard rigs for small, mid-size and large proscenium theatres. Only rigs that fit the current theatre can be chosen; the others show the reason, such as “Does not fit this theatre (made for a 12×9×8 m stage; the current stage is …)”. For theatres other than a proscenium, a rig made for that theatre may also appear.</li>
<li><strong>Rigs by purpose</strong> — nine rigs such as the minimal rig, a small theatre's basic rig, live concerts and dance.</li>
</ul>
<p>Choosing one replaces the current rig (save it with ${ui("Save LX cues")}; ${kbd("⌘Z")} undoes it). Proscenium rigs come in with every light off; switch them on in the Lighting tab. With the ${ui("Standard set")}, the simple mode (${ui("かんたん")}, shown in Japanese) in the Lighting tab is available. Because this rig is built from the theatre's dimensions, it is rebuilt automatically for the new dimensions when you apply a theatre again (${ref("venue-apply", "Part 5, 5-4")}).</p>
<p>Earlier versions also offered these from “0. Lighting” in Theatre settings and from the apply window; they are now gathered under ${ui("Presets")} in ${ui("Equipment placement")}.</p>
<p>Preset fixture positions are a conceptual rig, not a check of a real venue's hanging positions, circuits or safety.</p>`
      },
      {
        id: "light-legacy", editions: ["studio", "company"], title: "Bringing in lighting from the old beta", status: "sourced",
        keywords: ["old version", "beta", "β", "lighting", "import", "convert", "migrate", "cannot import", "warning", "invalid show id"],
        html: `
<p>Importing a beta show (with lights from the old lights panel) with ${ui("Import show")} keeps the original and opens a new show with the lights converted to equipment placement and LX cues (v0.2.1). If the old data had no real hanging positions, check the conversion warnings (for example, four registered lights may become 45 placements).</p>
<p>If a small red-edged window says “Lighting could not be opened”, follow ${ui("Show recovery options")}. An old working backup is sometimes the cause.</p>`
      },
      {
  "id": "release058-07-lighting",
  "editions": ["studio", "company"],
  "title": "v0.3.58",
  "status": "sourced",
  "keywords": [
    "v0.3.58",
    "07-lighting"
  ],
  "html": "<p>Detailed display controls are grouped above the front view. Borders and legs use a single visibility switch, with no outlines. Movement range remains on. Simple lighting has larger presets and a preview that keeps the stage floor visible. F enlarges the front view and P enlarges the plan view.</p><p>Timeline playback and scene transitions move performers and sets with the Stage tab's timing and positions. Create LX cues in Light design first, then choose an existing Q with the timeline + or drag its Q number onto the LX lane. Unplaced Qs have no assigned time. Repositioning does not change their numbers. A cut changes brightness immediately, but moving-head direction travel can still take time; its countdown explicitly says that brightness is cut.</p>"
},
      {
  "id": "release059-07-lighting",
  "editions": ["studio", "company"],
  "title": "v0.3.60",
  "status": "sourced",
  "keywords": [
    "v0.3.59",
    "LX",
    "Q",
    "Shift",
    "Space"
  ],
  "html": "<p>Default Q labels use section-scene-Q, such as Q7-1-1. The cue-number preference can instead show serial labels Q0, Q1, Q2… within each section. Insertion does not generate fractional numbers. Existing Q IDs, lighting and placement times are unchanged.</p><p>F enlarges or restores the front view; P does the same for the plan, including after timeline interaction. Square key badges mark both captions. The enlarged plan stacks LX cues and fixtures on the left. The swap icon beside Save LX cues exchanges the two views.</p><p>Selecting an LX-panel Q seeks to its placed time. Unplaced Qs seek between neighbouring placed cues without assigning a time. Disabled Qs stay grey even when selected. Paused editing shows a representative light instead of freezing a strobe blackout; Shift+Space retains actual flashing during playback.</p>" + "<p>Detailed display controls form one row above the front view. Space and ▶ play or stop the timeline; Shift+Space plays or stops lighting-program motion.</p><p>Author Qs first with + New in the LX panel. An enabled Q still shows Unplaced until it has a timeline position. Enabled/disabled and placed/unplaced are separate states. The timeline LX + chooses an existing Q; dragging the Q number onto the LX lane also places it. Enable or disable controls registered GO events while preserving the cue and its assigned time. Scene entry is separate. Unplacing a Q keeps it registered with no assigned time; delete the Q itself from the LX panel.</p>" + fig("release401-lighting", "Light design.", "lighting") + fig("release401-plan", "Enlarged plan view.", "plan") + fig("release401-timing", "Lighting transition time.", "timing")
},
      {
        id: "light-round", title: "The 44-fixture rig for venues in the round", status: "sourced",
        keywords: ["360", "big top", "in the round", "dome", "followspot", "clock", "clear centre"],
        html: `
<p>The standard 44-fixture rig supports the one-ring and grand big tops, the small and large theatres in the round, and the centre layout of the dome show. Twelve o’clock is the gate, three is right, six is downstage, and nine is left. Numbers run clockwise from twelve. The dome runway layout is not supported.</p>
${table(["Numbers", "Placement"], [["1–16", "Two washes and two spots on each of four sides"], ["17–20", "Corner top lights aimed at the centre, 1m above the floor"], ["21–24", "Two lasers, a mirror ball and its dedicated pinspot"], ["25–28", "Fixed upward canopy washes"], ["29–40", "Eight ring washes and four ring spots"], ["41–44", "Corner followspots at 1:30, 4:30, 7:30 and 10:30, on the three- and nine-o’clock trusses, 0.03 stage diameters in from each end, at 80% of ceiling height"]])}
<p>Positions scale with the stage; overhead fixtures sit at 80% of ceiling height. Followspots share the truss height. Custom venues in the round use the same standard positions and can receive all 44 fixtures even without audience seating. A warning appears when a fixture or mirror ball enters the central clear area, 0.35 stage diameters across. Beams passing through the centre do not trigger it.</p>
<p>In the placement plan, move the three- and nine-o’clock trusses sideways and slide their fixtures along the depth axis. Fixtures can also move along this axis in the side views. Switching between a theatre rig and a round rig changes the count and numbering. If a cue, archived cue, group or alternative references a fixture that would disappear, Apply is disabled and the original venue and cues are retained.</p>
${note("Opening in an older release", "Lighting for venues in the round is supported from v0.4.18. In v0.4.17 or earlier, this lighting cannot be edited, but the show and lighting data are retained. Normal show loading and saving retain the lighting data. Use a supporting release to edit this lighting. Theatre-style rigs retain their previous file format.", true)}
<p>In small venues, enlarge the plan view or select a truss for adjustment in the right-hand panel (select it in the truss list, then adjust its horizontal position and height on the right).</p>
<p>The next two sections explain canopy wash and main direction.</p>`
      },
{
  "id": "light-round-canopy",
  "title": "Canopy wash",
  "status": "sourced",
  "keywords": [
    "天蓋染め",
    "Canopy wash",
    "천장 워시",
    "天篷染色",
    "天篷染色"
  ],
  "html": "<p>Fixed canopy lights 25–28 aim straight up at the ceiling. Canopy wash starts with four blue lights at level 70. Choose colour, level and four lights or an opposing pair: twelve/six or three/nine o’clock. Aiming stays in Equipment layout. Double rings mark upward fixtures in plan; front and side views show upward beams and the ceiling hit, and 3D shows ceiling colour. Both tents and domes use a flat ceiling at height H. Support starts with v0.4.18. In v0.4.17 or earlier, lighting cannot be edited, but the show and lighting data are retained.</p><details><summary>한국어 · 简体中文 · 繁體中文</summary><div lang=\"ko\"><h4>천장 워시</h4><p>고정 조명 25~28번은 천장을 바로 위로 비춥니다. 기본은 파란색·강도 70·4대입니다. 색·강도·대수를 바꾸고, 2대는 12·6시 또는 3·9시 쌍을 고릅니다. 조준은 기기 설정을 유지합니다. 평면의 이중 원은 위쪽 조명, 정면·측면은 위로 향하는 빛과 천장에 닿는 선, 3D는 천장 색을 표시합니다. 텐트와 돔 모두 높이 H의 평면으로 근사합니다. v0.4.18부터 지원합니다. v0.4.17 이전 버전에서는 조명을 편집할 수 없지만 쇼와 조명 데이터는 유지됩니다.</p></div><div lang=\"zh-Hans\"><h4>天篷染色</h4><p>固定灯25～28号垂直照向天花板。默认4灯、蓝色、强度70。可调整颜色、强度和灯数；2灯时选择12／6点或3／9点的相对灯对。瞄准保持设备设置。平面图双环表示向上，正面和侧面显示向上的光及天花板光斑线，3D显示天花板颜色。帐篷和穹顶均以高度H的平面近似。从v0.4.18开始支持。v0.4.17及更早版本无法编辑灯光，但演出和灯光数据会保留。</p></div><div lang=\"zh-Hant\"><h4>天篷染色</h4><p>固定燈25～28號垂直照向天花板。預設4燈、藍色、強度70。可調整顏色、強度和燈數；2燈時選擇12／6點或3／9點的相對燈對。瞄準保持設備設定。平面圖雙環表示向上，正面和側面顯示向上的光及天花板光斑線，3D顯示天花板顏色。帳篷和穹頂均以高度H的平面近似。從v0.4.18開始支援。v0.4.17及更早版本無法編輯燈光，但演出和燈光資料會保留。</p></div></details>"
},
{
  "id": "light-round-direction",
  "title": "Main direction",
  "status": "sourced",
  "keywords": [
    "主の向き",
    "Main direction",
    "주 방향",
    "主方向",
    "主方向"
  ],
  "html": "<p>For each round-venue Q, choose Equal all round (default), twelve, three, six or nine o’clock beside its transition time. Only side fixtures 1–16 receive 100% on the main side, 70% on adjacent sides and 50% opposite. Authored position levels stay unchanged; switching direction never stacks multipliers. Corner tops, canopy, ring, followspots and effects are unaffected. Positions edited in Detail keep their values and show a warning. Preview seats remain independent. Background wash, silhouette and backlight are not offered on round sides.</p><details><summary>한국어 · 简体中文 · 繁體中文</summary><div lang=\"ko\"><h4>주 방향</h4><p>360도 Q 전체 설정에서 모든 방향 동일(기본)·12시·3시·6시·9시를 고릅니다. 변의 조명 1~16번에만 주 방향 100%·양옆 70%·반대 50%를 적용합니다. 위치별 강도 설정을 유지하며 방향을 바꿔도 배율이 누적되지 않습니다. 모서리 탑·천장·링·팔로우 스폿·효과에는 적용하지 않습니다. 상세에서 수정한 위치는 유지하고 미적용 안내를 표시합니다. 미리보기 객석과 독립적입니다. 360도 변에서는 배경 워시·실루엣·역광을 선택하지 않습니다.</p></div><div lang=\"zh-Hans\"><h4>主方向</h4><p>在360度Q的整体设置中选择全周相同（默认）、12点、3点、6点或9点。仅边上吊灯1～16号应用主侧100%、两侧70%、对侧50%。各位置的强度设定不变，切换方向不会累乘。角部顶光、天篷、环形灯、追光和效果不受影响。详细设置中修改的位置保留原值，并提示未应用。预览客席独立。360度边上不提供背景染色、剪影或逆光。</p></div><div lang=\"zh-Hant\"><h4>主方向</h4><p>在360度Q的整體設定中選擇全周相同（預設）、12點、3點、6點或9點。僅邊上吊燈1～16號套用主側100%、兩側70%、對側50%。各位置的強度設定不變，切換方向不會累乘。角部頂光、天篷、環形燈、追光和效果不受影響。詳細設定中修改的位置保留原值，並提示未套用。預覽客席獨立。360度邊上不提供背景染色、剪影或逆光。</p></div></details>"
}
    ]
  });
})();

// Diagram headings use Front view / Plan view / Wing; the wing selector is Stage left / Stage right.
