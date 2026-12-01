/* Part 2 — A map of the screen (English) */
(function () {
  const { ui, kbd, ref, fig, steps, note, table } = window.H;
  window.MANUAL.chapters.push({
    id: "screen", no: "Part 2", short: "2", tab: "A map of the screen",
    title: "A map of the screen — header, tabs, panels and drawings, tools",
    lead: "Where everything is. Come back here whenever you are lost.",
    sections: [
      {
        id: "header", editions: ["studio", "company"], title: "The header", status: "verified",
        keywords: ["header", "top bar", "icons", "undo", "redo", "mistake", "settings", "gear", "feedback", "ai", "full screen", "bell", "notifications", "share", "print", "volume", "elapsed time", "TC", "timecode"],
        html: `
<p>When standard popup windows overlap, the window behind is dimmed and cannot be used until the front window closes. Press Escape or click the front window’s backdrop to close that window and return to the previous one. Unfinished input stays in place.</p>
<p>The current scene title uses the space between the buttons; its tooltip contains the full title. If the header runs out of room, TC hides first, then the controls move to a second row if needed. The version remains visible; TC returns when the window widens.</p>
<p>The header has the logo and version on the left, seven workspace tabs, the TC, volume and tool icons. On narrower windows, control groups move onto the next row. From v0.2.15 the header stays put while the side panels and the central drawings each scroll on their own.</p>
${fig("release401-header", "The header. Logo and version on the left, tabs at the top right, and on the second row TC, volume, undo/redo, feedback, AI, the gear and the other icons.", "Header layout")}
${table(["Where", "Name", "What it does"], [
  ["Left", "Logo and version", "The version number (for example 0.2.19). Please include it when reporting a problem"],
  ["Top right", "Tabs (Stage / Theatre design / Lighting / Lines / 3D / Run of show / Rehearsal)", "Switch where you are working (" + ref("tabs", "2-2") + ")"],
  ["Controls", ui("TC"), "Current playhead timecode (hours:minutes:seconds.tenths)"],
  ["Controls", ui("Volume"), "Playback volume for audio"],
  ["Controls", ui("Undo") + " / " + ui("Redo"), kbd("⌘Z") + " / " + kbd("⇧⌘Z") + " (Ctrl on Windows). The first thing to try after a mistake"],
  ["Controls", ui("Send feedback"), "The feedback window (" + ref("feedback", "Part 14, 14-3") + ")"],
  ["Settings, left column", "✦ (AI Showwright)", "Below the Mac app links, opens the AI showwright page in a new tab — a guide for having an AI write a show as JSON (" + ref("ai-showwright", "Part 11, 11-6") + ")"],
  ["Controls", "⚙ " + ui("Settings"), "Preferences: language, skin, features and panels, help, reset (" + ref("prefs-overview", "Part 12") + ")"],
  ["Controls", ui("Full screen"), kbd("F") + ". Fill the screen with the drawing (" + ref("fullscreen", "Part 11, 11-7") + ")"],
  ["Controls", ui("Q sheets"), "Opens Run of show with the selected Q sheet in its centre ( " + ref("cuesheet", "Part 9, 9-6") + ")"],
  ["Controls", ui("Export, save & print"), "Export images, open the print sheet, or export the show, Q sheets and venues (" + ref("export", "Part 11, 11-1") + ")"],
  ["Tabs", ui("Rehearsal"), "To the right of Run of show. Front and plan views, GO, lighting, work lights and independent run records. Studio and Company only"],
  ["Controls", ui("Sharing"), "Performer links and received-note exports on Gamma's dedicated host (" + ref("share", "Part 11, 11-4") + ")"],
  ["Controls", "Bell — " + ui("Notifications and update history"), "What changed in each version. A dot appears when there is something new"]
])}
<p>In the Mac app, ${ui("Edit")} → ${ui("Undo")} and redo follow the current editor: text while typing, stage edits on Stage, lighting drafts in Equipment placement or Lighting, the theatre draft in Theatre design, or marks on a rehearsal drawing. Each reverses the same single action as the keyboard and on-screen controls. If that editor has no history, the command does not switch to another editor's history. While a confirmation is open, it does not undo edits behind the window (a confirmation's text field keeps its own text editing history).</p>`
      },
      {
        id: "tabs", editions: ["studio", "company"], title: "The seven tabs (number keys 1–7)", status: "verified",
        keywords: ["tabs", "switch", "stage", "theatre settings", "equipment placement", "light design", "lines", "3d", "Q sheets", "number keys", "mode"],
        html: `
${table(["Tab", "Key", "What it is for", "Part"], [
  [ui("Stage"), kbd("1"), "Place pieces in the front and plan views and line up scenes. Your usual workspace", ref("show-panel", "Part 3") + "–" + ref("arrows", "Part 8")],
  [ui("Theatre design"), kbd("2"), "Set space, seating and curtains; use Equipment placement inside this tab to set the rig", ref("venue-overview", "Part 5")],
  [ui("Lighting"), kbd("3"), "Build LX cues for each scene (colour, level, direction, spread, movement) and apply them to the show", ref("light-design", "Part 7, 7-5")],
  [ui("Lines"), kbd("4"), "Write the script on one screen and link lines to cues", ref("script", "Part 9, 9-4")],
  [ui("3D"), kbd("5"), "Walk through the stage in 3D, or see through a performer's eyes", ref("fpv-basics", "Part 10")],
  [ui("Run of show"), kbd("6"), "Edit scenes and cues; use the left menu to open, print or export the master, performer and department Q sheets", ref("print", "Part 11")],
  [ui("Rehearsal"), kbd("7"), "Front/plan views, GO and run-specific notes. Studio/Company only", ref("tabs", "This section")]
])}
<p>Number keys do nothing while you are typing or while a confirmation window is open. When you leave ${ui("Lighting")} with unapplied LX cues, the app asks whether to apply them (${ref("lx-apply", "Part 7, 7-6")}).</p>
${note("In a new show some tabs are closed", "Until the theatre has been applied, " + ui("Lighting") + " and " + ui("3D") + " cannot be opened. They open once you press " + ui("Apply this theatre") + " in " + ui("Theatre design") + " (" + ref("venue-gate", "Part 3, 3-2") + ").")}`
      },
      {
        id: "columns", title: "Panels and drawings in the Stage tab (two columns by default)", status: "verified",
        keywords: ["show duration", "thumbnails", "apply forward", "light skin", "layout", "panel", "left", "right", "middle", "three columns", "reorder", "width", "collapse", "handle", "drag"],
        html: `
<h4>Current display controls</h4><p>Use the show duration to review section totals; missing durations remain unknown. Toggle Scene thumbnails below the skin options in Preferences. This device setting is no longer in the panel visibility list. Apply forward shows existing matching performers in later scenes before applying their position and pose; cancel leaves the show unchanged. A light skin is available in Preferences. Short displays compact the selected-item tools; expand them to reach the full controls.</p>
<p>The ${ui("Stage")} tab defaults to ${ui("Two columns")}: show, scene, performer and other panels on the left, drawings on the right. Use ${ui("Panel display style")} to switch to ${ui("3 columns")} or another layout.</p>
${fig("release401-stage", "The default two-column layout: show and scene lists on the left, front and plan views on the right.", "Stage tab columns")}
<ul>
<li><strong>Reorder panels</strong> — drag the ⠿ at the left of a panel heading up or down. The other panels slide aside to make room.</li>
<li><strong>Collapse</strong> — the ▾ at the right of a heading folds the panel. What is folded is saved with the show and goes into exports.</li>
<li><strong>List height</strong> — drag the handle (a short line) at the bottom of a list. From the keyboard, focus the handle and use ${kbd("↑")}${kbd("↓")} (20 px), with ${kbd("Shift")} for 60 px, ${kbd("Home")} for the minimum, ${kbd("End")} for the maximum and ${kbd("Enter")} to fit the content. ${kbd("Esc")} while dragging returns to the previous height.</li>
<li><strong>Column width</strong> — drag the boundary between a side column and the drawings. Widths are saved per device.</li>
<li><strong>Display style</strong> — using ${ui("Panel display style")} at the end of the Stage toolbar, or the same item in Settings, choose ${ui("Two columns")} (default), ${ui("3 columns")} (split the right side in two), ${ui("One column · left")}, ${ui("One column · right")} or ${ui("iPad display mode")}. Which panels sit in the second right column is kept as a device setting.</li>
<li>Use the Stage toolbar dropdown to choose the front view, plan or both. On desktop, drawings have no close button. Panel headings have no “?” or extra help-search line. Find instructions with Find help in Settings.</li>
<li><strong>Keyboard in windows</strong> — when a confirmation or settings window opens, keyboard focus moves inside it, ${kbd("Tab")} cycles within the window, and ${kbd("Esc")} closes it and returns focus to the button that opened it (made consistent in v0.2.16).</li>
<li><strong>Reset the layout</strong> — Settings → ${ui("Reset panel layout")} → ${ui("Reset layout")} restores positions, order, folding and widths only (the show itself is untouched).</li>
</ul>`
      },
      {
        id: "panels", editions: ["studio", "company"], title: "The panels, and showing or hiding them", status: "sourced",
        keywords: ["panels", "list", "show", "hide", "missing", "disappeared", "music", "backdrop", "alternatives", "dialogue cues", "second seat", "ai instructions", "on", "off"],
        html: `
<p>A first-time desk does not show every tool. Backdrop, alternatives, dialogue cues and second seat are “show it when you need it” panels and start hidden. Show them with ${ui("Panels")} at the end of the Stage toolbar or the same item in Settings. <strong>This setting belongs to the device, not the show.</strong></p>
<p>Load and assign audio in the timeline's soundtrack lane (${ref("music", "9-2")}). There is no music panel.</p>
${fig("44-panels-menu", "The Panels menu when captured. Music is no longer listed; audio is controlled in the timeline.", "Panels menu")}
${table(["Panel", "At first", "What it holds", "Section"], [
  [ui("Show"), "Shown", "Show name, version, All shows, new, export, import", ref("show-panel", "3-1")],
  [ui("Performer"), "Shown", "Register performers. Pose, size and colour are set here; per scene they are on stage or backstage", ref("cast", "4-1")],
  [ui("Set pieces"), "Shown", "Register set pieces with dimensions and colour", ref("sets", "4-6")],
  [ui("Props"), "Shown", "Register props with shape, dimensions and colour", ref("props", "4-7")],
  [ui("Stage machinery"), "Shown", "Check and adjust the theatre's machinery. Adding it is done in Theatre settings", ref("machinery-panel", "6-4")],
  [ui("Backdrop"), "Hidden", "Base colour, brush colour and size, photo, screen text", ref("backdrop", "8-3")],
  [ui("Scenes"), "Shown", "Add, reorder and step through scenes", ref("scene-list", "3-3")],
  [ui("Second seat"), "Hidden", "A second small drawing from another seat (heavier to draw; no lighting shown)", ref("viewpoints", "5-6")],
  [ui("Alternatives"), "Hidden", "Make A/B versions of a scene, compare them and adopt one", ref("alternatives", "3-8")],
  [ui("Dialogue cues"), "Hidden", "All the show's dialogue cues and the current line shown large", ref("vox-panel", "9-5")],
  [ui("Selection"), "When a piece is selected", "Pose, facing and layering of the piece you selected", ref("inspector", "2-5")],
  [ui("AI instructions"), "Shown", "Write instructions for an AI", "—"]
])}
<p>The ${ui("Info")} panel shows the last-saved time. The ${ui("Lights")} panel in the Stage tab is hidden. Use Equipment placement in Theatre design, and the Lighting tab, to work with lights.</p>
${note("Not on iPad or iPhone", "The panel switches are a computer-screen feature. The iPad and iPhone layouts are built differently (" + ref("device-table", "Part 13") + ").")}`
      },
      {
        id: "inspector", title: "The Selection panel, and details beside the drawing", status: "sourced",
        keywords: ["selection", "inspector", "details", "size", "facing", "colour", "layering", "pose", "select", "beside"],
        html: `
<p>Select a piece on the drawing and ${ui("Selection")} shows the fields that suit it: pose, facing, costume and held items for a performer; dimensions or angle for a set piece; height or angle for machinery. The name, colour and dimensions themselves are set in the detail window of the list on the left.</p>
<p>With ${ui("Show the selection beside the drawing")} switched on in Settings (on by default), a helper appears next to the selected piece. With the setting off, the panel appears in the panel column. Clear the selection to close it. Editing on iPad and other tablets is planned. Please use a computer to edit.</p>
<p><strong>A single click</strong> on a name in a list opens its detail window (not a double click). To select the piece on stage instead, press the mark at the left of the row. With a keyboard, Tab to the mark and press Enter, or use ↑ and ↓ to select the adjacent entries.</p>`
      },
      {
        id: "tools", editions: ["studio", "company"], title: "Tools on the drawing (top-left row and top-right of each view)", status: "verified",
        keywords: ["tools", "icons", "move", "arrow", "lighting effects", "work lights", "performer names", "set names", "zoom", "front", "plan", "both", "swap"],
        html: `
<p>The plan-view display controls include ${ui("Call grid")}. See ${ref("view-toggles", "Part 8, Display switches")} for its 6×6 axes and use.</p>
<p>The row at the top left is the tool in your hand. What a drag does depends on it.</p>
${table(["Icon", "Name", "Key", "What it does"], [
  ["✥", ui("Move objects"), kbd("V"), "Drag pieces. In front and plan views, drag empty space to select in a box or " + kbd("Shift") + "-click to select several (" + ref("formation", "Part 4, 4-12") + ")"],
  ["↗", ui("Draw an arrow"), kbd("A"), "Draw arrows on the drawing. Choose floor or air, one or both ends, and thickness (" + ref("arrows", "Part 8, 8-1") + ")"],
  ["(lamp)", ui("Lighting effects"), kbd("C"), "Show or hide the light pools and beams of the fixtures lit by the scene's cue (" + ref("light-render", "Part 7, 7-3") + ")"],
  ["(bulb)", ui("Work lights"), kbd("G"), "With work lights off, areas without light go dark — in the front view, plan and 3D"],
  ["(person + tag)", ui("Performer names"), "—", "Show name tags for performers"],
  ["(box + tag)", ui("Set names"), "—", "Show name tags for set pieces and props"],
  ["▾", "Which views", kbd("T"), ui("Front") + " / " + ui("Plan") + " / " + ui("Front + plan") + " (front on top) / " + ui("Plan + front") + " (plan on top). The lower right of the drawing also has front/plan switches"]
])}
<p>Each view has its own row at its top right. The plan has ${ui("Draw route")}, ${ui("Draw from next")} and ${ui("Clear route")}; both views have ${ui("Add a note")}, name tags and — while the arrow tool is in hand — ${ui("Clear arrows")} (clears that view's arrows only). ＋ and − at the lower right zoom the view, and ${ui("Front")} / ${ui("Plan")} show one view large.</p>
<p>Idle motion during playback is off by default. In supported editions, switch it from the timeline. With it on, standing performers gently shift their weight while both feet stay in place. Saved positions and facing do not change. Performer names stay steady in the front view, plan and 3D while idle motion moves their bodies. During a scene transition, the names follow the performers as they change position.</p>
${fig("release057-idle-names", "H-1 with idle motion enabled. Name tags stay steady as the bodies move.", "Idle motion and performer names")}
${fig("11-G-arrows", "With the arrow tool in hand, a button to clear that view's arrows appears at the top right of the view.", "Drawing with the arrow tool")}
<p>With ${ui("Icon tips")} on in Settings (on by default), hovering over an icon shows its name, key and how to use it. Switch it off once you know them.</p>`
      },
      {
        id: "shortcuts", title: "Keyboard shortcuts (and changing them)", status: "sourced",
        keywords: ["shortcuts", "keys", "keyboard", "keybinding", "change", "list", "f", "e", "x", "arrow keys"],
        html: `
<p>The most used keys are below. The full table is in ${ref("shortcut-table", "Appendix A-1")}.</p>
${table(["Key", "What it does"], [
  [kbd("1") + "–" + kbd("5"), "Stage / Theatre design / Lights / Lines / 3D (defaults)"],
  [kbd("V") + " / " + kbd("A"), "Move objects / draw an arrow"],
  [kbd("C") + " / " + kbd("G"), "Lighting effects / work lights"],
  [kbd("F"), "Full screen. " + kbd("F") + " or " + kbd("Esc") + " to return"],
  [kbd("Shift+B"), "Toggle presentation in full screen"],
  [kbd("X"), "Swap front and plan (also in full screen)"],
  [kbd("E"), "Open or close the timeline"],
  [kbd("R") + " / " + kbd("N"), "Draw route / add a note"],
  [kbd("P") + " / " + kbd("Shift+E"), "Paint backdrop / erase backdrop"],
  [kbd("T"), "Switch which views are shown"],
  [kbd("⌘S"), "Save the show in the Mac app or export it in the browser (works even while typing)"],
  [kbd("Delete"), "Delete what is selected"],
  [kbd("↑") + " / " + kbd("↓"), "Previous / next scene"],
  [kbd("←") + " / " + kbd("→"), "Nearest cue (can be limited to dialogue cues in Settings)"],
  [kbd("⌘Z") + " / " + kbd("⇧⌘Z"), "Undo / redo"],
  [kbd("Esc"), "Close a window, leave full screen, leave 3D"]
])}
<p>In ${ui("Keyboard shortcuts")} in the right column of Settings, click a row, then press the new key to reassign it (Esc cancels). After reading a long list, use ${ui("Return to Settings")} beside its heading to go back to Settings. Fixed keys such as ↑↓, ←→, Delete and Esc cannot be changed; ${ui("Restore the default keys")} undoes your changes. Settings are saved in this device and browser only. While you are typing, text entry wins over stage shortcuts except ⌘S. On Windows and Linux read ⌘ as Ctrl.</p>`
      },
      {
  "id": "release059-02-screen",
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
  "html": "<p>Main content stays scrollable while the timeline is open. Ordinary wheel scrolling over the Stage plan scrolls its centre lane. Shift-drag or the hand tool pans the view. Every toolbar icon has a short tooltip.</p>" + "<p>In front and plan views, drag empty space to select pieces in a box, or click empty space to clear selection. Shift-drag empty space to pan. You can also use the hand tool to pan. Close-glyph buttons do not show redundant tooltips.</p>" + fig("release401-stage", "Stage selection and hand tool.", "Stage tools") + fig("release059-import", "Aligned import comparison actions.", "Import comparison") + fig("release401-stage", "Stage toolbar.", "stage")
}
    ]
  });
})();
