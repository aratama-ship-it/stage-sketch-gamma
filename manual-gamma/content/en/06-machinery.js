/* Part 6 — Stage machinery (English) */
(function () {
  const { ui, ref, note, table } = window.H;
  window.MANUAL.chapters.push({
    id: "machinery", no: "Part 6", short: "6", tab: "Stage machinery",
    title: "Stage machinery — lifts and scrims",
    lead: "Adjust lift height and scrim transparency for each scene.",
    sections: [
      {
        id: "machinery-kinds", editions: ["studio", "company"], title: "Using stage lifts and scrims", status: "verified",
        keywords: ["stage machinery", "machinery", "lift", "trap", "revolve", "turntable", "rotate", "deck", "tilt", "rake", "curtain", "scrim", "traveller", "drop", "cyclorama", "water", "pool", "water level", "raise", "lower"],
        html: `
<p>On the Stage tab, choose ${ui("＋ Add scrim")} or ${ui("＋ Add stage lift")} in ${ui("Stage machinery")}. The samples retain data for revolves, moving decks, water and curtains other than scrims. These do not appear in the Stage tab’s front or plan view.</p>
${table(["Machinery", "Values per scene", "Notes"], [
  [ui("Stage lift"), ui("Rise height (from stage floor)") + ", for example +1.5 m or −1.2 m (below stage)", "Performers standing on it rise and fall with it. A small trap (suppon) is marked in the plan"],
  [ui("Scrim"), ui("Sheer") + " (%) and " + ui("Projected image"), "Adjust the surface from showing an image to see-through (" + ref("scrim", "6-2") + ")"]
])}
<p>Theatre settings → ${ui("Stage machinery")} also offers ${ui("Place a front scrim (downstage edge, 30% sheer)")}. It places a scrim at the front of the stage; adjust its transparency, projected image or words in the Stage details.</p>
<p>Try it in: D-1 (lift), D-3 (scrim).</p>`
      },
      {
        id: "scrim", editions: ["studio", "company"], title: "Scrims, and projecting pictures and words onto surfaces", status: "sourced",
        keywords: ["scrim", "gauze", "see-through", "semi-transparent", "projection", "project", "screen", "video", "image", "photo", "surface", "wall", "layer"],
        html: `
<p>Set a curtain's kind to <strong>scrim</strong> and its ${ui("Sheer")} value runs from a surface showing a picture (near 0%) to one you see through to the stage behind (near 100%). Give it different values in different scenes and the transition plays the change from picture to window.</p>
<p>Surfaces such as scrims, walls and screens can carry an image with ${ui("Project an image")}. Choosing a surface under ${ui("Project onto")} for the backdrop's ${ui("Screen text")} puts words on it (${ref("screen-text", "Part 8, 8-4")}). White and black scrims differ not in their own colour but in how much of the projected picture they take.</p>
<p>Front view, plan and 3D all agree. Try it in: G-5 (scrim showing a picture) → G-6 (picture fades as the scrim turns see-through).</p>`
      },
      {
        id: "machinery-transition", editions: ["studio", "company"], title: "Moving a stage lift in a transition", status: "sourced",
        keywords: ["transition", "move", "turn", "rise", "lower", "open", "close", "animation", "speed", "seconds"],
        html: `
<p>A stage lift has a height for each scene. Step to the next scene to move the lift to that height.</p>`
      },
      {
        id: "machinery-panel", editions: ["studio", "company"], title: "The Stage machinery panel (check and adjust)", status: "sourced",
        keywords: ["machinery panel", "panel", "list", "place scrim", "place stage lift", "check", "values"],
        html: `
<p>The ${ui("Stage machinery")} panel on the Stage tab lists the machinery built into the theatre. Use ${ui("Add scrim")} or ${ui("Add stage lift")} to add them, and switch them on or off per scene in the list. Here you check and adjust the current scene's values (such as lift height or scrim transparency). Selecting machinery on the drawing shows the same fields in ${ui("Selection")}.</p>
${note("Not on iPad or iPhone", "Editing machinery is a computer-screen feature. If you cannot find the machinery panel on an iPad, nothing is broken (" + ref("device-table", "Part 13") + ").")}`
      }
    ]
  });
})();
