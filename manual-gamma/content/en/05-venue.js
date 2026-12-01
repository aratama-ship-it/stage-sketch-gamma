/* Part 5 — Theatre settings (English) */
(function () {
  const { ui, kbd, ref, fig, vid, steps, note, table, grid } = window.H;
  window.MANUAL.chapters.push({
    id: "venue", no: "Part 5", short: "5", tab: "Theatre settings",
    title: "Theatre settings (tab 2) — shape, house, wings, walls, ceiling, machinery, viewpoints",
    lead: "The front view and the outline of the plan are both built from the theatre you set up here.",
    sections: [
      {
        id: "venue-overview", title: "How the Theatre settings tab is laid out", status: "verified",
        keywords: ["theatre settings", "venue", "theatre", "tab", "layout", "preview", "plan", "apply", "library"],
        html: `
<p>The import, reset and size controls in the left menu use the same type and height as the theatre preset picker. Use Change the overall size to scale the current shape, and Size to choose a fixed size. Side-by-side plan and theatre preview frames share their top and bottom edges, with legends and notes on the same row below.</p>
<p>The nine steps run from the room outline to viewpoints. Open explanations with ?. Drag an edge to move its endpoints together, or a corner to move that vertex; wings and audience areas use the same controls. Delete appears near the selection. Use the audience floor elevation for relative height; viewpoint height is measured from the stage floor at 0 m.</p>
<p>The ${ui("Theatre design")} tab has the venue type preset, size and the steps on the left; plan editing and a theatre preview (front / 3D / whole) in the middle; and ${ui("Export theatre")} and ${ui("Apply this theatre")} along the bottom. ${ui("Import theatre")} sits next to ${ui("Reset")} in the venue type preset box.</p>
<p>Dragging a shape body pans the plan. To change a shape, click it first, then drag its corners or edges. The selected stage handles take priority where wings or the house overlap. Text in the floating selection row does not block the drawing; its Delete button remains clickable.</p>
${fig("release057-venue-editing", "Select the stage before editing its corners or edges. The selection row avoids the handles.", "Selecting and editing a stage in Theatre settings")}
${fig("30-tab-venue", "The Theatre settings tab: presets and steps on the left, the plan and a 3D preview in the middle, save/export/apply at the bottom.", "Theatre settings tab")}
<p>In the plan, <strong>green</strong> is the usable stage area (one square is roughly 2 m), <strong>rust</strong> is the house and <strong>dashed lines</strong> are the wings. As the note under the plan says, it is an approximate plan: access routes, loads and safety distances are not assessed.</p>
<p>Drag the preview to look around and use the wheel to zoom. Leg positions are shared with the plan; heights are indicative. ${ui("Close preview")} folds it away. From v0.2.15 the plan can also be dragged, and it opens with the stage and wings shown large. The shape, house and legs set here also appear in 3D.</p>`
      },
      {
        id: "venue-presets", title: "Choosing a theatre (17 presets, size, double-click)", status: "verified",
        keywords: ["preset", "venue type", "size", "proscenium", "thrust", "black box", "big top", "tent", "arena", "dome", "in the round", "noh", "theatre tram", "tohu", "cirque d'hiver", "real venue", "choose", "apply"],
        html: `
<p>Choose a type in ${ui("Theatre type presets")} at the top left and a size in ${ui("Size")}. Dimensions such as “proscenium width 12.4 m · depth 9.6 m · height 7.2 m · about 800 seats” appear below, and the plan and preview update.</p>
<ul>
<li>There are 17 presets: proscenium, thrust, black box, big top (touring tent), outdoor stage, arena, dome and in-the-round, Japanese forms such as a noh stage. Sources and accuracy vary, and <strong>some dimensions are provisional</strong>. Always check against the venue's own documents.</li>
<li>Press ${ui("Apply the preset")} at the end of the list, or double-click an entry, to load that preset's shape into the plan (v0.2.14).</li>
<li>Thrust, in-the-round, arena and dome presets include rear exit wings.</li>
</ul>
<p>If you apply a preset without changing its shape, no new custom venue is made; the preset is used as it is. If you change the shape, a new venue is saved when you apply it (${ref("venue-apply", "5-4")}).</p>
${vid("venue-preset", "In A-3, choose a thrust stage and apply it to the show.")}`
      },
      {
        id: "venue-steps", title: "The nine steps (room outline, stage shape, ceiling and front border, audience, wings, walls and pillars, back screen, stage machinery, viewing positions)", status: "sourced",
        keywords: ["steps", "stage format", "end-on", "thrust", "in the round", "main shape", "rectangle", "l-shape", "circle", "custom", "extra stage", "hanamichi", "hashigakari", "ceiling", "house", "floor height", "rake", "steps in floor", "wings", "curtains", "walls", "machinery", "viewpoint", "eye height", "floor colour"],
        html: `
<p>Further down the left column are steps 1–9. Change only what you need; there is no need to go through them all.</p>
<p>Each collapsed step (2–9) shows a one-line summary of its current areas, dimensions, item counts or registered name. Absent values are shown as None. Hover over a shortened summary to read it in full. Opening the step hides its summary. Summaries also update when you change a value, undo an edit or load a theatre.</p>
${table(["Step", "What you decide", "Main items"], [
  ["1. Room outline", "Overall room size and stage position", ui("Width (m)") + " / " + ui("Depth (m)") + "; use " + ui("Change the boundary") + " to apply the dimensions, and " + ui("Move the stage") + " to move the stage and wings together"],
  ["2. Stage shape", "Stage outline, extra stages and floor", "Select the stage on the plan to move its corners or edges. Use " + ui("Add rectangle") + " / " + ui("Add circle") + " / " + ui("Draw polygon") + " for a hanamichi, hashigakari or thrust; use " + ui("Merge overlaps") + " for overlapping stages. " + ui("Stage floor colour") + ": " + ui("Black") + " (default) / " + ui("Brown") + " / " + ui("Grey")],
  ["3. Ceiling and front border", "Whether there is a ceiling and how high", ui("With a ceiling") + " / " + ui("No ceiling") + ", " + ui("Height") + ", " + ui("Opening height (front border curtain)") + " (height of the front border). Shown in the plan and preview (v0.2.10)"],
  ["4. Audience", "Audience areas and floor heights", ui("Place all around") + ", " + ui("Floor height at the stage end") + " / " + ui("Floor height at the back") + " (relative to the stage floor; flat, raked and stepped floors appear in the plan and in 3D), and whether the house can be rigged: " + ui("No rigging") + " / " + ui("Partial") + " / " + ui("Riggable")],
  ["5. Wings", "Wing positions and masking", ui("With border") + " / " + ui("No border") + ", stage left and right. Legs also appear at the front and back of the wings (v0.2.14)"],
  ["6. Walls and pillars", "Walls, pillars, furniture, doors and load-in doors", "Draw wall lines on the plan and add pillars or other items"],
  ["7. Back screen", "Screen position, length and colour", ui("Add a back screen") + " draws a horizontal line on the plan. Select it to adjust length and colour; height follows the ceiling"],
  ["8. Stage machinery", "Add a front scrim", ui("Place a front scrim (downstage edge, 30% sheer)") + ". The Stage tab also has " + ui("＋ Add scrim") + " and " + ui("＋ Add stage lift") + ". Try D-1 (lift) and D-3 (scrim) (" + ref("machinery-kinds", "Part 6") + ")"],
  ["9. Viewing positions", "Where the front view is seen from", "Up to five. Name, " + ui("eye height") + ", " + ui("Reset to the default height") + ". They follow the house floor height (" + ref("viewpoints", "5-6") + ")"]
])}
<p>With a point selected on the plan you can use ${ui("+ Add a point")}, ${ui("Delete the selected point")} and ${ui("Undo edits")}. The strip under the plan tells you what to do next.</p>
<p>In “Resolve the overlap”, choose which area takes priority. Only the overlapping part is cut from the other area. Cancel undoes the last edit.</p>
<p>When you select the stage, an additional stage, an audience area, a stage wing, a wall, a pillar, furniture, a door, a load-in door or a back screen, the line under the plan shows what is selected (for example “Selected: Pillar”), and ${ui("Delete")} next to it removes it. The ${kbd("Delete")} key and ${ui("Delete")} in the right-click menu do the same. ${kbd("⌘Z")} brings it back. ${ui("Delete")} is not shown while nothing is selected.</p>
<p>${ui("Three lines derived from the theatre")} are the reach, blind-spot and sightline limits. On the Stage tab you can check them by switching seats above the front view.</p>`
      },
      {
        id: "venue-apply", editions: ["studio", "company"], title: "Apply this theatre (lighting, broken scenes, going back)", status: "sourced",
        keywords: ["apply", "use", "to the show", "lighting equipment", "lighting", "common 24-light set", "rebuild", "preset", "broken", "misplaced", "go back", "confirm", "change venue"],
        html: `
<p>${ui("Apply this theatre")} at the bottom right uses the theatre for the current show. The current lighting carries over.</p>
<ul>
<li>Supported Simple lighting rigs are rearranged for the new theatre. Switching between a theatre-style layout and a venue in the round can change fixture numbers and positions. If a cue or other setting refers to a fixture that would be removed, the confirmation window explains why you cannot apply the change.</li>
<li>Any other lighting is left untouched. If the theatre's shape or size changes, fixture positions may no longer fit, so check the lighting in each scene afterwards.</li>
<li>Choose lighting rigs (the common 24-light set, small / mid-size / large proscenium and so on) from ${ui("Presets")} in ${ui("Equipment placement")} (${ref("light-presets", "Part 7, 7-7")}).</li>
</ul>
<p>The apply window may also warn about an outdated theatre version and offer ${ui("Prioritize stage")} / ${ui("Prioritize audience")}.</p>
${note("Changing the venue can break some scenes", "Piece positions are stored as proportions of the stage's width and depth, so after a change some pieces may end up inside the wings or hanging off a hanamichi. The apply window lists these “broken scenes”; review them afterwards. The warning about piece positions alone does not prevent applying the theatre.", true)}
<p>${ui("Leave theatre settings?")} lets you go back to the previous theatre: ${ui("Discard changes and go back")} throws away your edits, ${ui("Continue editing")} stays.</p>
<p>The initial theatre setup does not increase the show's version. Changing a confirmed theatre creates a new show version and keeps the original version.</p>
<p><strong>Mac app:</strong> Initial theatre setup does not open the save dialog. If the show already has a file, the app saves to that file. For an untitled show, the app saves to the autosave copy. The app reads back and checks the saved contents before applying the theatre. To save the untitled show to a file, press ⌘S and choose where to save it.</p>
<p>When changing a confirmed theatre, choose where to save the new version file. The app reads back and checks the saved contents before switching versions. The original file remains.</p>
<p>If you cancel choosing a save location, or if saving or verification fails, the original show and theatre draft are kept. Follow the message to continue editing or try saving again.</p>`
      },
      {
        id: "venue-library", title: "The theatre library (save, export, import, sharing check)", status: "sourced",
        keywords: ["library", "save", "export theatre", "import theatre", "share", "theatre name", "source", "accuracy", "file", "pass on"],
        html: `
<p>A theatre can be kept separately from any show.</p>
${table(["Button", "What it does"], [
  [ui("Save to library"), "Save to this device's library with a theatre name (required), source, accuracy and whether it may be shared. It then appears after the presets"],
  [ui("Export theatre"), "Save just the theatre as a file to pass on"],
  [ui("Import theatre"), "Bring in a theatre file (" + ui("Import theatre library") + " → " + ui("Import") + ")"],
  [ui("Sharing check for theatre data"), "When exporting a show, choose " + ui("Include theatre data") + " or " + ui("Export without the theatre") + ". Leave out dimensions whose source may not be shared"]
])}
<p>Library theatres are “custom” venues with dimensions you entered. Their front-view viewpoints are approximated from the audience areas.</p>`
      },
      {
        id: "viewpoints", title: "Viewpoints (where in the house, eye height, second seat)", status: "sourced",
        keywords: ["viewpoint", "seat", "house", "front row", "balcony", "eye height", "second seat", "compare", "front view", "where from"],
        html: `
<p>The front view is always seen from somewhere in the house. Choose a seat above the front view on the Stage tab (for example ${ui("Balcony")}) and the drawing changes to that viewpoint. The seats come from step 9, ${ui("Viewpoints")}, in Theatre settings (up to five, each with a name and ${ui("eye height")}; they follow the house floor height). Seats you have not renamed are shown in the language of the screen.</p>
<p>Show ${ui("Second seat")} from ${ui("Panels")} to add a second small drawing from another seat (choose it in ${ui("Comparison seat")}). It is heavier to draw, and lighting is not shown in it.</p>
${note("Viewpoints are no longer registered from 3D", "v0.2.12 removed registering viewpoints from the 3D free camera. Viewpoints are added and edited in step 9 of Theatre settings. Viewpoints registered from 3D earlier are kept and still used by the front view.")}`
      },
      {
        id: "venue-extras", title: "Hanamichi, hashigakari, front border, legs, back screen", status: "sourced",
        keywords: ["hanamichi", "hashigakari", "runway", "thrust", "front border", "border", "legs", "back screen", "cyclorama", "curtain", "outside", "overhang"],
        html: `
<ul>
<li><strong>Hanamichi and hashigakari</strong> (step 2, Stage shape) are drawn as walkways leaving the stage in the front view and 3D, and pieces can stand on them.</li>
<li><strong>The front border</strong> (the notch at the top of the front view) takes its height from ${ui("Opening height (front border curtain)")} in step 3, Ceiling and front border. On the Stage tab the front view has a ${ui("Front border")} switch. From the balcony you see it from above.</li>
<li><strong>Legs</strong> appear with ${ui("With border")} in step 5, Wings. Several stand from front to back, and the wing space is painted darker than the legs.</li>
<li><strong>The back screen</strong> is added in step 7 (${ui("Add a back screen")}) by drawing a horizontal line on the plan. It follows the ceiling height (v0.2.14).</li>
</ul>`
      },
      {
        id: "settings-map", title: "Where to set things up — theatre, stage objects and lighting rig", status: "sourced",
        keywords: ["settings", "where", "map", "permanent", "objects", "equipment", "speaker", "PA", "curtains", "screen", "equipment placement", "Lite", "Studio", "Company"],
        html: `
<p>Use these entries for the permanent theatre, objects in each scene and the lighting rig.</p>
${table(["What to set up", "Entry and action", "Editions"], [
  ["Theatre space and audience", ui("Theatre design") + " → " + "<strong>Space, seating and curtains</strong>" + ". Use 1. Room outline / 2. Stage shape / 4. Audience, then " + ui("Apply this theatre") + " to use it in the show.", "Lite / Studio / Company"],
  ["Theatre curtains and back screen", ui("Theatre design") + " → " + "<strong>Space, seating and curtains</strong>" + ". Use 3. Ceiling and front border / 5. Wings / 7. Back screen. Place the screen with " + ui("Add a back screen") + ".", "Lite / Studio / Company"],
  ["Speakers, set pieces and props in a scene", ui("Stage") + " → " + ui("Set pieces") + " → " + ui("＋ Add set piece") + ". The existing Speaker shape represents a monitor or PA speaker. For props use " + ui("Props") + " → " + ui("＋ Add prop") + ". Switch registered objects on or off stage for each scene.", "Lite / Studio / Company"],
  ["Register a front scrim and show or hide it per scene", ui("Theatre design") + " → " + "<strong>Space, seating and curtains</strong>" + " → 8. Stage machinery → " + ui("Place a front scrim (downstage edge, 30% sheer)") + ". Then use " + ui("Stage machinery") + " on the " + ui("Stage") + " tab to show or hide it per scene.", "Lite / Studio / Company"],
  ["Lighting rig (fixtures, battens and masking)", ui("Theatre design") + " → " + ui("Equipment placement") + ". In " + ui("Add equipment") + " above the fixture list, choose " + ui("Presets") + " or place battens and fixtures. Select masking from " + ui("Other equipment") + " in the list to adjust it.", "Studio / Company"],
  ["Scene lighting, colour, movement and LX cues", "Edit in " + ui("Light design") + ". To change rig positions, return to " + ui("Theatre design") + " → " + ui("Equipment placement") + ".", "Studio / Company"]
])}
<p>In Lite, use the entries marked for all editions. It has no Equipment placement or Light design editing entry.</p>
<p>Theatre curtains and screens and lighting-rig masking have their own entries. The Speaker shape illustrates a position; it does not calculate sound pressure, directivity, projection distance or equipment interference.</p>
<p>See ${ref("venue-steps", "the nine theatre steps")}, ${ref("sets", "set pieces")} and ${ref("placement", "equipment placement")} for details.</p>`
      }
    ]
  });
})();
