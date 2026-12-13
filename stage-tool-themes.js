(function (root) {
  "use strict";

  // Draft copy for review. Saved values are independent of these labels.
  const THEME_LABELS_DRAFT = Object.freeze({
    heading: { ja: "道具テーマ", en: "Tool themes", "zh-Hans": "工具主题", "zh-Hant": "工具主題", ko: "도구 테마" },
    lighting: { ja: "照明", en: "Lighting", "zh-Hans": "灯光", "zh-Hant": "燈光", ko: "조명" },
    standard: { ja: "なし", en: "None", "zh-Hans": "无", "zh-Hant": "無", ko: "없음" },
    console: { ja: "照明卓", en: "Lighting console", "zh-Hans": "灯光控制台", "zh-Hant": "燈光控制台", ko: "조명 콘솔" },
    stage: { ja: "舞台", en: "Stage", "zh-Hans": "舞台", "zh-Hant": "舞台", ko: "무대" },
    stageScript: { ja: "台本（舞台）", en: "Stage prompt book", "zh-Hans": "舞台提示本", "zh-Hant": "舞台提示本", ko: "무대 진행 대본" },
    dialogue: { ja: "セリフ", en: "Dialogue", "zh-Hans": "台词", "zh-Hant": "台詞", ko: "대사" },
    scriptBook: { ja: "セリフ台本", en: "Dialogue script", "zh-Hans": "台词剧本", "zh-Hant": "台詞劇本", ko: "대사 대본" },
    runOfShow: { ja: "進行表", en: "Run of show", "zh-Hans": "演出流程表", "zh-Hant": "演出流程表", ko: "진행표" },
    program: { ja: "公演プログラム（画面だけ）", en: "Show program (screen only)", "zh-Hans": "演出节目单（仅屏幕）", "zh-Hant": "演出節目單（僅螢幕）", ko: "공연 프로그램 (화면 전용)" },
  });
  const STANDARD = "standard";
  const screenThemeOptions = [
    ["lighting", "console", "console"],
    ["stage", "stage-script", "stageScript"],
    ["dialogue", "script-book", "scriptBook"],
    ["runOfShow", "program", "program"],
  ];
  const screenThemes = new Map(screenThemeOptions.map(([screen, value]) => [screen, value]));
  const savedThemes = prefs => {
    const value = prefs?.toolThemes;
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  };

  function read(prefs, screen) {
    const alternate = screenThemes.get(screen);
    return alternate && savedThemes(prefs)[screen] === alternate ? alternate : STANDARD;
  }

  function withTheme(prefs, screen, value) {
    if (!screenThemes.has(screen) || (value !== STANDARD && value !== screenThemes.get(screen))) return prefs;
    return { ...prefs, toolThemes: { ...savedThemes(prefs), [screen]: value } };
  }

  function mountPreferences(document) {
    const anchor = document?.getElementById("stage-scene-thumbnails-preference");
    if (!anchor || document.getElementById("stage-pref-tool-themes")) return;

    const rows = screenThemeOptions.map(([screen, value, copy]) => {
      const name = `stage-tool-theme-${screen}`;
      const title = `${name}-title`;
      return `
        <div class="stage-tool-theme-row" role="radiogroup" aria-labelledby="${title}" data-tool-theme-screen="${screen}">
          <span id="${title}" data-tool-theme-copy="${screen}"></span>
          <div class="stage-tool-theme-options">
            <label><input type="radio" name="${name}" value="${STANDARD}" checked><span data-tool-theme-copy="standard"></span></label>
            <label><input type="radio" name="${name}" value="${value}"><span data-tool-theme-copy="${copy}"></span></label>
          </div>
        </div>`;
    }).join("");
    anchor.insertAdjacentHTML("beforebegin", `
      <section class="stage-pref-tool-themes" id="stage-pref-tool-themes" aria-labelledby="stage-tool-theme-title" data-no-i18n hidden>
        <h3 class="stage-pref-name" id="stage-tool-theme-title" data-tool-theme-copy="heading"></h3>${rows}
      </section>`);
  }

  const draftText = key => THEME_LABELS_DRAFT[key].ja;
  const draftTranslations = language => Object.fromEntries(
    Object.entries(THEME_LABELS_DRAFT).map(([key, labels]) => [`toolTheme.${key}`, labels[language]])
  );
  const api = Object.freeze({ read, withTheme, draftText, draftTranslations });
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  root.SHOSAI_STAGE_TOOL_THEMES = api;
  const codes = ["en", "zh-Hans", "zh-Hant", "ko"];
  const entries = Object.fromEntries(Object.entries(THEME_LABELS_DRAFT).map(
    ([key, labels]) => [`toolTheme.${key}`, codes.map(code => labels[code])]
  ));
  const registration = { codes, entries };
  if (root.SHOSAI_I18N_WORDING) root.SHOSAI_I18N_WORDING.register(registration);
  else (root.SHOSAI_I18N_WORDING_REGISTRATIONS ||= []).push(registration);
  // Stage entry points load this after the settings markup and before stage-sketch.js binds the radios.
  mountPreferences(root.document);
})(globalThis);
