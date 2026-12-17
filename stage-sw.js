// v81以前のWorkerはpwa名前空間の他世代をすべて消すため、更新先を分離する。
const CACHE_NAME = "stage-sketch-gamma-shell-v777";
// BEGIN GENERATED SHELL (node tools/asset-ledger.mjs --write-sw)
const APP_SHELL_CORE = [
  "./assets/brand/logo-jp-gamma-inline-white.svg",
  "./company.html",
  "./docs/light-panel-migration-2026-09-13/light-panel-migration.js?v=20261217-v0428",
  "./field-frame.html?v=20261217-v0428",
  "./gamma-appearance.js?v=20261217-v0428",
  "./gamma-assist-check-core.js",
  "./gamma-assist-check-core.js?v=20261217-v0428",
  "./gamma-assist-check.css",
  "./gamma-assist-check.css?v=20261217-v0428",
  "./gamma-assist-check.js",
  "./gamma-assist-check.js?v=20261217-v0428",
  "./gamma-assist-ops.js?v=20261217-v0428",
  "./gamma-assist-ops2.js?v=20261217-v0428",
  "./gamma-assist-pair-contract.js?v=20261217-v0428",
  "./gamma-assist-pair-ui.js",
  "./gamma-assist-pair-ui.js?v=20261217-v0428",
  "./gamma-assist-pair.js",
  "./gamma-assist-pair.js?v=20261217-v0428",
  "./gamma-assist.css?v=20261217-v0428",
  "./gamma-assist.js?v=20261217-v0428",
  "./gamma-editions.js?v=20261217-v0428",
  "./gamma-feature-search.js?v=20261217-v0428",
  "./gamma-formation-model.js?v=20261217-v0428",
  "./gamma-formation-presets.js?v=20261217-v0428",
  "./gamma-formation.css?v=20261217-v0428",
  "./gamma-formation.js?v=20261217-v0428",
  "./gamma-header-fit.js?v=20261217-v0428",
  "./gamma-light-cue-overlay.js?v=20261217-v0428",
  "./gamma-light-model.js?v=20261217-v0428",
  "./gamma-link-issuer.js?v=20261217-v0428",
  "./gamma-mobile.css?v=20261217-v0428",
  "./gamma-mobile.js?v=20261217-v0428",
  "./gamma-number-scrub.js?v=20261217-v0428",
  "./gamma-range-fields.js?v=20261217-v0428",
  "./gamma-render-resolution.js?v=20261217-v0428",
  "./gamma-select.css?v=20261217-v0428",
  "./gamma-ui-i18n.js?v=20261217-v0428",
  "./gamma-ui-tokens.css?v=20261217-v0428",
  "./gamma-ui.js?v=20261217-v0428",
  "./gamma-undo-owner.js?v=20261217-v0428",
  "./gamma-workspace.js?v=20261217-v0428",
  "./gamma.css?v=20261217-v0428",
  "./icons/stage-sketch-180.png",
  "./icons/stage-sketch-192.png",
  "./icons/stage-sketch-512.png",
  "./light-design/laser-effects.js?v=20261217-v0428",
  "./light-design/rig-engine.js?v=20261217-v0428",
  "./light-design/simple-lighting-model.js?v=20261217-v0428",
  "./manual-gamma/booklet.js",
  "./manual-gamma/edition-scope.js",
  "./manual-gamma/edition-scope.js?v=20261217-v0428",
  "./manual-gamma/manual-content.js?v=20261217-v0428",
  "./manual-gamma/manual-meta.js?v=20261217-v0428",
  "./public/ai-json/AI_MANUAL_ja.md?v=20261217-v0428",
  "./public/ai-json/ai-json-check.browser.js?v=20261217-v0428",
  "./run-of-show/timing.js?v=20261217-v0428",
  "./run.html",
  "./stage-audio-store.js?v=20261217-v0428",
  "./stage-backup-notice.js?v=20261217-v0428",
  "./stage-call-grid.js?v=20261217-v0428",
  "./stage-cue-sheet.js?v=20261217-v0428",
  "./stage-data-safety.js?v=20261217-v0428",
  "./stage-distribution-differences.js",
  "./stage-element-refs.js?v=20261217-v0428",
  "./stage-field-run-checkpoint.js?v=20261217-v0428",
  "./stage-field-run-console.js?v=20261217-v0428",
  "./stage-field-run-frame.js?v=20261217-v0428",
  "./stage-field-run-model.js?v=20261217-v0428",
  "./stage-field-run-package.js?v=20261217-v0428",
  "./stage-field-run-store.js?v=20261217-v0428",
  "./stage-field-run-transport.js?v=20261217-v0428",
  "./stage-field-run.css?v=20261217-v0428",
  "./stage-file-autosave.js",
  "./stage-file-autosave.js?v=20261217-v0428",
  "./stage-first-person-loader.js?v=20261217-v0428",
  "./stage-fixture-body.js?v=20261217-v0428",
  "./stage-front-shape.js?v=20261217-v0428",
  "./stage-i18n.ja.js?v=20261217-v0428",
  "./stage-i18n.js?v=20261217-v0428",
  "./stage-idle-motion.js?v=20261217-v0428",
  "./stage-jog-reference.js?v=20261217-v0428",
  "./stage-language-loader.js?v=20261217-v0428",
  "./stage-large-project-store.js?v=20261217-v0428",
  "./stage-light-eval.js?v=20261217-v0428",
  "./stage-light-panel-import.js?v=20261217-v0428",
  "./stage-light-receiver.js?v=20261217-v0428",
  "./stage-light-render.js?v=20261217-v0428",
  "./stage-light-schedule.js?v=20261217-v0428",
  "./stage-lighting-plan-overlay.js?v=20261217-v0428",
  "./stage-lighting-plans.js?v=20261217-v0428",
  "./stage-machinery.js?v=20261217-v0428",
  "./stage-metrics.js?v=20261217-v0428",
  "./stage-music-cues.js?v=20261217-v0428",
  "./stage-panel-bottom.css?v=20261217-v0428",
  "./stage-panel-columns.css?v=20261217-v0428",
  "./stage-performer-body.js?v=20261217-v0428",
  "./stage-performer-contour.js?v=20261217-v0428",
  "./stage-performer-motion.js?v=20261217-v0428",
  "./stage-plan-fit.js?v=20261217-v0428",
  "./stage-point-source.js?v=20261217-v0428",
  "./stage-pose-data.js?v=20261217-v0428",
  "./stage-print-export.js?v=20261217-v0428",
  "./stage-print-window.js",
  "./stage-project-backup-store.js?v=20261217-v0428",
  "./stage-project-bridge.js?v=20261217-v0428",
  "./stage-project-file.js?v=20261217-v0428",
  "./stage-project-library.js?v=20261217-v0428",
  "./stage-prompt-i18n.js?v=20261217-v0428",
  "./stage-prop-shapes.js?v=20261217-v0428",
  "./stage-pwa.js?v=20261217-v0428",
  "./stage-q-link-model.js?v=20261217-v0428",
  "./stage-q-link-owner.js?v=20261217-v0428",
  "./stage-q-link.css?v=20261217-v0428",
  "./stage-refusal.js?v=20261217-v0428",
  "./stage-rehearsal-export.js?v=20261217-v0428",
  "./stage-reorder-motion.js?v=20261217-v0428",
  "./stage-reorder-warning.js?v=20261217-v0428",
  "./stage-run-of-show-distribution.js?v=20261217-v0428",
  "./stage-run-of-show-files.js?v=20261217-v0428",
  "./stage-run-of-show-model.js?v=20261217-v0428",
  "./stage-run-of-show-pane.js?v=20261217-v0428",
  "./stage-run-of-show.css?v=20261217-v0428",
  "./stage-runtime.js?v=20261217-v0428",
  "./stage-samples/catalog.js?v=20261217-v0428",
  "./stage-samples/index.js?v=20261217-v0428",
  "./stage-save-lifecycle.js?v=20261217-v0428",
  "./stage-scene-alternatives-ui.js?v=20261217-v0428",
  "./stage-scene-alternatives.css?v=20261217-v0428",
  "./stage-scene-alternatives.js?v=20261217-v0428",
  "./stage-scrim.js?v=20261217-v0428",
  "./stage-script-editor.css?v=20261217-v0428",
  "./stage-script-editor.js?v=20261217-v0428",
  "./stage-session.js?v=20261217-v0428",
  "./stage-set-builder.js?v=20261217-v0428",
  "./stage-set-model.js?v=20261217-v0428",
  "./stage-shortcuts.js?v=20261217-v0428",
  "./stage-show-overview.css?v=20261217-v0428",
  "./stage-show-overview.js?v=20261217-v0428",
  "./stage-sketch.js?v=20261217-v0428",
  "./stage-sketch.webmanifest",
  "./stage-storage-codec.js?v=20261217-v0428",
  "./stage-storage-hygiene.js?v=20261217-v0428",
  "./stage-storage-pressure.js?v=20261217-v0428",
  "./stage-storage-recovery.js?v=20261217-v0428",
  "./stage-study-export.js?v=20261217-v0428",
  "./stage-study-owner.js?v=20261217-v0428",
  "./stage-study-pen.js?v=20261217-v0428",
  "./stage-study-reply-import.js?v=20261217-v0428",
  "./stage-study-reply-store.js?v=20261217-v0428",
  "./stage-study-reply.js?v=20261217-v0428",
  "./stage-study-scene-keys.js",
  "./stage-study-sticky.js?v=20261217-v0428",
  "./stage-study.css?v=20261217-v0428",
  "./stage-time-domain.js?v=20261217-v0428",
  "./stage-timecode.css?v=20261217-v0428",
  "./stage-timecode.js?v=20261217-v0428",
  "./stage-timeline.js?v=20261217-v0428",
  "./stage-tool-themes.js?v=20261217-v0428",
  "./stage-usage.js?v=20261217-v0428",
  "./stage-venue-curtains.js?v=20261217-v0428",
  "./stage-venue-editor.js?v=20261217-v0428",
  "./stage-venue-lines.js?v=20261217-v0428",
  "./stage-venue-preview.css?v=20261217-v0428",
  "./stage-venue-preview.js?v=20261217-v0428",
  "./stage-venue-report.js?v=20261217-v0428",
  "./stage-venue-underlay.js?v=20261217-v0428",
  "./stage-venue-viewpoints.css?v=20261217-v0428",
  "./stage-venue-viewpoints.js?v=20261217-v0428",
  "./stage-venues.js?v=20261217-v0428",
  "./stage-virtual-room.js?v=20261217-v0428",
  "./stage-vox-panel.css?v=20261217-v0428",
  "./stage-vox-panel.js?v=20261217-v0428",
  "./stage-web-analytics.js?v=20261217-v0428",
  "./stage-welcome.css?v=20261217-v0428",
  "./stage-welcome.js?v=20261217-v0428",
  "./stage.html",
  "./storage-recovery-ui.js?v=20261217-v0428",
  "./storage-recovery.html",
  "./style.css?v=20261217-v0428",
  "./stage-bundle-head-runtime.e0cf1b462ca5fbd2b8666423413b469a0a73bce698f0d916dfdf3c2897105e77.js",
  "./stage-bundle-head-edition.f0d9e5d1d565912adeefb578db83b76ee3e1789a89240b80660c1c06c3b97b51.js",
  "./stage-bundle-head-light.97a059967d9e4417626aa854852f1e1f328f0bce9533e66c1a0c8f95f2685162.js",
  "./stage-bundle-body-before-manual.0982d224d5207c0c05c2acf5bcd7889a96d0b2f9ea77176153f626096b59cb32.js",
  "./stage-bundle-manual-scope.0537abee0b7acb692a76a4ed031825da3d1dc47c68cd17fe0346015a0099b5c3.js",
  "./stage-bundle-manual-meta.fa3257931ba2a70b41209327d7bbe7a13b840020a664849a05e946a4e78faa44.js",
  "./stage-bundle-body-before-language-1.235d78bb78fc09177f3c6e38515c80ade974210cd3378e68c2b6d4476dd1cd2f.js",
  "./stage-bundle-body-before-language-2.3492c318153e08fbb3e30146a1fd7baeebbe38f5aed4a0f33210252f8145c602.js",
  "./stage-bundle-body-before-language-3.c3670eb37f9d06bbbed5d20727e22425b240c3b11f1c307a25522992c463b603.js",
  "./stage-bundle-language-loader.0f593f9d1af4ca153f257c10ffb6fe1df57dbec4e09fbf70836618e9fe8fc3b9.js",
  "./stage-bundle-body-after-language.32721e9354bc6048c1c74ebaffe82e7d8df353cea0a8334e6fb3cd51fcf20b68.js",
  "./stage-bundle-body-after-field-css-1.c5038eaa765f8cf1290138bb307030a113b6a560492633d5e554e27da62a3014.js",
  "./stage-bundle-body-after-field-css-2.bec39f12e3df29b217a67942679c238c6c9224b1e0a770049eaef90e5df79eb0.js",
  "./stage-bundle-body-after-field-css-3.80fb1161611b5e9a2dfbb855101ff8198e9bfc48c57f13ddc03e148e58dec66c.js",
  "./stage-bundle-base.a29b6e9b503758e9a82c4fdcefc3613d3cc0621aeb8c79d17f6e1af4b59d66b9.css",
  "./stage-bundle-head-before-light.8fbf3989eb440fb8eb0b325effb52617d183674c0bd5dbcd176f51c9e1eb0a14.css",
  "./stage-bundle-head-after-light.0221218f31ac43b4961f8733b15b712103193c5dd49107d3931a74d6528ef0cb.css",
  "./stage-bundle-field.2395704228c5db1d3d1f91c21e50c89839b8d2563dc536f62e7904aeed0cdad0.css"
];
const APP_SHELL_GROUPS = {
  "light": [
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-large.shosai-light-design.json",
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-lighting-presets-v1.json",
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-mid.shosai-light-design.json",
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-small.shosai-light-design.json",
    "./light-design/app.js?v=20261217-v0428",
    "./light-design/assist.js?v=20261217-v0428",
    "./light-design/embed.css?v=20261217-v0428",
    "./light-design/embed.js?v=20261217-v0428",
    "./light-design/index.html?embed=gamma&v=20261217-v0428",
    "./light-design/laser-effects-ui.js?v=20261217-v0428",
    "./light-design/light-presets-ui.js?v=20261217-v0428",
    "./light-design/light-presets.js?v=20261217-v0428",
    "./light-design/part-lighting-flow.js",
    "./light-design/part-lighting-flow.js?v=20261217-v0428",
    "./light-design/part-lighting-model.js?v=20261217-v0428",
    "./light-design/position-names-ui.js?v=20261217-v0428",
    "./light-design/position-names.css?v=20261217-v0428",
    "./light-design/position-placement-ui.js?v=20261217-v0428",
    "./light-design/selected-light-presets-engine.js?v=20261217-v0428",
    "./light-design/selected-light-presets-ui.js?v=20261217-v0428",
    "./light-design/simple-lighting-ui.js?v=20261217-v0428",
    "./light-design/simple-lighting.css?v=20261217-v0428",
    "./light-design/stage-figure.js?v=20261217-v0428",
    "./light-design/ui-i18n.js?v=20261217-v0428",
    "./light-design/volume-light.js?v=20261217-v0428",
    "./stage-set-render.js?v=20261217-v0428"
  ],
  "formation": [
    "./formation/presets/editor.css?v=20261217-v0428",
    "./formation/presets/editor.html?v=20261217-v0428",
    "./formation/presets/editor.js?v=20261217-v0428"
  ],
  "language": [
    "./gamma-ui-i18n.ko.js?v=20261217-v0428",
    "./stage-i18n.ko.js?v=20261217-v0428",
    "./stage-i18n.zh-Hans.js?v=20261217-v0428",
    "./stage-i18n.zh-Hant.js?v=20261217-v0428"
  ],
  "manual": [
    "./manual-gamma/index.html",
    "./manual/manual-content.js",
    "./manual/manual-page.js",
    "./manual/manual.html",
    "./manual/quick-en.html",
    "./manual/quick-en.js",
    "./manual/quick.html",
    "./manual/quick.js"
  ],
  "runOfShow": [
    "./run-of-show/distribution.js?v=20261217-v0428",
    "./run-of-show/editor.css?v=20261217-v0428",
    "./run-of-show/editor.js?v=20261217-v0428",
    "./run-of-show/images.js",
    "./run-of-show/images.js?v=20261217-v0428",
    "./run-of-show/index.html?v=20261217-v0428",
    "./run-of-show/layout.js?v=20261217-v0428",
    "./run-of-show/pagination.js?v=20261217-v0428",
    "./run-of-show/panels.js",
    "./run-of-show/panels.js?v=20261217-v0428",
    "./run-of-show/paper-edit.js?v=20261217-v0428",
    "./run.css?v=20261217-v0428"
  ],
  "export": [
    "./stage-drive-backup-browser.js",
    "./stage-drive-backup-controller.js",
    "./stage-drive-backup-scheduler.js",
    "./stage-drive-backup-snapshot.js",
    "./stage-drive-backup-store.js",
    "./stage-drive-backup-ui.js",
    "./stage-work-folder-ui.js",
    "./stage-work-folder.js"
  ],
  "3d": [
    "./stage-first-person.js?v=20261217-v0428"
  ],
  "samples": [
    "./stage-samples/midsummer-rehearsal.json?v=20261217-v0428",
    "./stage-samples/romeo-juliet-cued.json?v=20261217-v0428",
    "./stage-samples/romeo-juliet-second.json?v=20261217-v0428"
  ]
};
const APP_SHELL = [...APP_SHELL_CORE, ...Object.values(APP_SHELL_GROUPS).flat()];
const APP_SHELL_OFFLINE_TEXT = {
  "ja": "この機能はまだオフラインで使えません。一度オンラインで開いてから、もう一度お試しください。保存済みのショーは変更していません。",
  "en": "This feature is not yet available offline. Open it once while online, then try again. Your saved show has not been changed.",
  "ko": "이 기능은 아직 오프라인에서 사용할 수 없습니다. 온라인 상태에서 한 번 연 뒤 다시 시도해 주세요. 저장된 공연은 변경하지 않았습니다.",
  "zh-Hans": "此功能尚不能离线使用。请联网打开一次后重试。已保存的演出未作更改。",
  "zh-Hant": "此功能尚不能離線使用。請連線開啟一次後再試。已儲存的演出未作更改。"
};
// END GENERATED SHELL
const APP_SHELL_SEAL = "a502e87acd778d49244b8021a8cccc43";
// Filled from the final web distribution. Source and native runtime stay unprojected.
const APP_SHELL_DIGESTS = {
  "./assets/brand/logo-jp-gamma-inline-white.svg": "374325b8ec895efe766fe2c0dbd5457d358567476cf2be2de3e6b82f51ae77cd",
  "./company.html": "24731f9799458eed9a82b64c677a94f007967c166e88a67ece3ecc76bab989dc",
  "./docs/light-panel-migration-2026-09-13/light-panel-migration.js": "8963b0f59cb10c003f5c1a3efd83d1f7833e234a9f92659f13a9d4cb2b9f3f2f",
  "./field-frame.html": "8c036af24055267c94c0de1c1974ddca6a1b3f9cf543aa57d54d874373170377",
  "./gamma-appearance.js": "5334d93bcbce08678219c1c6402d43776d22d11a84488c723526fed0dad191ad",
  "./gamma-assist-check-core.js": "be2548e655a4385b50829959648957914cd3899d7b3252a23d57a5046d20d2fd",
  "./gamma-assist-check.css": "f0111b6bd82db76c8ca653341231dfab650565509a96caaa6a98e69b14c2a3d4",
  "./gamma-assist-check.js": "7d475a56fd0a6cd908583e1e9ea0d1fcb2790c1b425f0bcbd58c09204b6c4a62",
  "./gamma-assist-ops.js": "d98ddf59b6f707ee9d3ccb7a29b6eb46c3ba985b02851be7a8cb174cb271ad45",
  "./gamma-assist-ops2.js": "36dec20c3a266c2a5fe9a5a6b198c4a0e8f694e0ac383129e77f2abc554f1c2c",
  "./gamma-assist-pair-contract.js": "6da9fb3e80365e2729ed6a4ba4722d321f55448899aa767d73328a849861e33c",
  "./gamma-assist-pair-ui.js": "79c03ade61a047c81460f6e201db0cc3fb1c0f62bba62b28feaad75bf4d17939",
  "./gamma-assist-pair.js": "aaeda1d99275ce8bd76ab4b54f08580d7f42d3fb7ee393702643c55deec6fee3",
  "./gamma-assist.css": "aef1073c1765336ef08d62406b2d449ee3432853dab8b6d0466ed3cae518939e",
  "./gamma-assist.js": "6c109f0e5c27fb96850dc29f269a2669b6794c6e135b0e5f8b182443d4daaa3c",
  "./gamma-editions.js": "cd0578ba40b90ff481f2898c8dc322d6b11f18db89a39617cd1de588180b8acf",
  "./gamma-feature-search.js": "01cb3020cb57bd484f70bb6327f8271ac4372756047fb7f7f4e684f6d5f898c9",
  "./gamma-formation-model.js": "271e0d5893a12662eab4e0b6dfa491a5874b93fd526645af0f1b196a36e39b19",
  "./gamma-formation-presets.js": "5493752019bf04233fe7dc855fdfed0906462f813197092a5c0de4eda14d3249",
  "./gamma-formation.css": "a937d8c0583d797e777aa9b3422cca46b4b69a6636d53e2974f025008f5a1e94",
  "./gamma-formation.js": "769eaaf0aac5965b0c8a4a9ec0e0260e54d60b4bc024ba58beaeb5c650bf1a96",
  "./gamma-header-fit.js": "5febc1b1bd46d309cfa699054b98426b16fd65a52aeb2dbe2449a98d91a10cc5",
  "./gamma-light-cue-overlay.js": "22ead37440f9e3a63e33d548ad1b8ccbe714296fd5a676a507d965b9e1103396",
  "./gamma-light-model.js": "24e9258c831fc51f488ab6c3ff978c5b2acb59daf07a7a10a005aa0b5f587c6d",
  "./gamma-link-issuer.js": "78eca0a079eb1994bd7a5e2d92b692d915b171854c163c17b930eee9edacf561",
  "./gamma-mobile.css": "e1561b81f4fe7c5f8585f50c25f5e2b71ac4d919c6d40ab274eb5588db237287",
  "./gamma-mobile.js": "951d22664264c523d851dc65f75ec12e77e1e75dbdd4ce06f10a0a4dea46d6cc",
  "./gamma-number-scrub.js": "4c16beccb29def73d433383fff361925e3bd5d9bdf96c900dad62b70e2e44b61",
  "./gamma-range-fields.js": "279742a511a38852c664ad3858a06e2ddf2616d50ef67c6b2441bd4babf90c69",
  "./gamma-render-resolution.js": "15d201952d04b6affbc48df669ddbf3d01f146f7ee3a7dc7d6799eb27cac4c17",
  "./gamma-select.css": "d2ebcf67639fdb13b62e21459f83a7cc598d009b1d17eaf08dbf6df7959e3604",
  "./gamma-ui-i18n.js": "3bd34bdda0f858c20f8b3e18e83d7969d8060001eaf435c323239685b1590e8d",
  "./gamma-ui-tokens.css": "ac0f4fc0e5ca1716518b85d5e5b829a78bb0370a9a5bf8b997518a9ff2c34e60",
  "./gamma-ui.js": "7c6b0089141f67b6efbf5b072c7fbb580532f05c789c0830e76ee01940fb031a",
  "./gamma-undo-owner.js": "3f0dee4b69d9ad467bfd736a65b4b1a2686a52e3e89e7f8a4a45a39d75c7484d",
  "./gamma-workspace.js": "cee830050594f75fbf0a5f8a5245f7a7c69d69aba28dc300887dd47842c64f97",
  "./gamma.css": "a04e1619c9e30ec2f2abeb49c57a11a720c7d0b054d24acf86e994f4ea9c6977",
  "./icons/stage-sketch-180.png": "1a88d30afee485267b3a4e7368c0413bf34028d0f3d78155af72c2c927eb063e",
  "./icons/stage-sketch-192.png": "f82a9fddf4d5c1df40a650068cbddfe3dd98d9b8f8c26c47e321d087c07b141a",
  "./icons/stage-sketch-512.png": "26a05e4deb4a9e4b3d9977e31d45ea139e482037f54d0e034d8cf704962d452f",
  "./light-design/laser-effects.js": "a80a471662f46c477ef440c148ad59f1f483bf1437942bf9e5de1ce1c2a35cfe",
  "./light-design/rig-engine.js": "23292250b83baded93255ef6e81ad20a846df1e442e03182c7eec4449bb2ff5b",
  "./light-design/simple-lighting-model.js": "0f0cc0e4dea29901179c21a19647a3efda6655f721406f88295c0b03422e9cb4",
  "./manual-gamma/booklet.js": "448a6ad7aa9a55d3658e83c66284ae6e084b6750b431ba27cba629af5e824d6b",
  "./manual-gamma/edition-scope.js": "90f26abcb3536d84837bea98aa2618168a439461ed8d0e34fbe428bd041afaae",
  "./manual-gamma/manual-content.js": "8e3c350d3e82e0f2fc688a6345e5f5cbe8a6c8ab197fba1d41f8b665b6931eb9",
  "./manual-gamma/manual-meta.js": "da14fbd5d7a3546d4c10ad0dfe16a08f95d9ec2695f41e69219ba2441481ef69",
  "./public/ai-json/AI_MANUAL_ja.md": "c8e4734f368b905cb7746c3e0f058a6c5953e20cb8c5c889b86ee6913c97fb2c",
  "./public/ai-json/ai-json-check.browser.js": "c83254d3b609e42535af91cb0e09e85819b94414b2698aaa3a3fcec29a3fdb5f",
  "./run-of-show/timing.js": "8907a81d946ce116fc0fcc74d9b3a9155b975d4d0fcf5773e5f5622a214ad059",
  "./run.html": "f2a953bf1d325571818a78266b0000a57269ef68874ab43f427dc004f7305248",
  "./stage-audio-store.js": "2aed976663209295f777a4f522fe041987f4a1b2283e4dd5b1f7399cac510d2a",
  "./stage-backup-notice.js": "ce98a2e797a6406502218cbc8fbbe019c3133727c587b3a7f51e800c472ecd96",
  "./stage-call-grid.js": "344df68ed0963ab55df6c633353a8b53aff2bc8b0e111821386d1d5d9da33e09",
  "./stage-cue-sheet.js": "5848339bee1f5a6e1fadc3df6fc105379b9d535f6211ffdc53f6bb4e392d719a",
  "./stage-data-safety.js": "6578e9d51976ddb2ef6a2e1c806b659b91af1b4b9ba464ded3f1119571427354",
  "./stage-distribution-differences.js": "1714acf2fba04018fc2181478c579aff8e9ab4ee901960071773d5bb308da5ef",
  "./stage-element-refs.js": "c76e04b2229971d817a8dba94b1e2a71a0a630653a374518ed3b95f276ed7941",
  "./stage-field-run-checkpoint.js": "cad919e5c481d57bfcff682ae12f84cb6382ad3695ec9963c7e33587d1a01b0e",
  "./stage-field-run-console.js": "d934d4015ef14775427d6e04f03c11f491e57df2d77bda91dd1caed0574a3d55",
  "./stage-field-run-frame.js": "d5c06100c5f1cab12c4af15328c511dc79767794d4758dc3523533406b0490ff",
  "./stage-field-run-model.js": "7f37eb462ddd7be75537baed210cfc3eee1082656bb01c8b065e8e7d6ea27ca3",
  "./stage-field-run-package.js": "0457a8a444e7f50a2c456bf3a3adb910bf776c8d69d0b63853ab858a800e58f2",
  "./stage-field-run-store.js": "29835a5bf6361e6f8d511f50069836eb1f601c90d5dcb62b08a9639721d249c9",
  "./stage-field-run-transport.js": "8f7b840b011a179edade09c2cdf88efd37841c2375c80ba75b9c14880b457bfa",
  "./stage-field-run.css": "49d3b8e2cc920ed76098a0ec9752e2da41495e96696863a37c266c9bddfbd7e5",
  "./stage-file-autosave.js": "d8759b34992e64f8b3993b480ec620686a395c69464ec9fe2ec77e660993ac24",
  "./stage-first-person-loader.js": "b77948a1dd9e4b390a26b47998b727ec87f3476e0f62bf8b12628227ffc0834d",
  "./stage-fixture-body.js": "bb707894671b4174fffa2dd251142af570c14b38632e246adc7245d70a23c870",
  "./stage-front-shape.js": "aa1e8b132daa6e21abb8de694d33126940dbcc4a1c17bdd0f2b5654a570f771d",
  "./stage-i18n.ja.js": "1bc57d4ffe406a77bf31e63aad6e857aa929d2f920c6a0a6cad21adc8f55374a",
  "./stage-i18n.js": "c1a37dcc856e59436483f1408b3b74ec110c76505b57376ecb5542b1b9e5e6e1",
  "./stage-idle-motion.js": "f6da3707312d40a8e6441b722d9203742753bcf0f5dcd072479bf174ad9d47b2",
  "./stage-jog-reference.js": "c2d5952e0571a8b995bc07e0358126478941db199b95078fc3efb7da5f5ef786",
  "./stage-language-loader.js": "f0fad62eced446510b810a56ff71938c5d1a530d9dabc5b7178de8bbf45b09c0",
  "./stage-large-project-store.js": "34c85f215ae26ab1585f8d37c5dde2a5c98dc10743c3abaede15f54c5dbe6682",
  "./stage-light-eval.js": "80b8edabe0a0b9e3838c076c871b6ae20f5d3fe907e506b814bc82aff99d8400",
  "./stage-light-panel-import.js": "87b65176933f7a75373c16d6ec394bf9a108fd1cbe75aa2299663cf8e8057f54",
  "./stage-light-receiver.js": "a0ee31f95b514ba1a87adf768874ffeba6ed5c7738f014dcb0cc120fd298a8c1",
  "./stage-light-render.js": "95dbf95d7e80d1f407846f5d9cf36da42459f51715541e869a294e8456221b5f",
  "./stage-light-schedule.js": "f74c13c75db31e3ddcc31b4efecb0b897d11e69717e11cd068c856e00a238918",
  "./stage-lighting-plan-overlay.js": "ea8c9830a6fceedb562766b5af4e8b66b1658117222a757580729805080d9791",
  "./stage-lighting-plans.js": "1f007edb394c6dc8aa5a942d80e601c48badfe757630d88c85915a457b25b39a",
  "./stage-machinery.js": "a06ceb4299154cd4ad96919c4d262eb5ae56a46791ee72de3fa8425c2c560701",
  "./stage-metrics.js": "de54bb1d790e0594d3d6702ba78f7617b5f6bdd0bfe6320d1e4ca28e0ff4f2c2",
  "./stage-music-cues.js": "1569f5da540efaff17d751598f715f51d21665a49e7b97cc414e1de7a050b919",
  "./stage-panel-bottom.css": "8db9e1d10901ae85dccefd6f71aa1c950781d41d75319542a87b5b359c470829",
  "./stage-panel-columns.css": "9856142ace79e9837dad58831c13f2b6c02e5c86ebeac05c93d4ee3d1e1a1710",
  "./stage-performer-body.js": "afc70c47cb786464f13e344fdb4b911455e4f9762e363918ad4f2dc115fec2e7",
  "./stage-performer-contour.js": "9b0dddc1feb7f940655ba11d2b01ba28c0f23118b80054347a61118585617d97",
  "./stage-performer-motion.js": "54ae6087eaf4e21139718fa024ed43853b65506e020172ecb2006a454afa83b6",
  "./stage-plan-fit.js": "c7ef1a0fd6974528cc5faeed9f62cd2a7e24dc6016a02c45fd0afceb8c0167d4",
  "./stage-point-source.js": "301d0cec5d0377f2f5dcd20855a7e713b3866d704a961f2e1e484407fb1b3ff7",
  "./stage-pose-data.js": "7d81f1586bc9c05b816c197bf126ffef76600d733592fffdeca8119129f7f0ae",
  "./stage-print-export.js": "78444e3d577a53fc4699bb841d0ffaad715ebc0e0c2c45d087ace96894cda85c",
  "./stage-print-window.js": "7687925f05d59b898c1ca10b65c6a6b5c328838495e4f809f9350b2bb6a9accc",
  "./stage-project-backup-store.js": "4105fdba1be9e938027b5fd25380ec0075d8bfac26d9b0f4422d5e3e09943ae7",
  "./stage-project-bridge.js": "9e8ab20c7c929d15d0129d427e2787205edbb1889da7d497e3db433bab4dd410",
  "./stage-project-file.js": "68e0f75055bc113b2812b07cf8aba7bd8402cea76455d922b3ea6cce5c63f5c9",
  "./stage-project-library.js": "a58b518748465b0bbffb40631c709d793efa1fffe217845ac806509b79cc76a6",
  "./stage-prompt-i18n.js": "9c14c0963df5cc19ce50c597f83eb4ed968fef0d5c8dc880a750c85ec942f253",
  "./stage-prop-shapes.js": "1baa137404fb91fe46894c696b91bd7a25deb7f2e20cd3fa552278b277295fe2",
  "./stage-pwa.js": "7ccbb5fb5941d2725b3b50de388a9285b65a1f7e479d117bfe7fc0d8e78837ba",
  "./stage-q-link-model.js": "8a090f4f7b08a13337cb6c3fb7ad8e62a79cb68179a9098413def40ee63229b3",
  "./stage-q-link-owner.js": "26f908e5c711a76dad6b11161b5fc302d6bec2438e4ceffcb7e668add587d303",
  "./stage-q-link.css": "530051cc3cb4d3f74d8363c282062088ae0740b41298b3a4e7c3444f4f083478",
  "./stage-refusal.js": "0085aa449ca99fe501b7a9a247ee9550288a4ab95dfaf9e191b60743df4db866",
  "./stage-rehearsal-export.js": "d5c022663e853619b7adec53db5d14bc386192a0f1dcc2ea8a6fd264dda1b8c3",
  "./stage-reorder-motion.js": "1d0583d1231c48226ac371cf89dd7a446f4143bc5e512cdaff66d6c4aefa626f",
  "./stage-reorder-warning.js": "a0f999a4d64c00ddd54db637223c7584b8cd10c23d54c0ccbeaea9b38812d61c",
  "./stage-run-of-show-distribution.js": "150a0c9a752899e0408f0aaf0b3a878210d461b068783bf81c91689778715a8a",
  "./stage-run-of-show-files.js": "7cdf9fbb25124beb47a9ca8d51e0031bb6c8f6ced438fe281a2d8b583a8f3be0",
  "./stage-run-of-show-model.js": "c819ed7931b6c2a4f2f8669bc501b1e8d3ddbefc6e8c80c93b92ef3b622de660",
  "./stage-run-of-show-pane.js": "986c600216c9b7d9611500dbfc0f1dbe4597d6f35c2e782ce514c3d11d12024e",
  "./stage-run-of-show.css": "763313d332d78ca8d875f2732ae7c079aeab4b4caf6c12b21388b35e84cbe793",
  "./stage-runtime.js": "8918c647353e669c839cbf2c8bf7c45c2ed7ab849fbe202de4133159d1a9c1c6",
  "./stage-samples/catalog.js": "4c5ed10e525ce9074a99d5882f061c60cbc6523377a01cd2f367a176703e59e9",
  "./stage-samples/index.js": "466811dc14282d2378d8a8ae6470ae79cd354e90f3e7dd9bd1e4569c3f4dc158",
  "./stage-save-lifecycle.js": "0f524d972696fe0c05a92819222619d4bef855e7db3297808b0fa752f20feb0a",
  "./stage-scene-alternatives-ui.js": "884213e1ce464c88acb3cb4f0922e77bb21a92d84199729bd5280981a16829b5",
  "./stage-scene-alternatives.css": "17dd26ba8dc9b8285e6772d2b6b5dc6a78891957a850dd22bbe58a7da8d0499a",
  "./stage-scene-alternatives.js": "7e902cc40ded183b3a27d69a5d95dd7500914f29cc79eb66dafa050335409022",
  "./stage-scrim.js": "cc0e413ff6f39855e3c3ae90270fdf82cbced0cf4d939759d1ef63844fba502e",
  "./stage-script-editor.css": "c728c484cafdb254ffb76bb3e7f52b607c8da9f483218c6e8b299cf556c75562",
  "./stage-script-editor.js": "47c6d2c5c237aa2e97edc510df117e6aa9e5ead474f182ec7190a7307e3adcd9",
  "./stage-session.js": "654e20ea53a53f2026032df6c2e0c2ba789597062ef0ccd63527c09836fc4036",
  "./stage-set-builder.js": "492e0a4c0bd9e7be0b1776968b5e51a4637016c9e3153b01210fb9d5c06b6341",
  "./stage-set-model.js": "8a8c1966643451c7555124c67feaed931fb95c35ca771b3e4411df27f6dc2bd7",
  "./stage-shortcuts.js": "7d66bb0a4435d8fd9936460d7f4a82036f6abd0a3afcd2924228de70958fa4b0",
  "./stage-show-overview.css": "e1bf5440ff7cc01fd0e9a520c759ae21d109faea946a7bd0a5d0c4eca9bc2023",
  "./stage-show-overview.js": "4161bf82d0b1dea5146bba402e2a6f2b44a7cdce7ef88d64d9c688bcada39d90",
  "./stage-sketch.js": "e42fd2a77f01a3558f637f343d0046a129c2ed33f1b2df313c36eb4cf9c3ca9d",
  "./stage-sketch.webmanifest": "0ab8e36686ac90b28d77fce032662c29edff3f338720211f729d717220c19921",
  "./stage-storage-codec.js": "077dd1f6fe2f2b2127971b9083e4aa6c3968390c8a9b3047d59fa554472b1ac3",
  "./stage-storage-hygiene.js": "4ea309a5880f6e2bbf47d5fe47f37e2b81f65acc0404683c6164f3b8e8c35ee6",
  "./stage-storage-pressure.js": "973627ffbb2f34a99ccbda95729df1f15f1fb119927837f458193cdb2a638000",
  "./stage-storage-recovery.js": "e9654fa9a19e2559787f994a08818a15b8133a135040d8f2cafb78f325402f08",
  "./stage-study-export.js": "e02093b262bd7845a3d444cd9141d2539ba171beb69d29a6fc1a404b5e4b9e9e",
  "./stage-study-owner.js": "3b8775510938f077b58b27a90e3a175af2ca3d49d34e4021c0c2439e3907fc71",
  "./stage-study-pen.js": "449f63be4a76e12b7f1b544b157a1de6dcab20a9449303ef6d62fdb304434b0f",
  "./stage-study-reply-import.js": "e9dc8032ebbd1b10a6c63cce275ff014d973dea65b3ab7070b017be32cbfa3e0",
  "./stage-study-reply-store.js": "ca8a5d5747a3263bb11eda2653230fddc55d613ae6ee7665b7d9a726b10f59f5",
  "./stage-study-reply.js": "4fb3c09b35ee115ba714e05673257ca801621297b6f0d6281e7d8da2eb52c126",
  "./stage-study-scene-keys.js": "87e2bec0d2616bee684c2c8808df902b06258c56f8734dfb15356f6e6fc38084",
  "./stage-study-sticky.js": "d31a597be702c19d36a5b192c30862bc7f560a3587bf443b802bb5ce096b0bbb",
  "./stage-study.css": "50a149c9fee2fcbbc5ac39d2a787662924f71ae94508af20cf34d51cd8c3a62e",
  "./stage-time-domain.js": "dd79d28cd9150ecd1233278566bd8b660114a024be7b8cb0625878c15987a757",
  "./stage-timecode.css": "839eb919d6851f26c41cdb565f05272cb28218c781bf04776abeaab0cd6ec0cc",
  "./stage-timecode.js": "7e94575752046f881ead5b60c0eb1a6845a4d5f31d7385046e68e5d91b0a73fd",
  "./stage-timeline.js": "5b4d600047b41f62d5e2f37476f40cedcdd1969763dc4e2341fe811ba996dba1",
  "./stage-tool-themes.js": "2bdd54acb7e5e0ddbb4d877467dacd0c5509b6de26724391f05957bc2dcd27f1",
  "./stage-usage.js": "a0aafe021cec0ee6bafa1fbdef764a499dd044ea45a747147a9b621c026f7566",
  "./stage-venue-curtains.js": "72a70f62b1099e9ec395cd90bf90d00baf7650ffc48a8034c2d4ec52e36b3114",
  "./stage-venue-editor.js": "48b1ec3ef79ba84a3eaa9f8842122d39c965145f304b61fc381c3e7f3db2aec0",
  "./stage-venue-lines.js": "cf56b94644d25f0cd9d90ff54558e4239ca119aacf78cf453504b2a3a3ae04c7",
  "./stage-venue-preview.css": "9de7f7e37ea52905ad9bd73e8c636c818e25129b197a572899991c39ccf06d2f",
  "./stage-venue-preview.js": "9b5977136256a5a918f9de01905e2a316d28184c646f8278180269105eb0feaf",
  "./stage-venue-report.js": "96bdf23d97249dc10ae9ab74ec4c3b783f58607e2138909e29c05b44dd8dcaf6",
  "./stage-venue-underlay.js": "102d21a0b717f5fed59239b7affd29f405a1a655cc82c1bcf3afebb0f4e9e43c",
  "./stage-venue-viewpoints.css": "59c8ef809b1107e28312bcd9ca86413950bbbca923c2c7772ff6d0995758ff7e",
  "./stage-venue-viewpoints.js": "7dde650fc75b1c5798e9786bb0917d66343a31854e7c606170b285aa7e657b8b",
  "./stage-venues.js": "2c327443accc261dc2f2ef1fc873f43a45b4fbda0ba7cb20ac5da08e89eb8218",
  "./stage-virtual-room.js": "0eb5dcfb591846004ff08bfe3a9275011d97950a7414ad3f68bafdcde1c19575",
  "./stage-vox-panel.css": "1963ebb7b3ea7640269c300839b88bfd7f664214958b7d5d5a2376e95a5faa14",
  "./stage-vox-panel.js": "4fe30f1118e638c1e355ccb7eef12f4a9698f9664a863cac1756b34f922d3ed2",
  "./stage-web-analytics.js": "d5f98f2e51b0be8e633eb22f56a1600087c57014c615dcf074163ca7065c811e",
  "./stage-welcome.css": "28793f7a96d06a074e560421fd0ac4a6e38049453cda095b1d19cdf2d5f06250",
  "./stage-welcome.js": "3ac55ec97b704d95ea57fee15d3f98c84784f47ace496d00e600fa35ecace91c",
  "./stage.html": "d29296aafd70f280372c320f8a50f767ba81679738650f6aff8f6bafbf31205c",
  "./storage-recovery-ui.js": "1e8dc0ed3910204fa7755b0d0cdd5f5bf071b7ccf43e9c42fc1fedc14e5c8d01",
  "./storage-recovery.html": "223c7d1f7de76f2d18b710ec3c0ebb072003896478b7b3fe3fffb16ec5b1ed3f",
  "./style.css": "ef34c66bde5878a4a0e3f27a37b99522bd73f2c15e76f6d4492284b04de0a015",
  "./stage-bundle-head-runtime.e0cf1b462ca5fbd2b8666423413b469a0a73bce698f0d916dfdf3c2897105e77.js": "e0cf1b462ca5fbd2b8666423413b469a0a73bce698f0d916dfdf3c2897105e77",
  "./stage-bundle-head-edition.f0d9e5d1d565912adeefb578db83b76ee3e1789a89240b80660c1c06c3b97b51.js": "f0d9e5d1d565912adeefb578db83b76ee3e1789a89240b80660c1c06c3b97b51",
  "./stage-bundle-head-light.97a059967d9e4417626aa854852f1e1f328f0bce9533e66c1a0c8f95f2685162.js": "97a059967d9e4417626aa854852f1e1f328f0bce9533e66c1a0c8f95f2685162",
  "./stage-bundle-body-before-manual.0982d224d5207c0c05c2acf5bcd7889a96d0b2f9ea77176153f626096b59cb32.js": "0982d224d5207c0c05c2acf5bcd7889a96d0b2f9ea77176153f626096b59cb32",
  "./stage-bundle-manual-scope.0537abee0b7acb692a76a4ed031825da3d1dc47c68cd17fe0346015a0099b5c3.js": "0537abee0b7acb692a76a4ed031825da3d1dc47c68cd17fe0346015a0099b5c3",
  "./stage-bundle-manual-meta.fa3257931ba2a70b41209327d7bbe7a13b840020a664849a05e946a4e78faa44.js": "fa3257931ba2a70b41209327d7bbe7a13b840020a664849a05e946a4e78faa44",
  "./stage-bundle-body-before-language-1.235d78bb78fc09177f3c6e38515c80ade974210cd3378e68c2b6d4476dd1cd2f.js": "235d78bb78fc09177f3c6e38515c80ade974210cd3378e68c2b6d4476dd1cd2f",
  "./stage-bundle-body-before-language-2.3492c318153e08fbb3e30146a1fd7baeebbe38f5aed4a0f33210252f8145c602.js": "3492c318153e08fbb3e30146a1fd7baeebbe38f5aed4a0f33210252f8145c602",
  "./stage-bundle-body-before-language-3.c3670eb37f9d06bbbed5d20727e22425b240c3b11f1c307a25522992c463b603.js": "c3670eb37f9d06bbbed5d20727e22425b240c3b11f1c307a25522992c463b603",
  "./stage-bundle-language-loader.0f593f9d1af4ca153f257c10ffb6fe1df57dbec4e09fbf70836618e9fe8fc3b9.js": "0f593f9d1af4ca153f257c10ffb6fe1df57dbec4e09fbf70836618e9fe8fc3b9",
  "./stage-bundle-body-after-language.32721e9354bc6048c1c74ebaffe82e7d8df353cea0a8334e6fb3cd51fcf20b68.js": "32721e9354bc6048c1c74ebaffe82e7d8df353cea0a8334e6fb3cd51fcf20b68",
  "./stage-bundle-body-after-field-css-1.c5038eaa765f8cf1290138bb307030a113b6a560492633d5e554e27da62a3014.js": "c5038eaa765f8cf1290138bb307030a113b6a560492633d5e554e27da62a3014",
  "./stage-bundle-body-after-field-css-2.bec39f12e3df29b217a67942679c238c6c9224b1e0a770049eaef90e5df79eb0.js": "bec39f12e3df29b217a67942679c238c6c9224b1e0a770049eaef90e5df79eb0",
  "./stage-bundle-body-after-field-css-3.80fb1161611b5e9a2dfbb855101ff8198e9bfc48c57f13ddc03e148e58dec66c.js": "80fb1161611b5e9a2dfbb855101ff8198e9bfc48c57f13ddc03e148e58dec66c",
  "./stage-bundle-base.a29b6e9b503758e9a82c4fdcefc3613d3cc0621aeb8c79d17f6e1af4b59d66b9.css": "a29b6e9b503758e9a82c4fdcefc3613d3cc0621aeb8c79d17f6e1af4b59d66b9",
  "./stage-bundle-head-before-light.8fbf3989eb440fb8eb0b325effb52617d183674c0bd5dbcd176f51c9e1eb0a14.css": "8fbf3989eb440fb8eb0b325effb52617d183674c0bd5dbcd176f51c9e1eb0a14",
  "./stage-bundle-head-after-light.0221218f31ac43b4961f8733b15b712103193c5dd49107d3931a74d6528ef0cb.css": "0221218f31ac43b4961f8733b15b712103193c5dd49107d3931a74d6528ef0cb",
  "./stage-bundle-field.2395704228c5db1d3d1f91c21e50c89839b8d2563dc536f62e7904aeed0cdad0.css": "2395704228c5db1d3d1f91c21e50c89839b8d2563dc536f62e7904aeed0cdad0",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-large.shosai-light-design.json": "1f7e6cfbe8fc4aeaebfb98091927975bdd5b70abee01732a8507abb1f9b15f80",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-lighting-presets-v1.json": "8dd39b8eb9e72c633e35b7c2fe40030d384ea122a935c5b95d73a7b44750c0fb",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-mid.shosai-light-design.json": "803b4189294cb4199b3849e17b658a965e3363eb3cb9bcd38f985bd7ea276e7a",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-small.shosai-light-design.json": "4b47f2cbdb53f808e177fccff5cd469bb5ffdeb5131d59f04f548df233cfc670",
  "./light-design/app.js": "59b0d9ad15b2bc24c9fcdfb9487f892c7e7c1cc02fa99deda8138eeb9c196536",
  "./light-design/assist.js": "50cee42d026114b933d129dbcedb3f7b127accac9b974e81d46e644d05873bf0",
  "./light-design/embed.css": "6d8b836c19f9fa803297d03d9d8edec73da2ea8ffa1dc504474f891b26997abf",
  "./light-design/embed.js": "bc54698158f644e4ea3d656de076181d6537d8c5ebb24e467760d97ef98a4d35",
  "./light-design/index.html": "2eb6a4760df7543eaf27a0a4284b56abe1e7ccfcc400ad0e514184b403841780",
  "./light-design/laser-effects-ui.js": "d54086b10aa3f0002e8f83875124a1a96d36f9abb391e612ebae3cf119c21b20",
  "./light-design/light-presets-ui.js": "f9e82f4c3310e45a565f8893804e1d7c990f494625265c85121013f41b56a80c",
  "./light-design/light-presets.js": "fb83c21851b59cbedbdc14bd1cf027c8f2486542136e447c1ea231de7e4a1551",
  "./light-design/part-lighting-flow.js": "465628fab74644d4f742d7eb8136ee25a1603029eb6790d5a204715bf04efdf4",
  "./light-design/part-lighting-model.js": "a809aa65d8729242423b1f863afcb5ed00aba654a0c35783636aee6297aeabd6",
  "./light-design/position-names-ui.js": "e9bae01b62cbbc6940a2c6e636cb400167ee9ac1cd5303f53917438bbcb7ff82",
  "./light-design/position-names.css": "f92fa6115c7f8c6fcab0094bb3772e6c4de4203052e6c25b6b64193a4b50ddd4",
  "./light-design/position-placement-ui.js": "5575f6cd6dae18301951cfe264835343958010686d6538eab3d60d1e27e76b94",
  "./light-design/selected-light-presets-engine.js": "2d523c4fa0597b84b467d4d94a93fea67caca66b0aad881e4c2d15d63b00b6c0",
  "./light-design/selected-light-presets-ui.js": "f102e610a21b4bfe66816a7582350e0080c211a240217db79564995831add835",
  "./light-design/simple-lighting-ui.js": "133e48622e3984c17d7b79b7bb49dfc5a169eac5ee04e8a36cb2afc63473808a",
  "./light-design/simple-lighting.css": "5c7d3247d929d44ca12b225013ad98ff6c7a76283013a87568335875980c3798",
  "./light-design/stage-figure.js": "1bcf924d9d12af49d733fcbf2f158c92b1795fdd62ed3bf59bb5ec1b9b76f512",
  "./light-design/ui-i18n.js": "c03d35abfb65aa6d2536c59444efbd6a21eabf212e32c8569e27765abf1ddc05",
  "./light-design/volume-light.js": "a18410732f103395036d02a903bc5d357e9d442469ba3081f7f71ad93e2654f5",
  "./stage-set-render.js": "f50cacd9bf6272e78ed90203439d1245da13411a40fbc58f3ecf60feb042434d",
  "./formation/presets/editor.css": "55c5fb3b2210946a00950d20b8d9aeb94cd178f13c2ea01397479491ffb20e58",
  "./formation/presets/editor.html": "d657feb0c62c5c7bac5a7a4bb90a68f2c7ebee1f2f060a48744fb3e93537862b",
  "./formation/presets/editor.js": "968352ff812739b1f186048a03277cab8d96d35d5c1aacd0210e45e7bf52c16f",
  "./gamma-ui-i18n.ko.js": "f48754306c41a2e2f24333a2d1a09d173304614564a9f8c4c0b6684ccfaaa9ee",
  "./stage-i18n.ko.js": "ef9c75e2cf4821d1369942ec4c8acd4801734ac7dafb0cf0617320b0bb039374",
  "./stage-i18n.zh-Hans.js": "3665a93b0086d4e71936aec4c7028bce93f9fee547a1353a149da42c8a66ea4b",
  "./stage-i18n.zh-Hant.js": "5555b72148207df6a8178a0ae932d4e285a0f37d95594c24c5e14ff58a60a9b5",
  "./manual-gamma/index.html": "5fbcb9935c5e83441f66337634b60fecc876d328e0cd6be34331dddb3fb9917a",
  "./manual/manual-content.js": "d079d7c5546410974e7bd7f66943ce76916bcecfbc880a3ce13e23bdbbe488e6",
  "./manual/manual-page.js": "30034efb5f6c06d7b2a1f8e9f78b06e8a6303a97762ca26374f828e954080134",
  "./manual/manual.html": "f9abb4cf81ab9ae8f1b2491fc2c6c400cf64d3490faa1b2101d3424298387625",
  "./manual/quick-en.html": "27d9b6b94a288c183bb2051a661c30990548ad5135897f92d0205fef4231dae2",
  "./manual/quick-en.js": "c280816d754f60b43f67ef81fba0117338f7059b4215b52589ca2ee7e008e3d6",
  "./manual/quick.html": "23163d53c313535fccb85e5c5d5a8a409694dc3feae0218c87ed9ed5b3e3e98e",
  "./manual/quick.js": "c280816d754f60b43f67ef81fba0117338f7059b4215b52589ca2ee7e008e3d6",
  "./run-of-show/distribution.js": "307335e4156318a0928bd382937eb83c189ff00cb800bd310047945fd315e40f",
  "./run-of-show/editor.css": "00eb70d9378d1937037723847de362e2d8467f0458f50636df95f5476f80a9b8",
  "./run-of-show/editor.js": "173d025610330c15d8d48640536bb04046a49061d24d650e734fb4d09c7bdb5b",
  "./run-of-show/images.js": "491a472fb91d1650cff1af4513c7ae4c774ef6efb8219c6e2c51460f4bea63ce",
  "./run-of-show/index.html": "53cd31dc6242bee90760b98fa0bfeb4fef75c52b4c4770079dee8b7b8cc54c69",
  "./run-of-show/layout.js": "a390eaa1ba7e72fcc886d01b64b057cb9714fbf8880a1344d589909ace39d650",
  "./run-of-show/pagination.js": "e1c0b66af7d1d1a6fed74b06e45b56e5d71239ed10bb7b6f3bc89d6aefd7f07a",
  "./run-of-show/panels.js": "b019b340aee5d9b9781b2809576d972465633a08fb77937c6e50682bf8f25271",
  "./run-of-show/paper-edit.js": "a8580420bff0f5c6243c74aa78a3d1a62635f11a60585914b800ccffca115423",
  "./run.css": "993ef0b5b7f7102b7205951b382bb29e99917faef2d1af76128cba09367fa2cc",
  "./stage-drive-backup-browser.js": "7eaa72b92547faca6ec9f8cf3f7e2d75ba9d39d4850ebf736bc19d3a7f8f4f89",
  "./stage-drive-backup-controller.js": "7016021d378d0b6a93b194157bba131a60e63456e20ac2ffa667c9e2e2ca1c20",
  "./stage-drive-backup-scheduler.js": "ed91bbfc32dbd1f4e902c7480ebef6ce3e09b362be250b133e6785a04f6dceaa",
  "./stage-drive-backup-snapshot.js": "85eb56cd05e4b24fe090edd5be9b4550a97223fa8ea3028d058ba4c3ce501290",
  "./stage-drive-backup-store.js": "76fcd5832863d7afe9186d60719f30d809bf3246a0428e25e606ad4a569d5445",
  "./stage-drive-backup-ui.js": "51f07eb9a6c9ba596ad9e4b9b9ffdbdbd8cf0fa039bd6cbaf36aabd212daa3e8",
  "./stage-work-folder-ui.js": "af37fe65ba0cae1025826f2845d0ae7cc2ec2d96d450e4c46bec3c0af3df499c",
  "./stage-work-folder.js": "be42a68db6c92d93b86943c8462f0b5e0b70d6142e71ba10b4a5d44336bac546",
  "./stage-first-person.js": "e34906b9c0dbf552134b03bcb11a322ca9b3e8cfcd30dbab94371cffd4ec620b",
  "./stage-samples/midsummer-rehearsal.json": "95d65f1f6f791de53fe4742a73ede344d657fd7f2d587e0dcf229170b9c37f0f",
  "./stage-samples/romeo-juliet-cued.json": "8e9d12d536cda3da514b596b970aa6109a23f995acfe84b809f98c7edd039f3a",
  "./stage-samples/romeo-juliet-second.json": "c1d55cb31d0f14bc41f0cdea2b70ecda9a647007db69c55bf183c98694da80ce"
};
const VERIFY_SHELL = APP_SHELL_DIGESTS !== null;
const SEALING = APP_SHELL_SEAL !== "";
const APP_SHELL_ENTRIES = ["./stage.html", "./company.html", "./run.html", "./storage-recovery.html"];
const APP_SHELL_WARM_URLS = SEALING || VERIFY_SHELL
  ? APP_SHELL_CORE.filter(url => !APP_SHELL_ENTRIES.includes(url))
  : APP_SHELL_CORE;
/* 配信層（Cloudflareの静的アセット）は /stage.html を /stage へ307で送る。
   PWAの入口は /stage.html だが、リダイレクト後の姿 /stage も同じ画面として扱う。 */
const STAGE_PATHS = new Set([
  new URL("./stage.html", self.location.href).pathname,
  new URL("./stage", self.location.href).pathname,
  new URL("./company.html", self.location.href).pathname,
  new URL("./company", self.location.href).pathname,
  new URL("./run.html", self.location.href).pathname,
  new URL("./run", self.location.href).pathname,
]);
const STORAGE_RECOVERY_PATH = new URL("./storage-recovery.html", self.location.href).pathname;
const SHELL_DIRECTORY = new URL("./", self.location.href).pathname;
const FORMATION_EDITOR_PATH = new URL("./formation/presets/editor.html", self.location.href).pathname;
const LIGHT_EDITOR_PATH = new URL("./light-design/index.html", self.location.href).pathname;
const RUN_OF_SHOW_EDITOR_PATH = new URL("./run-of-show/index.html", self.location.href).pathname;
const APP_SHELL_URLS = new Set(APP_SHELL.map((path) => new URL(path, self.location.href).href));
const APP_SHELL_PATHS = new Set(APP_SHELL.map((path) => new URL(path, self.location.href).pathname));
const shellPath = url => url.split("?", 1)[0];
const shellAliases = new Map();
for (const url of APP_SHELL) {
  const path = shellPath(url);
  if (!shellAliases.has(path)) shellAliases.set(path, []);
  shellAliases.get(path).push(url);
}
const shellKeys = new Map(APP_SHELL.map(url => [new URL(url, self.location.href).href, url]));
// R-4（本人決定 2026-12-13 の1）: 照明・進行表・フォーメーションの画面は、本体が要求した版の本文だけを返す。
// 版がそろわない時は編集画面を起動せず、理由の案内だけを返す（フォーメーションは同じ型として 12-13 に追加決定）。
const VERSION_PINNED_GROUPS = new Set(["light", "runOfShow", "formation"]);
// 案（文言は下書き・本人確認前）。
const FEATURE_VERSION_TEXT = {
  "ja": "この画面の版が本体と一致しないため、開いていません。保存済みのショーは変更していません。保存と控えを確かめてから、ご自分で開き直してください。",
  "en": "This screen's version does not match the main app, so it has not been opened. Your saved show has not been changed. Check your saves and backups, then reopen the app yourself.",
  "ko": "이 화면의 버전이 본체와 일치하지 않아 열지 않았습니다. 저장된 공연은 변경하지 않았습니다. 저장과 백업을 확인한 뒤 직접 다시 열어 주세요.",
  "zh-Hans": "此画面的版本与主程序不一致，因此未打开。已保存的演出未作更改。请确认保存和备份后，自行重新打开。",
  "zh-Hant": "此畫面的版本與主程式不一致，因此未開啟。已儲存的演出未作更改。請確認儲存和備份後，自行重新開啟。"
};
// R-5（本人決定 2026-12-13 の2）: 旧版・版不明の画面が開いている間は旧版の部品を消さない。
// 画面は stage-pwa.js から読み込んだ URL を答える。答えない画面は版不明として扱う。
const CLIENT_SHELL_QUERY_MS = 2000;
const SELECT_STYLE_ALIAS = "?v=20261012-select-local";
const SHELL_BUNDLE = /^stage-bundle-[^/]+\.[0-9a-fA-F]{64}\.(?:js|css)$/;

function responseMime(response) {
  return (response.headers.get("Content-Type") || "").split(";", 1)[0].trim().toLowerCase();
}

function cleanResponse(bytes, headers) {
  return new Response(bytes, { status: 200, statusText: "OK", headers });
}

async function sha256Hex(bytes) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function matchesShellDigest(url, bytes) {
  const digest = APP_SHELL_DIGESTS[shellPath(url)];
  return typeof digest === "string" && await sha256Hex(bytes) === digest;
}

async function verifiedShellCopy(url, response) {
  try {
    if (response?.status !== 200) return;
    const bytes = await response.arrayBuffer();
    if (await matchesShellDigest(url, bytes)) return cleanResponse(bytes, response.headers);
  } catch (_) {
    // A missing or unreadable body is an incomplete shell asset.
  }
}

async function currentShellMatch(cache, url, request = url) {
  const response = await cache.match(request);
  return VERIFY_SHELL ? verifiedShellCopy(url, response) : response;
}

const shellWrites = new Map();
async function writeVerifiedCopies(cache, path, response) {
  if (shellWrites.has(path)) return shellWrites.get(path);
  const write = (async () => {
    for (const alias of shellAliases.get(path)) {
      if (!await currentShellMatch(cache, alias)) await cache.put(alias, response.clone());
    }
  })();
  shellWrites.set(path, write);
  try { await write; } finally { shellWrites.delete(path); }
}

function expectedShellURL(url, response) {
  const expected = new URL(url, self.location.href);
  const actual = new URL(response.url);
  return actual.origin === expected.origin && (actual.pathname === expected.pathname
    || (expected.pathname.endsWith(".html") && actual.pathname === expected.pathname.slice(0, -5))
    || (expected.pathname.endsWith("/index.html") && actual.pathname === expected.pathname.slice(0, -10)));
}

const shellRepairs = new Map();
async function repairShellAsset(cache, url) {
  const path = shellPath(url);
  if (shellRepairs.has(path)) return shellRepairs.get(path);
  const repair = (async () => {
    const aliases = shellAliases.get(path);
    // One SW-originated reload per path per attempt, including all canonical aliases.
    const target = aliases.find(alias => alias.includes("?v=")) || aliases[0];
    let response;
    try {
      if ((await Promise.all(aliases.map(alias => currentShellMatch(cache, alias)))).every(Boolean)) return {};
      response = await fetch(target, { credentials: "same-origin", cache: "reload" });
      if (!response.ok) return { failure: response };
      if (!expectedShellURL(target, response)) return {};
      const copy = SEALING && APP_SHELL_ENTRIES.includes(target)
        ? await sealed(target, response) : await verifiedShellCopy(target, response);
      if (copy) {
        await writeVerifiedCopies(cache, path, copy).catch(() => {});
        return { copy };
      }
    } catch (_) {
      // A failed repair leaves this path missing and the previous shell usable.
    }
    return {};
  })();
  shellRepairs.set(path, repair);
  try { return await repair; } finally { shellRepairs.delete(path); }
}

function hasEntrySeal(html, expected) {
  // Scan HTML tags without counting examples in comments, scripts or quoted attributes.
  const tags = /<!--[\s\S]*?(?:-->|$)|<(\/?[a-z][\w:-]*)(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
  let hasSeal = false;
  let hasEnd = false;
  for (let tag; (tag = tags.exec(html));) {
    const name = tag[1]?.toLowerCase();
    if (name === "/html" && tag[0].toLowerCase() === "</html>") hasEnd = true;
    if (name === "meta") {
      const attributes = new Map();
      const source = tag[0].slice(5).replace(/\/?\s*>$/, "");
      const pattern = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
      for (const [, attribute, double, single, bare] of source.matchAll(pattern)) {
        const key = attribute.toLowerCase();
        if (!attributes.has(key)) attributes.set(key, double ?? single ?? bare);
      }
      if (attributes.get("name")?.toLowerCase() === "gamma-shell-seal") {
        if (hasSeal || attributes.get("content") !== expected) return false;
        hasSeal = true;
      }
    }
    if (["script", "style", "title", "textarea"].includes(name)) {
      const end = new RegExp("</" + name + "\\s*>", "gi");
      end.lastIndex = tags.lastIndex;
      tags.lastIndex = end.exec(html) ? end.lastIndex : html.length;
    }
  }
  return hasSeal && hasEnd;
}

async function sealed(entry, response) {
  try {
    if (response.status !== 200 || ["opaque", "opaqueredirect", "error"].includes(response.type)) return;
    const finalUrl = new URL(response.url);
    const pathname = new URL(entry, self.location.href).pathname;
    if (finalUrl.origin !== self.location.origin
      || (finalUrl.pathname !== pathname && finalUrl.pathname !== pathname.slice(0, -5))) return;
    if (responseMime(response) !== "text/html") return;
    const bytes = await response.arrayBuffer();
    if (hasEntrySeal(new TextDecoder().decode(bytes), APP_SHELL_SEAL + " " + entry.slice(2))
      && (!VERIFY_SHELL || await matchesShellDigest(entry, bytes))) {
      return cleanResponse(bytes, response.headers);
    }
  } catch (_) {
    // A broken stream or malformed response cannot replace a cached entry.
  }
}

async function putSealedEntry(cache, entry, response) {
  const copy = await sealed(entry, response);
  if (!copy) return false;
  if (VERIFY_SHELL) await writeVerifiedCopies(cache, entry, copy);
  else await cache.put(entry, copy);
  return true;
}

async function fetchSealedEntry(cache, entry) {
  const response = await fetch(entry, { credentials: "same-origin", cache: "reload" });
  await putSealedEntry(cache, entry, response);
}

async function storeOfferedEntry(data) {
  try {
    const { entry, status, redirected, url, headers, body } = data;
    if (!APP_SHELL_ENTRIES.includes(entry) || typeof redirected !== "boolean" || typeof url !== "string"
      || !(body instanceof ArrayBuffer) || !Array.isArray(headers)
      || !headers.every(pair => Array.isArray(pair) && pair.length === 2
        && typeof pair[0] === "string" && typeof pair[1] === "string")) {
      return false;
    }
    const copy = await sealed(entry, { status, redirected, url, headers: new Headers(headers), arrayBuffer: () => body });
    if (!copy) return false;
    const cache = await caches.open(CACHE_NAME);
    await cache.put(entry, copy);
    return true;
  } catch (_) {
    return false;
  }
}

let entryJob = null;
async function ensureEntries(cache) {
  if (entryJob) return entryJob;
  entryJob = Promise.allSettled(APP_SHELL_ENTRIES.map(async entry => {
    if (!(await cache.match(entry))?.ok) await fetchSealedEntry(cache, entry);
  }));
  try { await entryJob; } finally { entryJob = null; }
}

/* 保存するときは「リダイレクトを経ていない素の応答」に写し直す。
   /stage.html は配信層が /stage へ307で送るため、素直に保存すると redirected の印が
   付いた応答が残る。ブラウザは**画面遷移への応答にリダイレクト済みの保存物を使うことを
   仕様で拒む**ので、印が付いたままだとオフラインで「ページを開けません」になる
   （2026-08-24 実機で発生。キャッシュは有るのに開けない、という症状のときはまずこれを疑う）。 */
async function putCleanCopy(cache, url) {
  const response = await fetch(url, { credentials: "same-origin", cache: "reload" });
  if (!response.ok) return;
  if (!response.redirected) {
    await cache.put(url, response);
    return;
  }
  const body = await response.arrayBuffer();
  await cache.put(url, new Response(body, {
    status: 200,
    statusText: "OK",
    headers: response.headers,
  }));
}
const fillShellAsset = VERIFY_SHELL ? repairShellAsset : putCleanCopy;

/* かつては cache.addAll(APP_SHELL) を使っていた。addAll は1件でも失敗すると全体を拒否し、
   Service Workerのインストールごと落ちる。ホーム画面へ追加したPWAでは、Service Worker文脈の
   取得にBasic認証が乗らず全件401になり、オフラインが一切効かなかった（2026-08-24 実機で確認。
   同じ端末のSafariタブでは動いていたので、PWA固有の文脈差と判明）。

   そこで install では「取れたものだけ保存する」に変えた（クッキー方式へ移行した今は
   SW文脈の取得にもクッキーが乗るので、ここで全件取れる見込み）。配布版の取りこぼしは
   一覧の要求と準備通知で SW が再取得する。
   ★ここを addAll へ戻さないこと。addAll は redirected の印も剥がせない。 */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(APP_SHELL_CORE.map(url =>
        !VERIFY_SHELL && SEALING && APP_SHELL_ENTRIES.includes(url) ? fetchSealedEntry(cache, url) : fillShellAsset(cache, url))))
      .then(() => caches.open(CACHE_NAME))
      .then((cache) => hasCompleteAppShell(cache))
      // 途中で通信が切れた更新を、使えている旧版へ上書きしない。
      // 完全なapp shellを用意できたときだけ新しいWorkerへ切り替える。
      .then((ready) => { if (ready) return self.skipWaiting(); })
  );
});

async function hasCompleteAppShell(cache) {
  const entries = await Promise.all(APP_SHELL_CORE.map(url => currentShellMatch(cache, url)));
  return entries.every(response => response?.ok);
}

/* 旧Workerが保存したapp shellは、更新が完成するまで非常用として残す。
   新版が空のままactivateされると、通信不能の端末は次の起動時に画面もJSも失う。
   現在のshellが揃ったことを確認できた時だけ片付ける。 */
function olderShellName(key) {
  const previous = /^stage-sketch-gamma-(?:pwa|shell)-v(\d+)(?:-[a-z0-9]+(?:-[a-z0-9]+)*)?$/.exec(key);
  const current = /^stage-sketch-gamma-(?:pwa|shell)-v(\d+)(?:-[a-z0-9]+(?:-[a-z0-9]+)*)?$/.exec(CACHE_NAME);
  return previous && current && Number(previous[1]) < Number(current[1]);
}
async function hasCompleteGroup(cache, group) {
  if (!Object.hasOwn(APP_SHELL_GROUPS, group)) return false;
  const urls = APP_SHELL_GROUPS[group];
  return (await Promise.all(urls.map(url => currentShellMatch(cache, url)))).every(response => response?.ok);
}
const groupJobs = new Map();
async function ensureGroup(group) {
  if (!Object.hasOwn(APP_SHELL_GROUPS, group) || group === 'samples') return { group, ready: false, unsupported: true };
  if (groupJobs.has(group)) return groupJobs.get(group);
  const job = (async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(APP_SHELL_GROUPS[group].map(async url => {
      if (VERIFY_SHELL || !(await cache.match(url))?.ok) await fillShellAsset(cache, url);
    }));
    return { group, ready: await hasCompleteGroup(cache, group) };
  })();
  groupJobs.set(group, job);
  try { return await job; } finally { groupJobs.delete(group); }
}
async function inheritExactAsset(cache, url, response) {
  if (!response?.ok) return false;
  if (VERIFY_SHELL) {
    const copy = await verifiedShellCopy(url, response);
    if (!copy) return false;
    await writeVerifiedCopies(cache, shellPath(url), copy);
  } else {
    await cache.put(url, response.clone());
  }
  return true;
}
// __opened-groups のようなフラグを信じず、旧キャッシュの実際の全パスを確認する。
async function inheritOpenedGroups(previousNames, current) {
  for (const [group, urls] of Object.entries(APP_SHELL_GROUPS)) {
    if (group === 'samples') {
      // 見本は1本ずつ取得する。開かなかった本文を更新時に先読みしない。
      for (const name of previousNames) {
        const previous = await caches.open(name);
        const previousRequests = await previous.keys();
        for (const url of urls) {
          if ((await currentShellMatch(current, url))?.ok) continue;
          const exact = await previous.match(url);
          if (await inheritExactAsset(current, url, exact)) continue;
          const target = new URL(url, self.location.href);
          if (!target.pathname.endsWith('.json')) continue; // 旧全件キャッシュの JS は開いた証拠ではない。
          const opened = previousRequests.find(request => new URL(request.url).pathname === target.pathname);
          if (!opened || !(await previous.match(opened))?.ok) continue;
          // 開いた本文の版だけ取り直す。失敗したら旧キャッシュを保持して更新を完了扱いにしない。
          try { await fillShellAsset(current, url); } catch (_) { return false; }
          if (!(await currentShellMatch(current, url))?.ok) return false;
        }
      }
      continue;
    }
    for (const name of previousNames) {
      const previous = await caches.open(name);
      const paths = new Set((await previous.keys()).map(r => new URL(r.url).pathname));
      if (group === 'language') {
        // B-3 caches a subset of languages. Carry each actually used asset;
        // requiring the whole group would discard Korean-only offline use.
        for (const url of urls) {
          if ((await currentShellMatch(current, url))?.ok) continue;
          const parsed = new URL(url, self.location.href);
          if (!paths.has(parsed.pathname)) continue;
          const oldRequest = (await previous.keys()).find(r => new URL(r.url).pathname === parsed.pathname);
          if (!(await previous.match(oldRequest))?.ok) continue;
          const exact = await previous.match(url);
          if (parsed.searchParams.has('v') && await inheritExactAsset(current, url, exact)) continue;
          try { await fillShellAsset(current, url); } catch (_) { /* Keep the previous cache on failure. */ }
          if (!(await currentShellMatch(current, url))?.ok) return false;
        }
        continue;
      }
      // 段階1より前の全件キャッシュには gamma 冊子の入口が無かった。既存4件の実在で引き継ぐ。
      // v0.3.30の取得済み進行表には追加前のrun.cssがない。旧9資産の実在で判定し、
      // 新しいCSSを含む全体の補充に成功するまで旧shellは残す。
      const legacyUrls = urls.filter(u => u !== './manual-gamma/index.html' && !(group === 'runOfShow' && /^\.\/run\.css(?:\?|$)/.test(u)));
      if (!legacyUrls.every(u => paths.has(new URL(u, self.location.href).pathname))) continue;
      const previousRequests = await previous.keys();
      const usablePaths = new Set();
      for (const request of previousRequests) if ((await previous.match(request))?.ok) usablePaths.add(new URL(request.url).pathname);
      if (!legacyUrls.every(u => usablePaths.has(new URL(u, self.location.href).pathname))) continue;
      // 同じ版付き URL は HTML も含め通信なしで写す。版なし資産は新版を取得する。
      await Promise.allSettled(urls.map(async url => {
        if ((await currentShellMatch(current, url))?.ok) return;
        const parsed = new URL(url, self.location.href);
        const reusable = parsed.searchParams.has('v');
        const exact = reusable && await previous.match(url);
        await inheritExactAsset(current, url, exact);
      }));
      const result = await ensureGroup(group);
      // 引き継ぎが未完了なら旧版を残し、次の起動・機能利用時に再試行する。
      if (!result.ready) return false;
      break;
    }
  }
  return true;
}
// True when a page reports a versioned shell URL or bundle that this SW does not list,
// or when its answer is missing or malformed.
function needsPreviousShell(urls) {
  if (!Array.isArray(urls)) return true;
  return urls.some(value => {
    let url;
    try { url = new URL(value); } catch (_) { return false; }
    if (url.origin !== self.location.origin || !url.pathname.startsWith(SHELL_DIRECTORY)) return false;
    url.hash = "";
    if (APP_SHELL_URLS.has(url.href)) return false;
    if (url.search === SELECT_STYLE_ALIAS && url.pathname.endsWith("/gamma-select.css")) return false;
    if (APP_SHELL_PATHS.has(url.pathname)) return url.searchParams.has("v");
    return !url.search && SHELL_BUNDLE.test(url.pathname.slice(SHELL_DIRECTORY.length));
  });
}
// A suspended worker may not run its timers. Every cleanup trigger also ends
// queries older than the limit, so one silent window cannot hold cleanup forever.
const pendingShellQueries = new Set();
function expireShellQueries() {
  const now = Date.now();
  for (const query of pendingShellQueries) if (now - query.started >= CLIENT_SHELL_QUERY_MS) query.finish(null);
}
function askPageShellUsage(client) {
  return new Promise(resolve => {
    let channel;
    const query = { started: Date.now() };
    const finish = value => {
      if (!pendingShellQueries.delete(query)) return;
      clearTimeout(timer);
      try { channel?.port1.close(); } catch (_) { /* closed */ }
      resolve(value);
    };
    query.finish = finish;
    pendingShellQueries.add(query);
    const timer = setTimeout(() => finish(null), CLIENT_SHELL_QUERY_MS);
    try {
      channel = new MessageChannel();
      channel.port1.onmessage = event => finish(event.data?.type === "stage-shell-usage" ? event.data.urls : null);
      client.postMessage({ type: "stage-shell-usage" }, [channel.port2]);
    } catch (_) {
      finish(null);
    }
  });
}
// Top-level app pages only; their frames are reported by the page itself.
async function openPagesNeedPreviousShell() {
  let clients;
  try {
    clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  } catch (_) {
    return true;
  }
  const pages = clients.filter(client => {
    if (client.frameType === "nested") return false;
    try {
      const url = new URL(client.url);
      return url.origin === self.location.origin
        && (STAGE_PATHS.has(url.pathname) || url.pathname === STORAGE_RECOVERY_PATH);
    } catch (_) {
      return false;
    }
  });
  const answers = await Promise.all(pages.map(askPageShellUsage));
  return answers.some(needsPreviousShell);
}

// Each trigger (activate, app-shell-ready, ensure-group) gets an evaluation that
// starts after it: a trigger during a running cleanup queues one more pass
// instead of reusing answers collected before it (e.g. before an old tab closed).
let cleanupJob = null;
let cleanupRequested = false;
function removePreviousCachesWhenReady() {
  expireShellQueries();
  cleanupRequested = true;
  if (cleanupJob) return cleanupJob;
  cleanupJob = (async () => {
    let result = false;
    try {
      while (cleanupRequested) {
        cleanupRequested = false;
        result = await removePreviousCachesOnce();
      }
      return result;
    } finally {
      cleanupJob = null;
    }
  })();
  return cleanupJob;
}
// While this worker waited, a page of an earlier version could put its controller's cached copy
// of an unversioned shell URL (company.html, run.html, gamma-assist-check.js ...) into this cache:
// the earlier stage-pwa.js asks the waiting worker for its cache name (sw-interrupted-update,
// 2026-12-13; owner approved 2026-12-14). Before the previous caches go, reload every unversioned
// entry whose bytes equal a previous copy. Any failed reload keeps the previous caches.
// Unchanged files reload too (same bytes); the verified distribution checks digests instead.
// The bytes each URL was last reloaded with in this worker's life. A later cleanup
// trigger skips the URL only while the cache still holds exactly those bytes, so an open earlier
// page causes no repeated reloads, yet a stale copy it writes again is reloaded again.
const reloadedShellCopies = new Map();
async function refreshCopiedUnversioned(cache, previousNames) {
  if (VERIFY_SHELL || !previousNames.length) return true;
  const previous = await Promise.all(previousNames.map(name => caches.open(name)));
  const same = (a, b) => a.byteLength === b.byteLength && new Uint8Array(a).every((byte, i) => byte === new Uint8Array(b)[i]);
  const previousCopy = async (url, bytes) => {
    for (const old of previous) {
      const earlier = await old.match(url);
      if (earlier?.ok && same(await earlier.clone().arrayBuffer(), bytes)) return earlier;
    }
    return null;
  };
  for (const url of APP_SHELL_CORE) {
    if (new URL(url, self.location.href).searchParams.has("v")) continue;
    const current = await cache.match(url);
    if (!current?.ok) continue;
    // Read a clone: the matched response may be the one another path returns later.
    const bytes = await current.clone().arrayBuffer();
    if (reloadedShellCopies.has(url) && same(reloadedShellCopies.get(url), bytes)) continue;
    const earlier = await previousCopy(url, bytes);
    if (!earlier) continue;
    try {
      const response = await fetch(url, { credentials: "same-origin", cache: "reload" });
      // The same checks as a repair: this URL (not a redirected page) and the same kind of file.
      if (!response.ok || !expectedShellURL(url, response) || responseMime(response) !== responseMime(earlier)) return false;
      const body = await response.arrayBuffer();
      const copy = cleanResponse(body, response.headers);
      if (SEALING && APP_SHELL_ENTRIES.includes(url)) {
        if (!await putSealedEntry(cache, url, { status: 200, type: response.type, url: response.url,
          headers: response.headers, arrayBuffer: async () => body })) return false;
      } else {
        await cache.put(url, copy);
      }
      reloadedShellCopies.set(url, body.slice(0));
    } catch (_) {
      return false;
    }
  }
  return true;
}
async function removePreviousCachesOnce() {
  const cache = await caches.open(CACHE_NAME);
  const previousNames = (await caches.keys()).filter(olderShellName);
  // First, even when the previous caches must stay (incomplete shell, an open earlier page).
  if (!await refreshCopiedUnversioned(cache, previousNames)) return false;
  if (!await hasCompleteAppShell(cache)) return false;
  if (!await inheritOpenedGroups(previousNames, cache)) return false;
  // Checked right before deleting; a later ready/ensure-group message re-evaluates.
  if (await openPagesNeedPreviousShell()) return false;
  const entries = await cache.keys();
  await Promise.all(entries.filter(request => {
    const url = new URL(request.url);
    return APP_SHELL_PATHS.has(url.pathname) && !APP_SHELL_URLS.has(url.href);
  }).map(request => cache.delete(request)));
  await Promise.all(previousNames.map(key => caches.delete(key)));
  return true;
}

const STAGE_DOCUMENT_KEYS = new Map([["stage.html","./stage.html"],["stage","./stage.html"],["company.html","./company.html"],["company","./company.html"],["run.html","./run.html"],["run","./run.html"]]);
const stageDocumentKey = (pathname) => STAGE_DOCUMENT_KEYS.get(pathname.split("/").pop()) || "./stage.html";

async function cachedAppShellResponse(request, { stageDocument = false } = {}) {
  // Existing shared stylesheet imports use this historical alias. Only that
  // exact CSS alias may use the current shell's canonical stylesheet offline;
  // arbitrary query variants and JavaScript versions still require exact URLs.
  const requested = new URL(request.url);
  const selectStyle = APP_SHELL_CORE.find(path => new URL(path, self.location.href).pathname.endsWith("/gamma-select.css"));
  const selectAlias = selectStyle && requested.search === "?v=20261012-select-local"
    && requested.pathname === new URL(selectStyle, self.location.href).pathname;
  const keys = await caches.keys();
  const entry = stageDocument ? stageDocumentKey(requested.pathname)
    : requested.pathname === STORAGE_RECOVERY_PATH ? "./storage-recovery.html" : null;
  if (entry && (SEALING || VERIFY_SHELL) && keys.includes(CACHE_NAME)) {
    const current = await caches.open(CACHE_NAME);
    const saved = await currentShellMatch(current, entry);
    if (saved && await hasCompleteAppShell(current)) return saved;
  }
  for (const key of keys) {
    if (!/^stage-sketch-gamma-(?:pwa|shell)-/.test(key)) continue;
    const cache = await caches.open(key);
    if (VERIFY_SHELL && key === CACHE_NAME) {
      if (entry) continue; // An incomplete current shell cannot provide its entry.
      const canonical = shellKeys.get(requested.href);
      const exact = canonical && await currentShellMatch(cache, canonical, request);
      const style = !exact && selectAlias && await currentShellMatch(cache, selectStyle);
      if (exact || style) return exact || style;
      continue;
    }
    const exact = await cache.match(request);
    if (exact) return exact;
    if (selectAlias) {
      const style = await cache.match(selectStyle);
      if (style?.ok) return style;
    }
    if (stageDocument) {
      const stage = await cache.match(stageDocumentKey(new URL(request.url).pathname)) || await cache.match("./stage.html");
      if (stage) return stage;
    }
  }
  return undefined;
}

let warmShellJob = null;
async function warmVerifiedShell(cache) {
  if (warmShellJob) return warmShellJob;
  warmShellJob = Promise.allSettled(APP_SHELL_CORE.map(url => repairShellAsset(cache, url)));
  try { await warmShellJob; } finally { warmShellJob = null; }
}

/* 配布版では一覧を求めたページに代わって SW が補充する。 */
self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "app-shell") {
    const port = event.ports && event.ports[0];
    if (!port) return;
    // pinnedFeatures: ensure-group answers whether an exact pinned feature URL can be served.
    const shell = { cacheName: CACHE_NAME, urls: APP_SHELL_WARM_URLS, groups: APP_SHELL_GROUPS, pinnedFeatures: true };
    if (VERIFY_SHELL) shell.verifiesAppShell = true;
    else if (SEALING) shell.entries = APP_SHELL_ENTRIES;
    port.postMessage(shell);
    if (VERIFY_SHELL) event.waitUntil?.(caches.open(CACHE_NAME).then(warmVerifiedShell));
    return;
  }
  if ((SEALING || VERIFY_SHELL) && event.data.type === "app-shell-entry") {
    const port = event.ports?.[0];
    if (VERIFY_SHELL) {
      port?.postMessage({ stored: false });
      return;
    }
    const job = storeOfferedEntry(event.data).then(stored => {
      try { port?.postMessage({ stored }); } catch (_) { /* The page may have closed its port. */ }
    });
    if (typeof event.waitUntil === "function") event.waitUntil(job);
    return;
  }
  if (event.data.type === "ensure-group") {
    const port = event.ports && event.ports[0];
    const pinnedUrl = typeof event.data.url === "string" ? event.data.url : null;
    const job = ensureGroup(event.data.group).then(async result => {
      if (pinnedUrl !== null) result = { ...result, exact: await pinnedFeatureAvailable(event.data.group, pinnedUrl, result.ready) };
      port?.postMessage(result);
      if (result.ready) return removePreviousCachesWhenReady();
    }).catch(() => port?.postMessage({ group: event.data.group, ready: false }));
    if (typeof event.waitUntil === "function") event.waitUntil(job);
    return;
  }
  if (event.data.type === "shell-usage-check") {
    // A page asks after controllerchange whether it still runs on another version.
    event.ports?.[0]?.postMessage({ previous: needsPreviousShell(event.data.urls) });
    return;
  }
  if (event.data.type === "app-shell-ready") {
    const cleanup = caches.open(CACHE_NAME).then(async cache => {
      const languages = Array.isArray(event.data.languageUrls) ? event.data.languageUrls : [];
      // An older page may have written after the list request's cache reads.
      if (VERIFY_SHELL) await warmShellJob;
      await Promise.all([
        !VERIFY_SHELL && SEALING && ensureEntries(cache),
        VERIFY_SHELL && warmVerifiedShell(cache),
        VERIFY_SHELL && Promise.allSettled((APP_SHELL_GROUPS.language || [])
          .filter(url => languages.includes(url)).map(url => repairShellAsset(cache, url))),
      ]);
      if (!await hasCompleteAppShell(cache)) return false;
      await self.skipWaiting();
      return removePreviousCachesWhenReady();
    });
    if (typeof event.waitUntil === "function") event.waitUntil(cleanup);
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([self.clients.claim(), removePreviousCachesWhenReady()])
  );
});

function offlineFeatureResponse(request, texts = APP_SHELL_OFFLINE_TEXT, marker = '') {
  const url = new URL(request.url);
  const requested = url.searchParams.get('lang') || request.headers?.get('Accept-Language')?.split(',')[0] || 'ja';
  const lang = requested.startsWith('zh') ? (/Hant|TW|HK/i.test(requested) ? 'zh-Hant' : 'zh-Hans') : requested.startsWith('ko') ? 'ko' : requested.startsWith('ja') ? 'ja' : 'en';
  const text = texts[lang].replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  // 未取得の編集画面を起動しない。JS・保存処理を持たない案内だけを返す。
  return new Response('<!doctype html><html lang="' + lang + '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + marker + '<title>' + text + '</title><body><p>' + text + '</p></body></html>', {status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

function featureVersionResponse(request) {
  return offlineFeatureResponse(request, FEATURE_VERSION_TEXT, '<meta name="gamma-feature-version" content="mismatch">');
}

// A versioned URL names one version; an exact copy in any generation is that version.
async function exactShellCopy(request) {
  const keys = await caches.keys().catch(() => []);
  for (const key of keys) {
    if (!/^stage-sketch-gamma-(?:pwa|shell)-/.test(key)) continue;
    try {
      const response = await (await caches.open(key)).match(request);
      if (response?.ok) return response;
    } catch (_) {
      // Another generation may still hold the exact copy.
    }
  }
}

function pinnedFeatureCanonical(group, url) {
  if (!VERSION_PINNED_GROUPS.has(group)) return null;
  return APP_SHELL_GROUPS[group].find(u => new URL(u, self.location.href).pathname === url.pathname) || null;
}

// Requests without v keep the existing canonical path (e.g. run-of-show/index.html?host=run).
function sameFeatureVersion(url, canonical) {
  const pinned = url.searchParams.get('v');
  return pinned === null || pinned === new URL(canonical, self.location.href).searchParams.get('v');
}

async function pinnedFeatureAvailable(group, value, ready) {
  try {
    const url = new URL(value, self.location.href);
    const canonical = pinnedFeatureCanonical(group, url);
    if (!canonical || url.origin !== self.location.origin) return false;
    if (sameFeatureVersion(url, canonical)) return Boolean(ready);
    return Boolean(await exactShellCopy(url.href));
  } catch (_) {
    return false;
  }
}

function isServerUnavailable(response) {
  return response.status === 503 || response.status === 504;
}

function unlistedBundle(url, request) {
  if (!url.pathname.startsWith(SHELL_DIRECTORY) || url.href.includes("?")) return null;
  const filename = url.pathname.slice(SHELL_DIRECTORY.length);
  const match = /^stage-bundle-[^/]+\.([0-9a-fA-F]{64})\.(js|css)$/.exec(filename);
  if (!match) return null;
  for (const header of request.headers.keys()) {
    if (header === "range" || header.startsWith("if-")) return null;
  }
  return { digest: match[1].toLowerCase(), extension: match[2] };
}

function isBundleMime(mime, extension) {
  if (extension === "css") return mime === "text/css";
  return /^(?:application\/(?:x-)?(?:java|ecma)script|text\/(?:(?:x-)?(?:java|ecma)script|javascript1\.[0-5]|jscript|livescript))$/.test(mime);
}

async function verifiedCachedBundle(request, { digest, extension }) {
  const keys = await caches.keys().catch(() => []);
  for (const key of keys) {
    if (!/^stage-sketch-gamma-(?:pwa|shell)-/.test(key)) continue;
    try {
      const cache = await caches.open(key);
      const response = await cache.match(request);
      if (response?.status !== 200 || response.redirected || !isBundleMime(responseMime(response), extension)) continue;
      const bytes = await response.arrayBuffer();
      if (await sha256Hex(bytes) === digest) return cleanResponse(bytes, response.headers);
    } catch (_) {
      // A broken candidate must not hide another generation's verified bytes.
    }
  }
}

function unavailableShellResponse() {
  return new Response('', { status: 503, headers: { 'Cache-Control': 'no-store' } });
}

async function fetchVerifiedShell(request, canonical) {
  let failure;
  try {
    const cache = await caches.open(CACHE_NAME);
    const cached = await currentShellMatch(cache, canonical, request);
    if (cached) return cached;
    const result = await repairShellAsset(cache, canonical);
    if (result.copy) return result.copy.clone();
    failure = result.failure?.clone();
    if (failure && ![401, 403, 503, 504].includes(failure.status)) return failure;
  } catch (_) {
    // Cache errors follow the same previous-shell fallback as a failed repair.
  }
  const fallback = await cachedAppShellResponse(request).catch(() => undefined);
  return fallback || failure || unavailableShellResponse();
}

async function fetchUnlistedBundle(request, bundle) {
  let response;
  try {
    response = await fetch(request);
  } catch (error) {
    const cached = await verifiedCachedBundle(request, bundle);
    if (cached) return cached;
    throw error;
  }
  if (isServerUnavailable(response)) {
    return (await verifiedCachedBundle(request, bundle)) || response;
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Licence grants, device management and authentication are never SW-cached.
  if (url.pathname.startsWith("/license/") || ["/whoami", "/sign-in", "/sign-out"].includes(url.pathname)) return;
  // Reader login, notebooks and viewer scripts are online-only and never cached.
  if (['/stage-study-viewer.js', '/stage-study-sync.js', '/stage-study-private.js',
       '/stage-study-frame.js', '/stage-study-pen.js', '/stage-study-continuity.js', '/stage-study-sticky.js',
       '/stage-study-phone.css', '/stage-study-phone.js',
       '/stage-study-navigation.css', '/stage-study-navigation.js'].includes(url.pathname)) return;
  // Study documents and API responses must always revalidate online; never store bearer content.
  if (url.pathname === "/study" || url.pathname.startsWith("/study/")
      || url.pathname === "/study.html" || url.pathname.startsWith("/study-frame")
      || url.pathname.startsWith("/study-assets/")) return;

  const featureGroup = (url.pathname !== LIGHT_EDITOR_PATH || url.searchParams.get('embed') === 'gamma') && Object.keys(APP_SHELL_GROUPS).find(key => APP_SHELL_GROUPS[key].some(u => new URL(u, self.location.href).pathname === url.pathname));
  // 画面本体はオンライン時に最新版を優先し、通信できない時だけ保存版へ戻る。
  // The same-origin formation and embedded lighting iframes are cached app assets.
  const embeddedLightEditor = url.pathname === LIGHT_EDITOR_PATH && url.searchParams.get("embed") === "gamma";
  // 旧タブの warmAppShellCache も fetch で入口HTMLを補充する。
  // navigate だけ通信優先にすると旧HTMLが新キャッシュへ戻り、旧JSの清掃後に起動不能になる。
  if ((request.mode === "navigate" || STAGE_PATHS.has(url.pathname)) && url.pathname !== FORMATION_EDITOR_PATH && url.pathname !== RUN_OF_SHOW_EDITOR_PATH && !embeddedLightEditor && !featureGroup) {
    // 同じ場所にある資料棚などはこのPWAの対象にしない。
    const stageDocument = STAGE_PATHS.has(url.pathname);
    if (!stageDocument && url.pathname !== STORAGE_RECOVERY_PATH) return;

    /* ★self.navigator.onLine では判定しないこと（2026-08-24 に一度これで壊した）。
       navigator.onLine はネットワークインターフェースの有無を見るだけで、実際に
       通信できるかを保証しない。iOSの実機で、Wi-Fiを繋いだままの機内モードでは
       正しく動いたが、Wi-Fiまで切った本当のオフラインでは true のままと判断され、
       Service Workerが何もせず、ブラウザの標準オフライン画面が出て開けなかった。

       代わりに、実際にネットワークを試し、失敗したときだけ保存版を返す。
       クッキー方式へ移行した今、Worker側は未認証でも401ではなく302
       （ログイン画面への誘導）を返すので、ここでの取得結果をそのまま渡しても
       認証を尋ねる機会を奪う心配はない（401を横取りする問題はクッキー移行で消えた）。

       保存するのは redirected の印が無い応答だけ（/stage への307を経ていない、
       素の200）。印付きを保存すると、オフラインで返したとき遷移が拒まれる。 */
    event.respondWith(
      fetch(request).then((response) => {
        if (isServerUnavailable(response)) {
          return cachedAppShellResponse(request, { stageDocument })
            .then((fallback) => fallback || response, () => response);
        }
        if (response.ok && !response.redirected) {
          const entry = stageDocument ? stageDocumentKey(url.pathname) : "./storage-recovery.html";
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
            if (SEALING) return putSealedEntry(cache, entry, copy);
            if (!VERIFY_SHELL) return cache.put(entry, copy);
            const verified = await verifiedShellCopy(entry, copy);
            if (verified) await writeVerifiedCopies(cache, entry, verified);
          }));
        }
        return response;
      }).catch(() => cachedAppShellResponse(request, { stageDocument }))
    );
    return;
  }

  if (request.mode === 'navigate') {
    if (featureGroup) {
      const pinned = pinnedFeatureCanonical(featureGroup, url);
      if (pinned && !sameFeatureVersion(url, pinned)) {
        // Before preparing or repairing this generation's group: never substitute its HTML.
        event.respondWith(exactShellCopy(request)
          .then(exact => exact || featureVersionResponse(request), () => featureVersionResponse(request)));
        return;
      }
      event.respondWith(ensureGroup(featureGroup).then(async result => {
        if (!result.ready) return offlineFeatureResponse(request);
        const cache = await caches.open(CACHE_NAME);
        const canonical = APP_SHELL_GROUPS[featureGroup].find(u => new URL(u, self.location.href).pathname === url.pathname);
        const cached = await currentShellMatch(cache, canonical, request) || await currentShellMatch(cache, canonical);
        if (cached) return cached;
        if (!VERIFY_SHELL) return fetch(request);
        const repaired = await fetchVerifiedShell(request, canonical);
        return repaired.ok ? repaired : offlineFeatureResponse(request);
      }).catch(() => offlineFeatureResponse(request)));
      return;
    }
  }

  // 版番号つきのCSS/JSは同じ版を即座に返す。新しい版がまだ無いときも、通信不能なら
  // 旧shellの同じ資材を返せるよう、URLの検索文字列ではなくパスで見分ける。
  if ((SEALING || VERIFY_SHELL) && !APP_SHELL_PATHS.has(url.pathname)) {
    const bundle = unlistedBundle(url, request);
    if (bundle) event.respondWith(fetchUnlistedBundle(request, bundle));
    return;
  }
  if (!APP_SHELL_PATHS.has(url.pathname)) return;
  const canonical = VERIFY_SHELL && shellKeys.get(url.href);
  if (canonical) {
    event.respondWith(fetchVerifiedShell(request, canonical));
    return;
  }
  // R-5: an open older page asks for its own versioned URL. Its exact copy is that
  // version; the delivery layer may answer any v with the newest file.
  const otherVersion = !APP_SHELL_URLS.has(url.href) && url.searchParams.has("v");
  let initialLookupFailed = false;
  event.respondWith(
    (VERIFY_SHELL ? Promise.resolve() : caches.open(CACHE_NAME).then(cache => cache.match(request))).catch(() => {
      initialLookupFailed = true;
    }).then(async (cached) => {
      if (cached) return cached;
      const previous = otherVersion && await exactShellCopy(request);
      if (previous) return previous;
      return fetch(request).then((response) => {
        if (isServerUnavailable(response)) {
          return cachedAppShellResponse(request)
            .then((fallback) => fallback || response, () => response);
        }
        if (!VERIFY_SHELL && !initialLookupFailed && response.ok && APP_SHELL_URLS.has(url.href)) {
          const copy = response.clone();
          const entry = SEALING && APP_SHELL_ENTRIES.find(path => new URL(path, self.location.href).href === url.href);
          event.waitUntil(caches.open(CACHE_NAME).then(cache =>
            entry ? putSealedEntry(cache, entry, copy) : cache.put(request, copy)));
        }
        return response;
      }).catch(async () => {
        const fallback = await cachedAppShellResponse(request).catch(() => undefined);
        // respondWith needs a Response even when offline and no cached asset is available.
        return fallback || unavailableShellResponse();
      });
    })
  );
});
