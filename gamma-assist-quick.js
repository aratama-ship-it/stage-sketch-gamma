// Read-only troubleshooting under More actions.
export function quickText(mode,input,t) {
  const prefix=t('quick.prompt.'+mode),extra=String(input||'').trim();
  // Never silently truncate a user's question to make room for the starter.
  return extra||prefix;
}
export function mount({panel,t,send}) {
  const doc=panel.ownerDocument;
  const css=doc.createElement('link');css.rel='stylesheet';css.href='gamma-assist-quick.css?v=20261212-v0423';doc.head.append(css);
  const button=doc.createElement('button');
  button.type='button';button.className='assist-draft';button.dataset.assistQuick='help';button.dataset.assistText='quick.help';
  button.addEventListener('click',()=>send('help'));
  const notice=doc.createElement('p');
  notice.className='assist-notice';notice.dataset.assistText='quick.notice';notice.id='assist-quick-notice';
  button.setAttribute('aria-describedby',notice.id);
  panel.querySelector('[data-assist=modes]').append(button,notice);
  return {
    isMode:mode=>mode==='help',
    text:(mode,value)=>quickText(mode,value,t),
    prepare:()=>({quick:{kind:'help'}}),
    refresh:(busy,ended)=>{button.disabled=busy||ended;},
  };
}
