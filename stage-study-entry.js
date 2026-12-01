(function () {
  const pages = /(^|\.)github\.io$/i.test(location.hostname);
  if (!pages) { document.write(document.getElementById('study-service-assets').innerHTML); return; }
  document.addEventListener('DOMContentLoaded', function () {
    const requested = new URLSearchParams(location.search).get('lang') || navigator.language || 'ja';
    const language = /^zh/i.test(requested) ? (/Hant|TW|HK/i.test(requested) ? 'zh-Hant' : 'zh-Hans') : requested.split('-')[0];
    const words = {
      ja: ['演者用リンクを開く', 'この画面は共有サービスから届いた演者用リンクで開きます。オーナーから受け取ったリンクを使用してください。', '舞台スケッチを開く'],
      en: ['Open a performer link', 'Open this view using the performer link sent by the show owner through the sharing service.', 'Open Stage Sketch'],
      ko: ['출연자 링크 열기', '공유 서비스를 통해 공연 소유자에게 받은 출연자 링크로 이 화면을 여세요.', '무대 스케치 열기'],
      'zh-Hans': ['打开演员链接', '请使用演出所有者通过共享服务发送给您的演员链接打开此页面。', '打开 Stage Sketch'],
      'zh-Hant': ['開啟演員連結', '請使用演出擁有者透過分享服務傳送給您的演員連結開啟此頁面。', '開啟 Stage Sketch']
    };
    const selected = words[language] ? language : 'en'; document.documentElement.lang = selected;
    const labels = words[selected];
    const main = document.createElement('main');
    main.style.cssText='max-width:620px;margin:12vh auto;padding:24px;font:17px/1.8 system-ui;color:#302a24;background:#f5f1e8';
    const title=document.createElement('h1');title.textContent=labels[0];
    const note=document.createElement('p');note.textContent=labels[1];
    const link=document.createElement('a');link.href='./stage.html';link.textContent=labels[2];link.style.color='#24517a';
    main.append(title,note,link);document.body.replaceChildren(main);document.body.style.background='#f5f1e8';
  }, {once:true});
})();
