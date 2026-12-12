// v81以前のWorkerはpwa名前空間の他世代をすべて消すため、更新先を分離する。
const CACHE_NAME = "stage-sketch-gamma-shell-v709";
// BEGIN GENERATED SHELL (node tools/asset-ledger.mjs --write-sw)
const APP_SHELL_CORE = [
  "./assets/brand/logo-jp-gamma-inline-white.svg",
  "./company.html",
  "./docs/light-panel-migration-2026-09-13/light-panel-migration.js?v=20261212-v0423",
  "./download/subscriber-guidance.js",
  "./field-frame.html?v=20261212-v0423",
  "./gamma-appearance.js?v=20261212-v0423",
  "./gamma-assist-check-core.js",
  "./gamma-assist-check-core.js?v=20261212-v0423",
  "./gamma-assist-check.css",
  "./gamma-assist-check.css?v=20261212-v0423",
  "./gamma-assist-check.js",
  "./gamma-assist-check.js?v=20261212-v0423",
  "./gamma-assist-ops.js?v=20261212-v0423",
  "./gamma-assist-ops2.js?v=20261212-v0423",
  "./gamma-assist-pair-contract.js?v=20261212-v0423",
  "./gamma-assist-pair-ui.js",
  "./gamma-assist-pair-ui.js?v=20261212-v0423",
  "./gamma-assist-pair.js",
  "./gamma-assist-pair.js?v=20261212-v0423",
  "./gamma-assist.css?v=20261212-v0423",
  "./gamma-assist.js?v=20261212-v0423",
  "./gamma-editions.js?v=20261212-v0423",
  "./gamma-feature-search.js?v=20261212-v0423",
  "./gamma-formation-model.js?v=20261212-v0423",
  "./gamma-formation-presets.js?v=20261212-v0423",
  "./gamma-formation.css?v=20261212-v0423",
  "./gamma-formation.js?v=20261212-v0423",
  "./gamma-header-fit.js?v=20261212-v0423",
  "./gamma-light-cue-overlay.js?v=20261212-v0423",
  "./gamma-light-model.js?v=20261212-v0423",
  "./gamma-link-issuer.js?v=20261212-v0423",
  "./gamma-mobile.css?v=20261212-v0423",
  "./gamma-mobile.js?v=20261212-v0423",
  "./gamma-number-scrub.js?v=20261212-v0423",
  "./gamma-range-fields.js?v=20261212-v0423",
  "./gamma-render-resolution.js?v=20261212-v0423",
  "./gamma-select.css?v=20261212-v0423",
  "./gamma-ui-i18n.js?v=20261212-v0423",
  "./gamma-ui-tokens.css?v=20261212-v0423",
  "./gamma-ui.js?v=20261212-v0423",
  "./gamma-undo-owner.js?v=20261212-v0423",
  "./gamma-workspace.js?v=20261212-v0423",
  "./gamma.css?v=20261212-v0423",
  "./icons/stage-sketch-180.png",
  "./icons/stage-sketch-192.png",
  "./icons/stage-sketch-512.png",
  "./light-design/laser-effects.js?v=20261212-v0423",
  "./light-design/rig-engine.js?v=20261212-v0423",
  "./light-design/simple-lighting-model.js?v=20261212-v0423",
  "./manual-gamma/booklet.js",
  "./manual-gamma/edition-scope.js",
  "./manual-gamma/edition-scope.js?v=20261212-v0423",
  "./manual-gamma/manual-content.js?v=20261212-v0423",
  "./manual-gamma/manual-meta.js?v=20261212-v0423",
  "./public/ai-json/AI_MANUAL_ja.md?v=20261212-v0423",
  "./public/ai-json/ai-json-check.browser.js?v=20261212-v0423",
  "./run-of-show/timing.js?v=20261212-v0423",
  "./run.html",
  "./stage-audio-store.js?v=20261212-v0423",
  "./stage-backup-notice.js?v=20261212-v0423",
  "./stage-call-grid.js?v=20261212-v0423",
  "./stage-cue-sheet.js?v=20261212-v0423",
  "./stage-data-safety.js?v=20261212-v0423",
  "./stage-distribution-differences.js",
  "./stage-element-refs.js?v=20261212-v0423",
  "./stage-field-run-checkpoint.js?v=20261212-v0423",
  "./stage-field-run-console.js?v=20261212-v0423",
  "./stage-field-run-frame.js?v=20261212-v0423",
  "./stage-field-run-model.js?v=20261212-v0423",
  "./stage-field-run-package.js?v=20261212-v0423",
  "./stage-field-run-store.js?v=20261212-v0423",
  "./stage-field-run-transport.js?v=20261212-v0423",
  "./stage-field-run.css?v=20261212-v0423",
  "./stage-file-autosave.js",
  "./stage-file-autosave.js?v=20261212-v0423",
  "./stage-first-person-loader.js?v=20261212-v0423",
  "./stage-fixture-body.js?v=20261212-v0423",
  "./stage-front-shape.js?v=20261212-v0423",
  "./stage-i18n.ja.js?v=20261212-v0423",
  "./stage-i18n.js?v=20261212-v0423",
  "./stage-idle-motion.js?v=20261212-v0423",
  "./stage-jog-reference.js?v=20261212-v0423",
  "./stage-language-loader.js?v=20261212-v0423",
  "./stage-large-project-store.js?v=20261212-v0423",
  "./stage-light-eval.js?v=20261212-v0423",
  "./stage-light-panel-import.js?v=20261212-v0423",
  "./stage-light-receiver.js?v=20261212-v0423",
  "./stage-light-render.js?v=20261212-v0423",
  "./stage-light-schedule.js?v=20261212-v0423",
  "./stage-lighting-plan-overlay.js?v=20261212-v0423",
  "./stage-lighting-plans.js?v=20261212-v0423",
  "./stage-machinery.js?v=20261212-v0423",
  "./stage-metrics.js?v=20261212-v0423",
  "./stage-music-cues.js?v=20261212-v0423",
  "./stage-panel-bottom.css?v=20261212-v0423",
  "./stage-panel-columns.css?v=20261212-v0423",
  "./stage-performer-body.js?v=20261212-v0423",
  "./stage-performer-contour.js?v=20261212-v0423",
  "./stage-performer-motion.js?v=20261212-v0423",
  "./stage-plan-fit.js?v=20261212-v0423",
  "./stage-point-source.js?v=20261212-v0423",
  "./stage-pose-data.js?v=20261212-v0423",
  "./stage-project-backup-store.js?v=20261212-v0423",
  "./stage-project-bridge.js?v=20261212-v0423",
  "./stage-project-file.js?v=20261212-v0423",
  "./stage-project-library.js?v=20261212-v0423",
  "./stage-prompt-i18n.js?v=20261212-v0423",
  "./stage-prop-shapes.js?v=20261212-v0423",
  "./stage-pwa.js?v=20261212-v0423",
  "./stage-q-link-model.js?v=20261212-v0423",
  "./stage-q-link-owner.js?v=20261212-v0423",
  "./stage-q-link.css?v=20261212-v0423",
  "./stage-rehearsal-export.js?v=20261212-v0423",
  "./stage-reorder-motion.js?v=20261212-v0423",
  "./stage-reorder-warning.js?v=20261212-v0423",
  "./stage-run-of-show-distribution.js?v=20261212-v0423",
  "./stage-run-of-show-files.js?v=20261212-v0423",
  "./stage-run-of-show-model.js?v=20261212-v0423",
  "./stage-run-of-show-pane.js?v=20261212-v0423",
  "./stage-run-of-show.css?v=20261212-v0423",
  "./stage-runtime.js?v=20261212-v0423",
  "./stage-samples/catalog.js?v=20261212-v0423",
  "./stage-samples/index.js?v=20261212-v0423",
  "./stage-save-lifecycle.js?v=20261212-v0423",
  "./stage-scene-alternatives-ui.js?v=20261212-v0423",
  "./stage-scene-alternatives.css?v=20261212-v0423",
  "./stage-scene-alternatives.js?v=20261212-v0423",
  "./stage-scrim.js?v=20261212-v0423",
  "./stage-script-editor.css?v=20261212-v0423",
  "./stage-script-editor.js?v=20261212-v0423",
  "./stage-session.js?v=20261212-v0423",
  "./stage-set-builder.js?v=20261212-v0423",
  "./stage-set-model.js?v=20261212-v0423",
  "./stage-shortcuts.js?v=20261212-v0423",
  "./stage-show-overview.css?v=20261212-v0423",
  "./stage-show-overview.js?v=20261212-v0423",
  "./stage-sketch.js?v=20261212-v0423",
  "./stage-sketch.webmanifest",
  "./stage-storage-codec.js?v=20261212-v0423",
  "./stage-storage-hygiene.js?v=20261212-v0423",
  "./stage-storage-pressure.js?v=20261212-v0423",
  "./stage-storage-recovery.js?v=20261212-v0423",
  "./stage-study-export.js?v=20261212-v0423",
  "./stage-study-owner.js?v=20261212-v0423",
  "./stage-study-pen.js?v=20261212-v0423",
  "./stage-study-reply-import.js?v=20261212-v0423",
  "./stage-study-reply-store.js?v=20261212-v0423",
  "./stage-study-reply.js?v=20261212-v0423",
  "./stage-study-scene-keys.js",
  "./stage-study-sticky.js?v=20261212-v0423",
  "./stage-study.css?v=20261212-v0423",
  "./stage-time-domain.js?v=20261212-v0423",
  "./stage-timecode.css?v=20261212-v0423",
  "./stage-timecode.js?v=20261212-v0423",
  "./stage-timeline.js?v=20261212-v0423",
  "./stage-usage.js?v=20261212-v0423",
  "./stage-venue-curtains.js?v=20261212-v0423",
  "./stage-venue-editor.js?v=20261212-v0423",
  "./stage-venue-lines.js?v=20261212-v0423",
  "./stage-venue-preview.css?v=20261212-v0423",
  "./stage-venue-preview.js?v=20261212-v0423",
  "./stage-venue-report.js?v=20261212-v0423",
  "./stage-venue-underlay.js?v=20261212-v0423",
  "./stage-venue-viewpoints.css?v=20261212-v0423",
  "./stage-venue-viewpoints.js?v=20261212-v0423",
  "./stage-venues.js?v=20261212-v0423",
  "./stage-virtual-room.js?v=20261212-v0423",
  "./stage-vox-panel.css?v=20261212-v0423",
  "./stage-vox-panel.js?v=20261212-v0423",
  "./stage-web-analytics.js?v=20261212-v0423",
  "./stage-welcome.css?v=20261212-v0423",
  "./stage-welcome.js?v=20261212-v0423",
  "./stage.html",
  "./storage-recovery-ui.js?v=20261212-v0423",
  "./storage-recovery.html",
  "./style.css?v=20261212-v0423",
  "./stage-bundle-head-runtime.a31054b601fff759023fb8920f8c1446fc860b944de63fc041bc09f1c9ce218a.js",
  "./stage-bundle-head-edition.c4a58c3460424f1de474f6eb16ee673ef637f25f267c647a04a870348484b875.js",
  "./stage-bundle-head-light.97a059967d9e4417626aa854852f1e1f328f0bce9533e66c1a0c8f95f2685162.js",
  "./stage-bundle-body-before-manual.974380e2008b6417d9edf6b4a94ab73716166966805d9977f88a19dd7be86712.js",
  "./stage-bundle-manual-scope.0537abee0b7acb692a76a4ed031825da3d1dc47c68cd17fe0346015a0099b5c3.js",
  "./stage-bundle-manual-meta.0483120bcaae80a2b983ed8cdecd2b81a85e0a3c35dacc1bc5ccecc75d910178.js",
  "./stage-bundle-body-before-language-1.45cbbe90a6d9a68a352adacf31020aa83d1adfc06a5898bf64caaf346fbc7b70.js",
  "./stage-bundle-body-before-language-2.3492c318153e08fbb3e30146a1fd7baeebbe38f5aed4a0f33210252f8145c602.js",
  "./stage-bundle-body-before-language-3.25af597d569b415fb35de55c85e40ac3d7a5c5f46a7542ae227e2753fcf9b2f5.js",
  "./stage-bundle-language-loader.b62552bd0e4435ffecf1ee4d6ad032ed515ec8e644350ab80b12fd7e4fa69fae.js",
  "./stage-bundle-body-after-language.aa12d87b0a4504c408ceaa0cecd733dc35a9fa5b9745b112456111223b7052a8.js",
  "./stage-bundle-body-after-field-css-1.5d7fd1c42f35a2e05ee8ec7f8a9de82de6273cf46b264f02fa055fe0983c065d.js",
  "./stage-bundle-body-after-field-css-2.bec39f12e3df29b217a67942679c238c6c9224b1e0a770049eaef90e5df79eb0.js",
  "./stage-bundle-body-after-field-css-3.80fb1161611b5e9a2dfbb855101ff8198e9bfc48c57f13ddc03e148e58dec66c.js",
  "./stage-bundle-base.fb592fb0e0eced99f439e9b16c843f760529df98449af80cc29901818d5c2295.css",
  "./stage-bundle-head-before-light.255fd21e9e2c0483cf789886c14220f0675bbe64e676aca94b145b1bb9f45dc0.css",
  "./stage-bundle-head-after-light.368fbb075ef1cfc1f7ec8ad56bf8d136e59437570b86b8e0fa373e9e489cfaae.css",
  "./stage-bundle-field.abe3a0c820e9d04bafcee1655ae8bd324132d053e220de16db302d2f0b019d2d.css"
];
const APP_SHELL_GROUPS = {
  "light": [
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-large.shosai-light-design.json",
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-lighting-presets-v1.json",
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-mid.shosai-light-design.json",
    "./docs/proscenium-lighting-presets-2026-09-15/proscenium-small.shosai-light-design.json",
    "./light-design/app.js?v=20261212-v0423",
    "./light-design/assist.js?v=20261212-v0423",
    "./light-design/embed.css?v=20261212-v0423",
    "./light-design/embed.js?v=20261212-v0423",
    "./light-design/index.html?embed=gamma&v=20261212-v0423",
    "./light-design/laser-effects-ui.js?v=20261212-v0423",
    "./light-design/light-presets-ui.js?v=20261212-v0423",
    "./light-design/light-presets.js?v=20261212-v0423",
    "./light-design/part-lighting-flow.js",
    "./light-design/part-lighting-flow.js?v=20261212-v0423",
    "./light-design/part-lighting-model.js?v=20261212-v0423",
    "./light-design/position-names-ui.js?v=20261212-v0423",
    "./light-design/position-names.css?v=20261212-v0423",
    "./light-design/position-placement-ui.js?v=20261212-v0423",
    "./light-design/selected-light-presets-engine.js?v=20261212-v0423",
    "./light-design/selected-light-presets-ui.js?v=20261212-v0423",
    "./light-design/simple-lighting-ui.js?v=20261212-v0423",
    "./light-design/simple-lighting.css?v=20261212-v0423",
    "./light-design/stage-figure.js?v=20261212-v0423",
    "./light-design/ui-i18n.js?v=20261212-v0423",
    "./light-design/volume-light.js?v=20261212-v0423",
    "./stage-set-render.js?v=20261212-v0423"
  ],
  "formation": [
    "./formation/presets/editor.css?v=20261212-v0423",
    "./formation/presets/editor.html?v=20261212-v0423",
    "./formation/presets/editor.js?v=20261212-v0423"
  ],
  "language": [
    "./gamma-ui-i18n.ko.js?v=20261212-v0423",
    "./stage-i18n.ko.js?v=20261212-v0423",
    "./stage-i18n.zh-Hans.js?v=20261212-v0423",
    "./stage-i18n.zh-Hant.js?v=20261212-v0423"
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
    "./run-of-show/distribution.js?v=20261212-v0423",
    "./run-of-show/editor.css?v=20261212-v0423",
    "./run-of-show/editor.js?v=20261212-v0423",
    "./run-of-show/images.js",
    "./run-of-show/images.js?v=20261212-v0423",
    "./run-of-show/index.html?v=20261212-v0423",
    "./run-of-show/layout.js?v=20261212-v0423",
    "./run-of-show/pagination.js?v=20261212-v0423",
    "./run-of-show/panels.js",
    "./run-of-show/panels.js?v=20261212-v0423",
    "./run-of-show/paper-edit.js?v=20261212-v0423",
    "./run.css?v=20261212-v0423"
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
    "./stage-first-person.js?v=20261212-v0423"
  ],
  "samples": [
    "./stage-samples/midsummer-rehearsal.json?v=20261212-v0423",
    "./stage-samples/romeo-juliet-cued.json?v=20261212-v0423",
    "./stage-samples/romeo-juliet-second.json?v=20261212-v0423"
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
const APP_SHELL_SEAL = "1b497f403b48e4748aae058e56309010";
// Filled from the final web distribution. Source and native runtime stay unprojected.
const APP_SHELL_DIGESTS = {
  "./assets/brand/logo-jp-gamma-inline-white.svg": "374325b8ec895efe766fe2c0dbd5457d358567476cf2be2de3e6b82f51ae77cd",
  "./company.html": "109dc19cdabca19f2bc66ca69f683e4c88495f111b330416d9f9308c2ba7c72a",
  "./docs/light-panel-migration-2026-09-13/light-panel-migration.js": "8963b0f59cb10c003f5c1a3efd83d1f7833e234a9f92659f13a9d4cb2b9f3f2f",
  "./download/subscriber-guidance.js": "9ad8c3fffda0dc0662dbb422dbf01e69a9d87cf1cc51d56b51e0968ca55b6a05",
  "./field-frame.html": "bad11736423430eeef6f1e80160209e74062a4f670066c6ff112d586d4aa1144",
  "./gamma-appearance.js": "5334d93bcbce08678219c1c6402d43776d22d11a84488c723526fed0dad191ad",
  "./gamma-assist-check-core.js": "be2548e655a4385b50829959648957914cd3899d7b3252a23d57a5046d20d2fd",
  "./gamma-assist-check.css": "f0111b6bd82db76c8ca653341231dfab650565509a96caaa6a98e69b14c2a3d4",
  "./gamma-assist-check.js": "11af4caaac574c1720fb0af49bd8998ccf921312a97a1b94c9c81bd375bf798e",
  "./gamma-assist-ops.js": "474f7ba53f2b9c6726f55308d0978b31de155dba46213aab4a567d2c17ba19d4",
  "./gamma-assist-ops2.js": "36dec20c3a266c2a5fe9a5a6b198c4a0e8f694e0ac383129e77f2abc554f1c2c",
  "./gamma-assist-pair-contract.js": "6da9fb3e80365e2729ed6a4ba4722d321f55448899aa767d73328a849861e33c",
  "./gamma-assist-pair-ui.js": "79c03ade61a047c81460f6e201db0cc3fb1c0f62bba62b28feaad75bf4d17939",
  "./gamma-assist-pair.js": "aaeda1d99275ce8bd76ab4b54f08580d7f42d3fb7ee393702643c55deec6fee3",
  "./gamma-assist.css": "aef1073c1765336ef08d62406b2d449ee3432853dab8b6d0466ed3cae518939e",
  "./gamma-assist.js": "dd2d2ce2c000c67a6b6f9fd8df53eaa549915e8410788da8f77f9c8be4155e5c",
  "./gamma-editions.js": "0b2d27187bec63f71b167443b83c1090a7030beb5af6c715714e0a4773776df2",
  "./gamma-feature-search.js": "01cb3020cb57bd484f70bb6327f8271ac4372756047fb7f7f4e684f6d5f898c9",
  "./gamma-formation-model.js": "271e0d5893a12662eab4e0b6dfa491a5874b93fd526645af0f1b196a36e39b19",
  "./gamma-formation-presets.js": "5493752019bf04233fe7dc855fdfed0906462f813197092a5c0de4eda14d3249",
  "./gamma-formation.css": "a937d8c0583d797e777aa9b3422cca46b4b69a6636d53e2974f025008f5a1e94",
  "./gamma-formation.js": "1692a0864b30618adc5c6675f07e043054fcf4b88051393b98a31022a57c2b72",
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
  "./gamma-ui-tokens.css": "c243f3f141d1a75a69af4884ce3d5fe1e5721fb64aa50bc092649c4ead082426",
  "./gamma-ui.js": "7c6b0089141f67b6efbf5b072c7fbb580532f05c789c0830e76ee01940fb031a",
  "./gamma-undo-owner.js": "3f0dee4b69d9ad467bfd736a65b4b1a2686a52e3e89e7f8a4a45a39d75c7484d",
  "./gamma-workspace.js": "b576f0aa7b9caf3b5e2262fdf0156d3fb4eeccb56812367369c8cf48efe2def9",
  "./gamma.css": "e7d9bcb7b95b836b103437163a170a661ca7583e03f0f68bc24f245c0eb30277",
  "./icons/stage-sketch-180.png": "1a88d30afee485267b3a4e7368c0413bf34028d0f3d78155af72c2c927eb063e",
  "./icons/stage-sketch-192.png": "f82a9fddf4d5c1df40a650068cbddfe3dd98d9b8f8c26c47e321d087c07b141a",
  "./icons/stage-sketch-512.png": "26a05e4deb4a9e4b3d9977e31d45ea139e482037f54d0e034d8cf704962d452f",
  "./light-design/laser-effects.js": "a80a471662f46c477ef440c148ad59f1f483bf1437942bf9e5de1ce1c2a35cfe",
  "./light-design/rig-engine.js": "7c95c9a126b266ef7db561c18a7f4ce9f510edcfaebd77f2edebcac2b4c7849c",
  "./light-design/simple-lighting-model.js": "0f0cc0e4dea29901179c21a19647a3efda6655f721406f88295c0b03422e9cb4",
  "./manual-gamma/booklet.js": "eff8ad432a0cf609faae5a39e12025918b67fdf0b944512b274f6a4697f8b62b",
  "./manual-gamma/edition-scope.js": "90f26abcb3536d84837bea98aa2618168a439461ed8d0e34fbe428bd041afaae",
  "./manual-gamma/manual-content.js": "ce3e658e02d200701642aea751395075d16c93b0b738b4227566fe977773d607",
  "./manual-gamma/manual-meta.js": "97983951b2b987197fb61cf9832a123d5294949c0d9afaaf124077ec822ae8b7",
  "./public/ai-json/AI_MANUAL_ja.md": "c8e4734f368b905cb7746c3e0f058a6c5953e20cb8c5c889b86ee6913c97fb2c",
  "./public/ai-json/ai-json-check.browser.js": "c83254d3b609e42535af91cb0e09e85819b94414b2698aaa3a3fcec29a3fdb5f",
  "./run-of-show/timing.js": "8907a81d946ce116fc0fcc74d9b3a9155b975d4d0fcf5773e5f5622a214ad059",
  "./run.html": "1d17130d5c0308c41c469b1c7ee19e1ea59441631af3e7ad4930c35a19977335",
  "./stage-audio-store.js": "2aed976663209295f777a4f522fe041987f4a1b2283e4dd5b1f7399cac510d2a",
  "./stage-backup-notice.js": "ce98a2e797a6406502218cbc8fbbe019c3133727c587b3a7f51e800c472ecd96",
  "./stage-call-grid.js": "c48e3d5162834a829520280995def807d265468ee59e7f796d514e8a5c0e355d",
  "./stage-cue-sheet.js": "adb26d33d9d235f2ca28bbc0b8f2ce14dad8fad5374c58dbd68db7c6f1cb6b34",
  "./stage-data-safety.js": "6578e9d51976ddb2ef6a2e1c806b659b91af1b4b9ba464ded3f1119571427354",
  "./stage-distribution-differences.js": "9a187681bc813cf9e4f7ac981aaa24e47e9bf9abfc7e06dcd263fefbf1333665",
  "./stage-element-refs.js": "4b85dd28d64679da66f1276ce6415ccd4d3c1ac40713889aac88054a6a51d7cb",
  "./stage-field-run-checkpoint.js": "cad919e5c481d57bfcff682ae12f84cb6382ad3695ec9963c7e33587d1a01b0e",
  "./stage-field-run-console.js": "d9f65cf5566da32c824fabd7bc5e9e3579c44f5037f1ca93833c04f98b683e10",
  "./stage-field-run-frame.js": "d5c06100c5f1cab12c4af15328c511dc79767794d4758dc3523533406b0490ff",
  "./stage-field-run-model.js": "f60991076cf5c0860a9022a3b116f4aabdf3b1595a51d0574bbb9719fecdd57c",
  "./stage-field-run-package.js": "0457a8a444e7f50a2c456bf3a3adb910bf776c8d69d0b63853ab858a800e58f2",
  "./stage-field-run-store.js": "29835a5bf6361e6f8d511f50069836eb1f601c90d5dcb62b08a9639721d249c9",
  "./stage-field-run-transport.js": "8f7b840b011a179edade09c2cdf88efd37841c2375c80ba75b9c14880b457bfa",
  "./stage-field-run.css": "85019f1272b383fc49fd79aa11bfb317b5accff152f06dd312920222fc5ec250",
  "./stage-file-autosave.js": "d8759b34992e64f8b3993b480ec620686a395c69464ec9fe2ec77e660993ac24",
  "./stage-first-person-loader.js": "b577cf8b1a4768a010071ab4896dcbdf820f05cd2108b869421c1a753e9c8c28",
  "./stage-fixture-body.js": "bb707894671b4174fffa2dd251142af570c14b38632e246adc7245d70a23c870",
  "./stage-front-shape.js": "aa1e8b132daa6e21abb8de694d33126940dbcc4a1c17bdd0f2b5654a570f771d",
  "./stage-i18n.ja.js": "d45ba6acb7f50d07f7c1189f4e0985ab973db88aed497a0ee788d467c0b3ce79",
  "./stage-i18n.js": "d8009962e325614f2c5ea9733c15afd06791137de0a4097f41c8d1d69d2d55c6",
  "./stage-idle-motion.js": "f6da3707312d40a8e6441b722d9203742753bcf0f5dcd072479bf174ad9d47b2",
  "./stage-jog-reference.js": "c2d5952e0571a8b995bc07e0358126478941db199b95078fc3efb7da5f5ef786",
  "./stage-language-loader.js": "fe79a2981e72edf243039e476513cf334b43fedd0ff8a62e637932450a12d5a1",
  "./stage-large-project-store.js": "62c23bbc54ddd58df6ef2b9331ed296bdcec2502895cd2f1c910a067c0230a57",
  "./stage-light-eval.js": "80b8edabe0a0b9e3838c076c871b6ae20f5d3fe907e506b814bc82aff99d8400",
  "./stage-light-panel-import.js": "87b65176933f7a75373c16d6ec394bf9a108fd1cbe75aa2299663cf8e8057f54",
  "./stage-light-receiver.js": "a0ee31f95b514ba1a87adf768874ffeba6ed5c7738f014dcb0cc120fd298a8c1",
  "./stage-light-render.js": "95dbf95d7e80d1f407846f5d9cf36da42459f51715541e869a294e8456221b5f",
  "./stage-light-schedule.js": "f74c13c75db31e3ddcc31b4efecb0b897d11e69717e11cd068c856e00a238918",
  "./stage-lighting-plan-overlay.js": "ea8c9830a6fceedb562766b5af4e8b66b1658117222a757580729805080d9791",
  "./stage-lighting-plans.js": "1f007edb394c6dc8aa5a942d80e601c48badfe757630d88c85915a457b25b39a",
  "./stage-machinery.js": "f1b3f7b668837feaa7aa5655b3340c579a6d93d946f0b70a0434e0eb7de37959",
  "./stage-metrics.js": "de54bb1d790e0594d3d6702ba78f7617b5f6bdd0bfe6320d1e4ca28e0ff4f2c2",
  "./stage-music-cues.js": "1569f5da540efaff17d751598f715f51d21665a49e7b97cc414e1de7a050b919",
  "./stage-panel-bottom.css": "8db9e1d10901ae85dccefd6f71aa1c950781d41d75319542a87b5b359c470829",
  "./stage-panel-columns.css": "9856142ace79e9837dad58831c13f2b6c02e5c86ebeac05c93d4ee3d1e1a1710",
  "./stage-performer-body.js": "d39b0fb0f90d2ea82287cb7bfd7b6ce31915ac2cdcb8c5aa1120f92ef1a8d365",
  "./stage-performer-contour.js": "9b0dddc1feb7f940655ba11d2b01ba28c0f23118b80054347a61118585617d97",
  "./stage-performer-motion.js": "54ae6087eaf4e21139718fa024ed43853b65506e020172ecb2006a454afa83b6",
  "./stage-plan-fit.js": "c7ef1a0fd6974528cc5faeed9f62cd2a7e24dc6016a02c45fd0afceb8c0167d4",
  "./stage-point-source.js": "301d0cec5d0377f2f5dcd20855a7e713b3866d704a961f2e1e484407fb1b3ff7",
  "./stage-pose-data.js": "7d81f1586bc9c05b816c197bf126ffef76600d733592fffdeca8119129f7f0ae",
  "./stage-project-backup-store.js": "4105fdba1be9e938027b5fd25380ec0075d8bfac26d9b0f4422d5e3e09943ae7",
  "./stage-project-bridge.js": "9e8ab20c7c929d15d0129d427e2787205edbb1889da7d497e3db433bab4dd410",
  "./stage-project-file.js": "68e0f75055bc113b2812b07cf8aba7bd8402cea76455d922b3ea6cce5c63f5c9",
  "./stage-project-library.js": "f9123f497f1e0efc1389e1b17ecf7d49361bdc02c950ae63290e69e894a5256b",
  "./stage-prompt-i18n.js": "9c14c0963df5cc19ce50c597f83eb4ed968fef0d5c8dc880a750c85ec942f253",
  "./stage-prop-shapes.js": "1baa137404fb91fe46894c696b91bd7a25deb7f2e20cd3fa552278b277295fe2",
  "./stage-pwa.js": "97943f1f764e1983f44f98d56ddff59a25411cbc946b229b26f37b7fe0790977",
  "./stage-q-link-model.js": "8a090f4f7b08a13337cb6c3fb7ad8e62a79cb68179a9098413def40ee63229b3",
  "./stage-q-link-owner.js": "26f908e5c711a76dad6b11161b5fc302d6bec2438e4ceffcb7e668add587d303",
  "./stage-q-link.css": "530051cc3cb4d3f74d8363c282062088ae0740b41298b3a4e7c3444f4f083478",
  "./stage-rehearsal-export.js": "d5c022663e853619b7adec53db5d14bc386192a0f1dcc2ea8a6fd264dda1b8c3",
  "./stage-reorder-motion.js": "1d0583d1231c48226ac371cf89dd7a446f4143bc5e512cdaff66d6c4aefa626f",
  "./stage-reorder-warning.js": "a0f999a4d64c00ddd54db637223c7584b8cd10c23d54c0ccbeaea9b38812d61c",
  "./stage-run-of-show-distribution.js": "150a0c9a752899e0408f0aaf0b3a878210d461b068783bf81c91689778715a8a",
  "./stage-run-of-show-files.js": "7cdf9fbb25124beb47a9ca8d51e0031bb6c8f6ced438fe281a2d8b583a8f3be0",
  "./stage-run-of-show-model.js": "c819ed7931b6c2a4f2f8669bc501b1e8d3ddbefc6e8c80c93b92ef3b622de660",
  "./stage-run-of-show-pane.js": "4032c5c95bbadd6e4b5623df9af11a81e22eb23f41bc066b19fae8b78c7ad653",
  "./stage-run-of-show.css": "763313d332d78ca8d875f2732ae7c079aeab4b4caf6c12b21388b35e84cbe793",
  "./stage-runtime.js": "568b5109cad60249ee97be3e07bba4ab73f4000b1db58089869d77bd6e43bb58",
  "./stage-samples/catalog.js": "af73c861e53dc7648a55ed9b25ba040c585d66be26a585c00817b083face3298",
  "./stage-samples/index.js": "466811dc14282d2378d8a8ae6470ae79cd354e90f3e7dd9bd1e4569c3f4dc158",
  "./stage-save-lifecycle.js": "0f524d972696fe0c05a92819222619d4bef855e7db3297808b0fa752f20feb0a",
  "./stage-scene-alternatives-ui.js": "884213e1ce464c88acb3cb4f0922e77bb21a92d84199729bd5280981a16829b5",
  "./stage-scene-alternatives.css": "17dd26ba8dc9b8285e6772d2b6b5dc6a78891957a850dd22bbe58a7da8d0499a",
  "./stage-scene-alternatives.js": "7e902cc40ded183b3a27d69a5d95dd7500914f29cc79eb66dafa050335409022",
  "./stage-scrim.js": "cc0e413ff6f39855e3c3ae90270fdf82cbced0cf4d939759d1ef63844fba502e",
  "./stage-script-editor.css": "d8e1109cd1e1dcc8a61728cbc97c232e2d782778bde7dee4553699ef596f2719",
  "./stage-script-editor.js": "47c6d2c5c237aa2e97edc510df117e6aa9e5ead474f182ec7190a7307e3adcd9",
  "./stage-session.js": "f1d1383be4a85241f3d5daa0019ccb74c82c097d41ebb96fd4282f946becff05",
  "./stage-set-builder.js": "492e0a4c0bd9e7be0b1776968b5e51a4637016c9e3153b01210fb9d5c06b6341",
  "./stage-set-model.js": "8a8c1966643451c7555124c67feaed931fb95c35ca771b3e4411df27f6dc2bd7",
  "./stage-shortcuts.js": "7d66bb0a4435d8fd9936460d7f4a82036f6abd0a3afcd2924228de70958fa4b0",
  "./stage-show-overview.css": "e1bf5440ff7cc01fd0e9a520c759ae21d109faea946a7bd0a5d0c4eca9bc2023",
  "./stage-show-overview.js": "4161bf82d0b1dea5146bba402e2a6f2b44a7cdce7ef88d64d9c688bcada39d90",
  "./stage-sketch.js": "2581f4f50df347e1b1dbe37c2b8a20e25a1a7ba20f1c9817c402c316558471ee",
  "./stage-sketch.webmanifest": "0ab8e36686ac90b28d77fce032662c29edff3f338720211f729d717220c19921",
  "./stage-storage-codec.js": "077dd1f6fe2f2b2127971b9083e4aa6c3968390c8a9b3047d59fa554472b1ac3",
  "./stage-storage-hygiene.js": "4ea309a5880f6e2bbf47d5fe47f37e2b81f65acc0404683c6164f3b8e8c35ee6",
  "./stage-storage-pressure.js": "973627ffbb2f34a99ccbda95729df1f15f1fb119927837f458193cdb2a638000",
  "./stage-storage-recovery.js": "e9654fa9a19e2559787f994a08818a15b8133a135040d8f2cafb78f325402f08",
  "./stage-study-export.js": "e02093b262bd7845a3d444cd9141d2539ba171beb69d29a6fc1a404b5e4b9e9e",
  "./stage-study-owner.js": "a05ac588733d39af467ea03bbc0f9d0c51f0642ace19057ec6c46ab48e32fe28",
  "./stage-study-pen.js": "449f63be4a76e12b7f1b544b157a1de6dcab20a9449303ef6d62fdb304434b0f",
  "./stage-study-reply-import.js": "afaf2f92d0346a1d397cb9216763e67fcb925759383d6676757c96f3480a4404",
  "./stage-study-reply-store.js": "ca8a5d5747a3263bb11eda2653230fddc55d613ae6ee7665b7d9a726b10f59f5",
  "./stage-study-reply.js": "4fb3c09b35ee115ba714e05673257ca801621297b6f0d6281e7d8da2eb52c126",
  "./stage-study-scene-keys.js": "87e2bec0d2616bee684c2c8808df902b06258c56f8734dfb15356f6e6fc38084",
  "./stage-study-sticky.js": "d31a597be702c19d36a5b192c30862bc7f560a3587bf443b802bb5ce096b0bbb",
  "./stage-study.css": "2187b05f3deed385c55b054c0b0bdcbedc10fe2cffc42b2ac6dcebb4dac201d4",
  "./stage-time-domain.js": "dd79d28cd9150ecd1233278566bd8b660114a024be7b8cb0625878c15987a757",
  "./stage-timecode.css": "839eb919d6851f26c41cdb565f05272cb28218c781bf04776abeaab0cd6ec0cc",
  "./stage-timecode.js": "7e94575752046f881ead5b60c0eb1a6845a4d5f31d7385046e68e5d91b0a73fd",
  "./stage-timeline.js": "9ae45a4de00af00ca15bf44b3dd3f5d874a259b12f698fb57f03fca592a3af64",
  "./stage-usage.js": "a0aafe021cec0ee6bafa1fbdef764a499dd044ea45a747147a9b621c026f7566",
  "./stage-venue-curtains.js": "72a70f62b1099e9ec395cd90bf90d00baf7650ffc48a8034c2d4ec52e36b3114",
  "./stage-venue-editor.js": "c62ff6b3aa5ba423ea94de4fbc102b9026d35ad66ce6775ccbc2ad09e2be333b",
  "./stage-venue-lines.js": "cf56b94644d25f0cd9d90ff54558e4239ca119aacf78cf453504b2a3a3ae04c7",
  "./stage-venue-preview.css": "9de7f7e37ea52905ad9bd73e8c636c818e25129b197a572899991c39ccf06d2f",
  "./stage-venue-preview.js": "04bbe91addb395c0576437487c2d41de6f08302fae63b662eea108d9c71eda47",
  "./stage-venue-report.js": "96bdf23d97249dc10ae9ab74ec4c3b783f58607e2138909e29c05b44dd8dcaf6",
  "./stage-venue-underlay.js": "102d21a0b717f5fed59239b7affd29f405a1a655cc82c1bcf3afebb0f4e9e43c",
  "./stage-venue-viewpoints.css": "59c8ef809b1107e28312bcd9ca86413950bbbca923c2c7772ff6d0995758ff7e",
  "./stage-venue-viewpoints.js": "7dde650fc75b1c5798e9786bb0917d66343a31854e7c606170b285aa7e657b8b",
  "./stage-venues.js": "a6c75707583b613f3893a8d5b344033fa39d5e73013512ac3a15bb80f1b81b15",
  "./stage-virtual-room.js": "0eb5dcfb591846004ff08bfe3a9275011d97950a7414ad3f68bafdcde1c19575",
  "./stage-vox-panel.css": "1963ebb7b3ea7640269c300839b88bfd7f664214958b7d5d5a2376e95a5faa14",
  "./stage-vox-panel.js": "4fe30f1118e638c1e355ccb7eef12f4a9698f9664a863cac1756b34f922d3ed2",
  "./stage-web-analytics.js": "d5f98f2e51b0be8e633eb22f56a1600087c57014c615dcf074163ca7065c811e",
  "./stage-welcome.css": "4884f6162dce05f6035b12db795c5e4ba911717926e32edb6abc891fb31c75a4",
  "./stage-welcome.js": "5971eb2f77bbfac3de574e4c87eed266c4f6397ca1b251b377f3c619a27ecb0a",
  "./stage.html": "92a3481f54bf17fd0ffdf86c5576cec8a916fab485e71a79c7dc736dd8ab69af",
  "./storage-recovery-ui.js": "7f97d1023c95c3498d29e5630cf6cd1d3fb43ee2300b646051bccb6704cf2a2b",
  "./storage-recovery.html": "5c37528af0013c177453ac25c939c63d82ca699a03850312e5fe43faa3ee9b8d",
  "./style.css": "5bc3bb6e022f791445fe34a03afbe35eaba7360e908ecfc0e75ec9ac628ab43e",
  "./stage-bundle-head-runtime.a31054b601fff759023fb8920f8c1446fc860b944de63fc041bc09f1c9ce218a.js": "a31054b601fff759023fb8920f8c1446fc860b944de63fc041bc09f1c9ce218a",
  "./stage-bundle-head-edition.c4a58c3460424f1de474f6eb16ee673ef637f25f267c647a04a870348484b875.js": "c4a58c3460424f1de474f6eb16ee673ef637f25f267c647a04a870348484b875",
  "./stage-bundle-head-light.97a059967d9e4417626aa854852f1e1f328f0bce9533e66c1a0c8f95f2685162.js": "97a059967d9e4417626aa854852f1e1f328f0bce9533e66c1a0c8f95f2685162",
  "./stage-bundle-body-before-manual.974380e2008b6417d9edf6b4a94ab73716166966805d9977f88a19dd7be86712.js": "974380e2008b6417d9edf6b4a94ab73716166966805d9977f88a19dd7be86712",
  "./stage-bundle-manual-scope.0537abee0b7acb692a76a4ed031825da3d1dc47c68cd17fe0346015a0099b5c3.js": "0537abee0b7acb692a76a4ed031825da3d1dc47c68cd17fe0346015a0099b5c3",
  "./stage-bundle-manual-meta.0483120bcaae80a2b983ed8cdecd2b81a85e0a3c35dacc1bc5ccecc75d910178.js": "0483120bcaae80a2b983ed8cdecd2b81a85e0a3c35dacc1bc5ccecc75d910178",
  "./stage-bundle-body-before-language-1.45cbbe90a6d9a68a352adacf31020aa83d1adfc06a5898bf64caaf346fbc7b70.js": "45cbbe90a6d9a68a352adacf31020aa83d1adfc06a5898bf64caaf346fbc7b70",
  "./stage-bundle-body-before-language-2.3492c318153e08fbb3e30146a1fd7baeebbe38f5aed4a0f33210252f8145c602.js": "3492c318153e08fbb3e30146a1fd7baeebbe38f5aed4a0f33210252f8145c602",
  "./stage-bundle-body-before-language-3.25af597d569b415fb35de55c85e40ac3d7a5c5f46a7542ae227e2753fcf9b2f5.js": "25af597d569b415fb35de55c85e40ac3d7a5c5f46a7542ae227e2753fcf9b2f5",
  "./stage-bundle-language-loader.b62552bd0e4435ffecf1ee4d6ad032ed515ec8e644350ab80b12fd7e4fa69fae.js": "b62552bd0e4435ffecf1ee4d6ad032ed515ec8e644350ab80b12fd7e4fa69fae",
  "./stage-bundle-body-after-language.aa12d87b0a4504c408ceaa0cecd733dc35a9fa5b9745b112456111223b7052a8.js": "aa12d87b0a4504c408ceaa0cecd733dc35a9fa5b9745b112456111223b7052a8",
  "./stage-bundle-body-after-field-css-1.5d7fd1c42f35a2e05ee8ec7f8a9de82de6273cf46b264f02fa055fe0983c065d.js": "5d7fd1c42f35a2e05ee8ec7f8a9de82de6273cf46b264f02fa055fe0983c065d",
  "./stage-bundle-body-after-field-css-2.bec39f12e3df29b217a67942679c238c6c9224b1e0a770049eaef90e5df79eb0.js": "bec39f12e3df29b217a67942679c238c6c9224b1e0a770049eaef90e5df79eb0",
  "./stage-bundle-body-after-field-css-3.80fb1161611b5e9a2dfbb855101ff8198e9bfc48c57f13ddc03e148e58dec66c.js": "80fb1161611b5e9a2dfbb855101ff8198e9bfc48c57f13ddc03e148e58dec66c",
  "./stage-bundle-base.fb592fb0e0eced99f439e9b16c843f760529df98449af80cc29901818d5c2295.css": "fb592fb0e0eced99f439e9b16c843f760529df98449af80cc29901818d5c2295",
  "./stage-bundle-head-before-light.255fd21e9e2c0483cf789886c14220f0675bbe64e676aca94b145b1bb9f45dc0.css": "255fd21e9e2c0483cf789886c14220f0675bbe64e676aca94b145b1bb9f45dc0",
  "./stage-bundle-head-after-light.368fbb075ef1cfc1f7ec8ad56bf8d136e59437570b86b8e0fa373e9e489cfaae.css": "368fbb075ef1cfc1f7ec8ad56bf8d136e59437570b86b8e0fa373e9e489cfaae",
  "./stage-bundle-field.abe3a0c820e9d04bafcee1655ae8bd324132d053e220de16db302d2f0b019d2d.css": "abe3a0c820e9d04bafcee1655ae8bd324132d053e220de16db302d2f0b019d2d",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-large.shosai-light-design.json": "1f7e6cfbe8fc4aeaebfb98091927975bdd5b70abee01732a8507abb1f9b15f80",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-lighting-presets-v1.json": "8dd39b8eb9e72c633e35b7c2fe40030d384ea122a935c5b95d73a7b44750c0fb",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-mid.shosai-light-design.json": "803b4189294cb4199b3849e17b658a965e3363eb3cb9bcd38f985bd7ea276e7a",
  "./docs/proscenium-lighting-presets-2026-09-15/proscenium-small.shosai-light-design.json": "4b47f2cbdb53f808e177fccff5cd469bb5ffdeb5131d59f04f548df233cfc670",
  "./light-design/app.js": "d88e236e6a08b1096cbd77713f64f81c783a32fd615bbc880effb42eb849ac68",
  "./light-design/assist.js": "50cee42d026114b933d129dbcedb3f7b127accac9b974e81d46e644d05873bf0",
  "./light-design/embed.css": "c3b09f5db4924a7732f9c97f249c5f0dcf98c834eb912cd35c60aad3e7fbbce5",
  "./light-design/embed.js": "b0581a0aea26ebf91eca47253d2009e93d7b1feffff675cd70d8ac39b22b2afc",
  "./light-design/index.html": "236d5a6e0d2970dee87d999de3cb593f2ba27db02a9f0b7945e79f6b4af88546",
  "./light-design/laser-effects-ui.js": "d54086b10aa3f0002e8f83875124a1a96d36f9abb391e612ebae3cf119c21b20",
  "./light-design/light-presets-ui.js": "f9e82f4c3310e45a565f8893804e1d7c990f494625265c85121013f41b56a80c",
  "./light-design/light-presets.js": "fb83c21851b59cbedbdc14bd1cf027c8f2486542136e447c1ea231de7e4a1551",
  "./light-design/part-lighting-flow.js": "a4d0eb919d028d38837cc0493bdcfa131d968ff986acecd26d731de954b15438",
  "./light-design/part-lighting-model.js": "732c195107760c1acdda4607314ab3754ff81412acc4485a9aa8108212089744",
  "./light-design/position-names-ui.js": "e9bae01b62cbbc6940a2c6e636cb400167ee9ac1cd5303f53917438bbcb7ff82",
  "./light-design/position-names.css": "f92fa6115c7f8c6fcab0094bb3772e6c4de4203052e6c25b6b64193a4b50ddd4",
  "./light-design/position-placement-ui.js": "5575f6cd6dae18301951cfe264835343958010686d6538eab3d60d1e27e76b94",
  "./light-design/selected-light-presets-engine.js": "2d523c4fa0597b84b467d4d94a93fea67caca66b0aad881e4c2d15d63b00b6c0",
  "./light-design/selected-light-presets-ui.js": "f102e610a21b4bfe66816a7582350e0080c211a240217db79564995831add835",
  "./light-design/simple-lighting-ui.js": "30d6530c3dcd1db08897cf3bb15ee48c1a0c78118b903a7b8dd9e4af9e7a9233",
  "./light-design/simple-lighting.css": "5c7d3247d929d44ca12b225013ad98ff6c7a76283013a87568335875980c3798",
  "./light-design/stage-figure.js": "1bcf924d9d12af49d733fcbf2f158c92b1795fdd62ed3bf59bb5ec1b9b76f512",
  "./light-design/ui-i18n.js": "c03d35abfb65aa6d2536c59444efbd6a21eabf212e32c8569e27765abf1ddc05",
  "./light-design/volume-light.js": "a18410732f103395036d02a903bc5d357e9d442469ba3081f7f71ad93e2654f5",
  "./stage-set-render.js": "f50cacd9bf6272e78ed90203439d1245da13411a40fbc58f3ecf60feb042434d",
  "./formation/presets/editor.css": "f691a59be7e5a4b51536c86dd792856a569372f438a1915d5124d6cde92f1e35",
  "./formation/presets/editor.html": "24a9a4a0c0ad468fca4fc403b01471fb713104f682fafc04c618fe0c9705d8d8",
  "./formation/presets/editor.js": "968352ff812739b1f186048a03277cab8d96d35d5c1aacd0210e45e7bf52c16f",
  "./gamma-ui-i18n.ko.js": "f48754306c41a2e2f24333a2d1a09d173304614564a9f8c4c0b6684ccfaaa9ee",
  "./stage-i18n.ko.js": "e25a5694b92023696c8254fe6266559e3a410872a58a6a70dc71a956dc6b6bdd",
  "./stage-i18n.zh-Hans.js": "1bf0f41fd5017bf72c7cce7194c1c9d070abbbb0c9a59dd751f6e203a0ef547c",
  "./stage-i18n.zh-Hant.js": "e3e1385e84499f328ca5a16236075c1c222f487742926fcf26e64d7185793365",
  "./manual-gamma/index.html": "a1c298001e0f8929ba2e976b00b82167102017e43702f19ce501dd448fe7c715",
  "./manual/manual-content.js": "d079d7c5546410974e7bd7f66943ce76916bcecfbc880a3ce13e23bdbbe488e6",
  "./manual/manual-page.js": "30034efb5f6c06d7b2a1f8e9f78b06e8a6303a97762ca26374f828e954080134",
  "./manual/manual.html": "88ba8bd4b824f693b7484eeab2c96ee6a8ad1b44568149f52118811774699594",
  "./manual/quick-en.html": "5b9dcab686387b56ff7695c60bd21cb4f1bcaa287fbad7b830c5f54723be5b90",
  "./manual/quick-en.js": "c280816d754f60b43f67ef81fba0117338f7059b4215b52589ca2ee7e008e3d6",
  "./manual/quick.html": "779692449246d4d9208ba35957afe0d84847a9377217eb987219c1109121dc07",
  "./manual/quick.js": "c280816d754f60b43f67ef81fba0117338f7059b4215b52589ca2ee7e008e3d6",
  "./run-of-show/distribution.js": "307335e4156318a0928bd382937eb83c189ff00cb800bd310047945fd315e40f",
  "./run-of-show/editor.css": "5302adf2fc1c39a4b77cb545903358bae2ba03e481d92f7267a89fd69c0497c2",
  "./run-of-show/editor.js": "26f2f2dde6af9902c59b20ed4aa06d075c27b81eb6fb3711b9bb0056e0065888",
  "./run-of-show/images.js": "491a472fb91d1650cff1af4513c7ae4c774ef6efb8219c6e2c51460f4bea63ce",
  "./run-of-show/index.html": "c8acba3899940a207ff269df3c4e61d73366a6614159691be6344e975326e465",
  "./run-of-show/layout.js": "a390eaa1ba7e72fcc886d01b64b057cb9714fbf8880a1344d589909ace39d650",
  "./run-of-show/pagination.js": "e1c0b66af7d1d1a6fed74b06e45b56e5d71239ed10bb7b6f3bc89d6aefd7f07a",
  "./run-of-show/panels.js": "b019b340aee5d9b9781b2809576d972465633a08fb77937c6e50682bf8f25271",
  "./run-of-show/paper-edit.js": "1bcd09ba0cc8c00c709c1c02e796aaeda08a63bbbd18d9d43f5e2e88d6ef216e",
  "./run.css": "993ef0b5b7f7102b7205951b382bb29e99917faef2d1af76128cba09367fa2cc",
  "./stage-drive-backup-browser.js": "7eaa72b92547faca6ec9f8cf3f7e2d75ba9d39d4850ebf736bc19d3a7f8f4f89",
  "./stage-drive-backup-controller.js": "636011d3f31dd5e8659398578152399fa1beee75196198efc578ab474051da2a",
  "./stage-drive-backup-scheduler.js": "ed91bbfc32dbd1f4e902c7480ebef6ce3e09b362be250b133e6785a04f6dceaa",
  "./stage-drive-backup-snapshot.js": "85eb56cd05e4b24fe090edd5be9b4550a97223fa8ea3028d058ba4c3ce501290",
  "./stage-drive-backup-store.js": "76fcd5832863d7afe9186d60719f30d809bf3246a0428e25e606ad4a569d5445",
  "./stage-drive-backup-ui.js": "cac0eecd38e424080f82f194c4e5298f57600fc69d680e04b4c1e83ed41676df",
  "./stage-work-folder-ui.js": "af37fe65ba0cae1025826f2845d0ae7cc2ec2d96d450e4c46bec3c0af3df499c",
  "./stage-work-folder.js": "ae07dfd36676b0544f32713ee85e546206a05bbb65f2798fbbec7fa021ba48ba",
  "./stage-first-person.js": "b4f20ff2eaaa8ab93486ad468de083eaa522cc1a7137fb1219eaf41982887339",
  "./stage-samples/midsummer-rehearsal.json": "cc92c59e92e660352cd97ff44677e250492e74ce8698a0d77239f0f22f9f7a21",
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
let cleanupJob = null;
async function removePreviousCachesWhenReady() {
  if (cleanupJob) return cleanupJob;
  cleanupJob = (async () => {
    const cache = await caches.open(CACHE_NAME);
    if (!await hasCompleteAppShell(cache)) return false;
    const previousNames = (await caches.keys()).filter(olderShellName);
    if (!await inheritOpenedGroups(previousNames, cache)) return false;
    const entries = await cache.keys();
    await Promise.all(entries.filter(request => {
      const url = new URL(request.url);
      return APP_SHELL_PATHS.has(url.pathname) && !APP_SHELL_URLS.has(url.href);
    }).map(request => cache.delete(request)));
    await Promise.all(previousNames.map(key => caches.delete(key)));
    return true;
  })();
  try { return await cleanupJob; } finally { cleanupJob = null; }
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
    const shell = { cacheName: CACHE_NAME, urls: APP_SHELL_WARM_URLS, groups: APP_SHELL_GROUPS };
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
    const job = ensureGroup(event.data.group).then(result => {
      port?.postMessage(result);
      if (result.ready) return removePreviousCachesWhenReady();
    }).catch(() => port?.postMessage({ group: event.data.group, ready: false }));
    if (typeof event.waitUntil === "function") event.waitUntil(job);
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

function offlineFeatureResponse(request) {
  const url = new URL(request.url);
  const requested = url.searchParams.get('lang') || request.headers?.get('Accept-Language')?.split(',')[0] || 'ja';
  const lang = requested.startsWith('zh') ? (/Hant|TW|HK/i.test(requested) ? 'zh-Hant' : 'zh-Hans') : requested.startsWith('ko') ? 'ko' : requested.startsWith('ja') ? 'ja' : 'en';
  const text = APP_SHELL_OFFLINE_TEXT[lang].replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  // 未取得の編集画面を起動しない。JS・保存処理を持たない案内だけを返す。
  return new Response('<!doctype html><html lang="' + lang + '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + text + '</title><body><p>' + text + '</p></body></html>', {status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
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
  let initialLookupFailed = false;
  event.respondWith(
    (VERIFY_SHELL ? Promise.resolve() : caches.open(CACHE_NAME).then(cache => cache.match(request))).catch(() => {
      initialLookupFailed = true;
    }).then((cached) => {
      if (cached) return cached;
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
