/* Part 1 — Getting started (English) */
(function () {
  const { ui, kbd, ref, fig, vid, steps, note, table, grid } = window.H;
  window.MANUAL.chapters.push({
    id: "start", no: "Part 1", short: "1", tab: "Getting started",
    title: "Getting started — opening, the first screen, the tour, saving",
    lead: "From opening the app to your first scene and your first backup copy.",
    sections: [
      {
        id: "open", title: "Opening it (address, devices, browsers)", status: "verified",
        keywords: ["open", "url", "address", "login", "password", "browser", "safari", "chrome", "pc", "computer", "ipad", "iphone", "phone", "requirements", "install"],
        html: `
<p>Open this GitHub Pages address in a browser; this address needs no sign-in. The separate Gamma sharing address requires a host sign-in. Saved shows belong to each address and are not transferred automatically (see Part 14, 14-2).</p>
<p>An insider license is free Studio access issued by the operator to an invited account for one year. The operator manages extensions and stopping. After expiry or stopping, the next check allows viewing and export only; local works remain intact. A valid paid grant continues to apply. Shared data follows the normal retention period after the contract ends. This applies where the account feature is enabled.</p>
<p><a href="https://aratama-ship-it.github.io/stage-sketch-gamma/stage.html" target="_blank" rel="noopener">https://aratama-ship-it.github.io/stage-sketch-gamma/stage.html</a></p>
<p>Requires a Mac with Apple silicon and macOS 14 or later. Intel-based Macs are not supported. This distribution is signed with Developer ID and notarised by Apple. You normally do not need to bypass an “unidentified developer” warning. For installation and update instructions, see ${ref("browser-storage", "Part 13, 13-2")}.</p>
${table(["Device", "Good for", "Notes"], [
  ["Computer (Mac / Windows)", "Everything. Theatre settings, equipment placement, light design, 3D and stage machinery are computer-only", "A recent Safari, Chrome, Edge or Firefox. A window 1200 px or wider is comfortable"],
  ["iPad and other tablets", "Editing on iPad and other tablets is planned. Please use a computer to edit.", ref("ipad", "Part 13, 13-3")],
  ["iPhone", "Checking. Step through the scenes", "Drawing is not possible (" + ref("iphone", "Part 13, 13-4") + ")"]
])}
${note("Do not use a private window", "Your work is saved inside the browser, so a private (incognito) window loses it when closed. Use a normal window.", true)}`
      },
      {
        id: "first-screen", editions: ["studio", "company"], title: "First screen and sample library", status: "verified",
        keywords: ["first", "first time", "sample", "example", "romeo and juliet", "eight circus", "garden of seams", "bundled", "all shows", "what is open"],
        html: `
<p>In a fresh browser, start a show from the theatre setup. Existing saved shows stay available. Choose ${ui("Shows…")} → ${ui("Sample projects")} → ${ui("Get and open")} to open a sample. In the Mac project edition, choose New, Open or Sample projects from the first window.</p>
${fig("01-first-open", "The first screen (computer, 1440 px). Logo and version at the top left, seven tabs at the top right, and below them the elapsed-time display (now TC), volume and tool icons.", "Stage Sketch Gamma first screen")}
<p>The library contains the eight-person circus, the seam garden and two Romeo and Juliet shows: four samples in total. Samples are acquired individually. The browser keeps acquired shows in All shows; the Mac edition opens a project file.</p>
${table(["Sample", "What it contains", "Use it to"], [
  ["見本: 八人のサーカス (Sample: Eight Circus Performers)", "8 scenes, 5 lights", "Follow a small show from start to end"],
  ["見本: 継ぎ目の庭 (Sample: The Garden of Seams)", "32 scenes, 4 lights", "See a longer structure divided into sections"],
  ["ロミオとジュリエット｜台本とキュー (Romeo and Juliet | script and cues)", "33 scenes with script, lighting and sound cues", "See the script alongside its cues"],
  ["ロミオとジュリエット｜RJセカンド（受け渡す手） (RJ Second)", "34 scenes, 5 sections, 10 people; 84 dialogue, 34 sound and 51 light cues", "See show paperwork with many cues"]
])}
${fig("release401-sample-library", "Get the examples you need from the sample library.", "Sample projects")}
${note("Samples are acquired on request", "Starting or reloading the app does not add samples to All shows. Copies already there stay. Get another copy from Sample projects when needed.")}`
      },
      {
        id: "tour", editions: ["studio", "company"], title: "The first-time tour (nine hands-on steps)", status: "sourced",
        keywords: ["tutorial", "tour", "walkthrough", "first time", "getting started", "guide", "again"],
        html: `
<p>Settings (the gear, top right) → ${ui("First-time tour")} starts a short nine-step tour. It is not reading: you do each thing yourself, and by the end a scene exists. You can close it at any time and start it again later.</p>
${table(["Step", "What you do", "What the screen says (summary)"], [
  ["1", "Move something first", "The top is what the house sees; the bottom is the same stage from above. Drag a performer in the front view — it moves in the plan too"],
  ["2", "Add a person", "Type a name in the performer panel and press " + ui("Add") + ". Registering puts them on stage right away"],
  ["3", "Change the pose", "The person you just added is selected. Press " + ui("Pose") + " and pick one"],
  ["4", "Draw a route", "Press " + ui("Draw route") + " above the plan, grab the person and let go at the destination. An arrow appears"],
  ["5", "Make the next scene", ui("Create next scene") + " → " + ui("Inherit from current scene") + ". Performers with routes move to their destinations"],
  ["6", "Watch the change", "Go back with " + ui("◀ Previous") + " and forward with " + ui("Next ▶") + " (or " + kbd("↑") + kbd("↓") + "). Moving forward plays the travel"],
  ["7", "Add a light", "Lights are placed and edited in the tabs at the top (" + ui("Equipment placement") + ", " + ui("Light design") + ")"],
  ["8", "Pin a note", "Press " + ui("Note") + ", then an empty spot on the drawing. A sticky note appears; it stays in exported images"],
  ["9", "Take it with you", "The paper icon, " + ui("Export, save & print") + ", exports the front view, plan or every scene, opens a print sheet, and saves the show to a file as a backup"]
])}
${fig("49b-tour-step1", "Step 1 of the tour. A ring marks the drawing and the card says what to do.", "First-time tour, step 1")}`
      },
      {
        id: "three-minutes", title: "Make one scene in three minutes (from a new show)", status: "sourced",
        keywords: ["new", "how to", "steps", "start", "first drawing", "new show", "theatre first", "workflow", "beginner"],
        html: `
<p>Starting your own show rather than a sample. In Gamma, <strong>a new show begins by choosing the theatre</strong>.</p>
${steps([
  "In the browser, press " + ui("New") + " in the " + ui("Show") + " panel on the left, then " + ui("Create") + " in the confirmation window. This makes an untitled show. Once the theatre is set, you can name it in " + ui("Show name") + " on the Stage tab.",
  "A “choose the theatre first” band appears and the " + ui("Theatre design") + " tab opens. On the Stage tab only the " + ui("Show") + " panel works; the rest is dimmed.",
  "In " + ui("Theatre design") + ", choose a venue type preset (press " + ui("Apply the preset") + " at the end of the list, or double-click it). Choose a size; adjust wings, house or viewpoints in the nine steps if you need to.",
  "Press " + ui("Apply this theatre") + ". In the confirmation window, press " + ui("Apply these settings") + ".",
  "Go back to " + ui("Stage") + ". Use " + ui("＋ Add performer") + " to add a name. A piece appears on stage.",
  "Drag the piece into place. In the " + ui("Selection") + " panel, set the " + ui("Pose") + " and facing.",
  "Use " + ui("Draw route") + " in the plan to draw an arrow to where they go next.",
  "In the " + ui("Scenes") + " panel, press " + ui("Create next scene") + " → " + ui("Inherit from current scene") + " → " + ui("Create") + ". The performer now stands at the end of the route.",
  "Go back with " + ui("◀ Previous") + ", then press " + ui("Next ▶") + ". You see them walk across.",
  "At a good stopping point, press " + ui("Export") + " and keep the file (" + ref("saving", "1-5") + ")."
])}
${note("Why the theatre comes first", "How the front view looks (distance, height, wing positions) and the outline of the plan both come from the theatre's dimensions. You can change the theatre later, but some pieces may end up in odd places (" + ref("venue-apply", "Part 5, 5-4") + ").")}
${vid("scene-workflow", "Create a new show, choose a theatre, add a performer and a route, inherit the next scene, then export JSON.")}`
      },
      {
        id: "saving", title: "How saving works, and keeping copies (the most important part)", status: "sourced",
        keywords: ["save", "saving", "autosave", "export", "backup", "copy", "disappeared", "lost", "storage", "another device", "sync", "cloud", "json", "last saved"],
        html: `
<p>In the browser edition that says “Preview (no saving)” on screen, changes are <strong>not saved</strong>. Your work disappears when you close the browser. Saving and exporting require a paid plan (${ref("export", "Part 11")}). What follows describes the editions that can save.</p>
<p>Changes are <strong>saved automatically inside this device's browser</strong>. There is no save button to press. The ${ui("Info")} panel on the right shows the “last saved” time.</p>
<p>Since v0.2.39, show documents and the show list use the browser's larger storage area (IndexedDB). Device settings stay in their existing settings area. Migration keeps a copy of the original text and verifies the saved data before switching. Before closing the tab, check that the “last saved” time has updated. If the browser warns when you try to close with unfinished work, choose to stay and wait for saving to finish. This cannot protect against forced termination, power loss, or browsers that do not show a close warning.</p>
<p>That storage is <strong>not a cloud — it is only this device and this browser</strong>. It will not appear on another device, and it can vanish when browser data is cleared or storage runs short.</p>
${note("Our one request", "At every good stopping point, press " + ui("Export") + " in the " + ui("Show") + " panel and keep the file (.stageproj.zip). As long as the file exists, " + ui("Import from file") + " brings everything back. Carrying work to another device is this same export-and-import round trip.", true)}
<h4>What the file contains</h4>
<ul>
<li>Included: scenes, performers, set pieces, props, lighting (pieces, equipment placement and LX cues), script, cues, alternatives, notes, painted backdrops and photos. When exporting you choose ${ui("Include theatre data")} or ${ui("Export without the theatre")}.</li>
<li><strong>Included: connected audio files.</strong> If an audio file is offline, use ${ui("Reconnect")} on the timeline's audio block and pick the original file (${ref("music", "Part 9, 9-2")}).</li>
<li>Not included: preferences (language, skin, feature and panel switches). Those belong to each device.</li>
</ul>
<h4>If a storage warning appears</h4>
<p>At the caution level, the storage indicator changes without repeated large notices. At the critical level or after a save failure, the same level is reported once while the page stays open. Worsening conditions, or a new problem after storage has recovered, are reported again. Export JSON first, then open ${ui("Review storage (new tab)")} to inspect the saved copies (${ref("storage", "Part 14, 14-2")}).</p>
<h4>Versions (v1, v2 …)</h4>
<p>The ${ui("Version")} in the ${ui("Show")} panel starts at v1. Press the duplicate icon next to Version, then press ${ui("Duplicate")} in the ${ui("Duplicate as another version")} window. The original stays in the show list. Raise the version before a big change so you can go back.</p>`
      },
      {
        id: "test-show", title: "Trying things in “Test: every-feature testing ground”", status: "verified",
        keywords: ["test show", "testing ground", "test", "try", "practice", "sample", "scene", "a-1", "b-1", "section"],
        html: `
<p>The bundled “テスト: 全機能の試験場” is a show for trying Gamma's features from the same starting point every time. Its sections are divided by feature. When this booklet says “Try it in: B-3”, that is a scene in this show.</p>
${fig("04-feature-test-show", "The testing ground open. The scene list on the right is split into sections: “0 はじめに”, “A 演者と姿勢” and so on.", "The feature testing ground")}
${table(["Section", "What you can try"], [
  ["0 Introduction", "How to use the show. Each scene's note gives only what it is for (up to 120 characters); the steps and pass criteria are in the check list (stage-samples/feature-test-checklist.html)"],
  ["A Performers and poses", "Pose samples (A-1, A-2, context-help performers and J-1), eight facings, size and look (garments, hats, accessories, hair, body types, the costume button), standing and first steps, walking, jogging, curves and stops"],
  ["B Formations", "Patterns for 2, 4, 8, 16 and 20 people, building from a loose group, and conditions that block selection"],
  ["C Set, props and aerial", "Everything that sits on the floor, prop registration and holding, all 214 prop shapes (across three scenes), aerial apparatus, flown pieces, backstage and five effects, round and stacked platforms, wall angles"],
  ["D Stage machinery", "D-1 stage lift / D-3 scrim transparency"],
  ["E Light pieces", "Four kinds of light, groups and routes, lighting intent data"],
  ["F Light design", "New standard 48 (including four high-side washes) and legacy migration (F-1 / N-V049-RIG); Static cues (colour, level, gobo, shutters, costume tint), movement (sweeps and circles), strobe and chases, lasers, cyc and haze"],
  ["G Drawing on the views", "Sticky notes and pen, arrows, screen text and backdrop photo, backdrop colour, blackouts, transition notes, routes and crossings, scrim"],
  ["H Time, sound and cues", "Scene time and travel, audio assignment (missing file, count sync), light, music and dialogue cues, Q sheets, dialogue cue panel"],
  ["I Nested sections", "Sections one and two levels deep, time display and retained legacy settings"],
  ["J Load and 3D", "80 pieces (the per-scene limit), 3D camera and a performer's view"],
  ["K–N (check-list chapters only)", "Dialogue (script), theatre setup, Q sheets and run of show, sharing, editions, languages and timecode. No scenes are added; they use the existing scenes"]
])}
<p>Every scene is listed in ${ref("test-show-scenes", "Appendix A-3")}.</p>`
      },
{
        "id": "first-90-seconds",
        "title": "Your first 90 seconds",
        "status": "sourced",
        "keywords": [
                "90秒",
                "はじめの90秒",
                "クイックガイド",
                "quick guide",
                "90 seconds"
        ],
        "html": "<p>Use the bundled “テスト: 全機能の試験場” (every-feature test show) to try moving, advancing and making a backup. Ninety seconds is a guide to the length of this introduction.</p>\n<ol><li>In Stage → Shows… → Sample projects, open the bundled test show and select A-4 in the scene list.</li><li>Select a performer in the plan and move it a little. Undo returns it to its previous position.</li><li>Use the next-scene arrow to advance from A-4 to A-5 and watch the transition.</li><li>Use Export to save a ZIP backup. Changes are saved in this browser; they do not automatically appear on another device.</li></ol>\n<p>To start your own work, choose New in the Show panel. See <a href=\"#three-minutes\">Make one scene in three minutes</a> for choosing a theatre and adding performers. Find a feature at the top right helps locate controls.</p>"
}
    ]
  });
})();
