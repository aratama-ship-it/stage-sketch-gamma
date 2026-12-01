/* 25-6 confirmation stays in the consultation panel and uses its existing controls. */
export function mount({panel, t, lang, setAssistLabel, allowed, isBusy, isEnded, organizeModes, reveal}) {
  const model = window.GAMMA_ASSIST_PAIR;
  const get = key => panel.querySelector('[data-assist="'+key+'"]');
  const composer = get('input');
  const word = (key, values) => t('pair.'+key, values);
  const button = (key, action, className = 'assist-draft') => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.dataset.assistText = 'pair.'+key;
    el.textContent = word(key);
    el.addEventListener('click',action);
    return el;
  };
  const notice = document.createElement('p');
  notice.className = 'assist-notice';
  notice.dataset.assist = 'pairStatus';
  notice.setAttribute('role','status');
  notice.tabIndex = -1;
  const send = button('button',sendPair);
  const real = button('realButton',openPreview);
  real.dataset.assist = 'pairReal';
  real.setAttribute('aria-describedby','assist-pair-status');
  send.dataset.assist = 'pairSend';
  send.setAttribute('aria-describedby','assist-pair-status');
  notice.id = 'assist-pair-status';
  get('form').append(notice);
  let run, clarification, preview, working = false, composing = false;
  const nameWarnings = new Set(['realNames','realOutsideCast','realRosterMissing','realUnregisteredNames']);
  function setNotice(key, usage, remaining) {
    notice.replaceChildren();
    for (const [label, value] of [[key],[usage],['pair.realRemaining',remaining]]) {
      if (!label || label === 'pair.realRemaining' && value == null) continue;
      const part = document.createElement('span');
      if (notice.childNodes.length) notice.append(document.createTextNode(' '));
      if (value == null) part.dataset.assistText = label;
      part.textContent = t(label,{n:value});
      notice.append(part);
    }
  }
  const setStatus = key => setNotice(key && 'pair.'+key);
  function blockOtherSend() {
    if (!preview && !working) return false;
    setStatus('blocksOtherSend');
    return true;
  }
  function clearCard() { run?.card.remove(); run = null; }
  function closePreview() {
    if (!preview) return;
    clearTimeout(preview.timer);
    preview.card.remove();
    preview = null;
  }
  const bridge = () => window.GAMMA_STAGE_PAIR;
  const authorized = () => allowed() && model.realLanguage(lang());
  function attachMode(button) {
    // A detached entry missed any translations loaded while it was unavailable.
    setAssistLabel(button,t(button.dataset.assistText));
    get('modes').append(button);
  }
  function syncAvailability() {
    const wasMock = send.isConnected, wasReal = real.isConnected;
    if (bridge()?.isFixture()) {
      if (!send.isConnected) attachMode(send);
    } else if (send.isConnected) {
      send.remove();
      clarification = null;
      clearCard();
      if (!preview && !working) setStatus('');
    }
    if (authorized() && bridge()?.available()) {
      if (!real.isConnected) attachMode(real);
    } else if (real.isConnected) {
      real.remove();
      if (preview) {
        closePreview();
        setStatus(authorized() ? 'stale' : 'realUnavailable');
      }
    }
    if (send.isConnected !== wasMock || real.isConnected !== wasReal) organizeModes();
  }
  window.addEventListener('stage-pair-source-change',syncAvailability);
  window.addEventListener('gamma-assist-availability',syncAvailability);
  syncAvailability();
  function sameSource(a,b) {
    return a && b && ['projectId','sceneId','alternativeId','generation','basis','selectionBasis'].every(key => a[key] === b[key]);
  }
  function failure(code) {
    if (code === 'stale-or-blocked' || code === 'source-save-failed') return 'stale';
    if (code === 'duplicate-request') return 'saved';
    return word(code) ? code : 'saveFailed';
  }
  function confirm(text, clarified, before, reply, remote) {
    const card = document.createElement('section');
    card.className = 'assist-confirm';
    card.dataset.assist = 'pairReview';
    const list = document.createElement('ul');
    for (const option of reply.options) {
      const li = document.createElement('li'), title = document.createElement('strong');
      title.textContent = word('option'+option.id)+' · '+option.title;
      li.append(title,document.createTextNode(' — '+option.description));
      list.append(li);
    }
    const question = document.createElement('p');
    question.textContent = reply.question;
    const launch = remote ? real : send;
    const ticket = {card,remote,id:remote?.id ?? crypto.randomUUID()};
    const apply = button('apply',async () => {
      if (working || run !== ticket || panel.hidden) return;
      if (isBusy()) { setNotice('busyKeepInput'); return; }
      if (remote && (!authorized() || !launch.isConnected
          || !sameRealRequest(remote,bridge()?.context()))) {
        clearCard(); setStatus(authorized() ? 'stale' : 'realUnavailable'); return;
      }
      if (!launch.isConnected) return;
      const composerWasDisabled = composer.disabled;
      working = apply.disabled = cancel.disabled = launch.disabled = true;
      if (remote) composer.disabled = true;
      setStatus('saving');
      try {
        const result = await window.GAMMA_STAGE_EDIT.apply({requestId:ticket.id, expected:before,
          target:{mode:'newAlternativePair'}, text, clarified, reply:remote?.wire ?? reply,
          ...(remote ? {real:{basis:remote.basis,kinds:remote.kinds,exits:remote.exits}} : {})});
        if (run !== ticket) return;
        if (result.ok || result.committed) {
          apply.remove(); cancel.remove();
          setStatus(result.ok ? 'saved' : 'savedReopen');
          if (result.ok) reveal();
        } else {
          clearCard();
          setStatus(failure(result.error?.code));
        }
      } catch { if (run === ticket) { clearCard(); setStatus('saveFailed'); } }
      finally {
        working = launch.disabled = false;
        if (remote) composer.disabled = composerWasDisabled;
        syncAvailability();
      }
    }, 'assist-back');
    const cancel = button('cancel',() => { clearCard(); setStatus(''); launch.focus(); },'assist-back');
    apply.dataset.assist = 'pairApply'; cancel.dataset.assist = 'pairCancel';
    if (remote) {
      const label = document.createElement('p');
      label.dataset.assistText = 'pair.aiDescription';
      label.textContent = word('aiDescription');
      card.append(label);
    }
    card.append(list,question,apply,cancel);
    get('log').append(card);
    get('log').scrollTop = get('log').scrollHeight;
    run = ticket;
  }
  async function sendPair() {
    if (blockOtherSend() || isBusy() || isEnded() || !send.isConnected || panel.hidden || composer.disabled) return;
    clearCard();
    const context = window.GAMMA_STAGE_PAIR?.context();
    const text = composer.value.trim();
    const clarified = !!clarification;
    if (clarified && !sameSource(clarification,context?.expected)) {
      clarification = null; setStatus('stale'); return;
    }
    try {
      const prepared = model.prepare(context,text,clarified);
      if (prepared.question) {
        clarification = context.expected;
        setStatus('clarify'); composer.focus();
        return;
      }
      clarification = null;
      working = send.disabled = true;
      setStatus('waiting');
      const reply = await model.ask(prepared,word);
      if (!send.isConnected || panel.hidden) return;
      const now = window.GAMMA_STAGE_PAIR.context();
      if (isBusy() || !now.editable || !sameSource(context.expected,now.expected)) { setStatus('stale'); return; }
      model.planAlternatives(prepared,reply,{pieces:context.expected.pieces,rehearsal:context.rehearsal});
      setStatus('ready');
      confirm(text,clarified,context.expected,reply);
    } catch (error) {
      clarification = null;
      setStatus(failure(error.code));
    } finally { working = send.disabled = false; }
  }

  function openPreview() {
    if ((working && blockOtherSend()) || isBusy() || isEnded() || panel.hidden || composer.disabled) return;
    if (!authorized()) { setStatus('realUnavailable'); return; }
    clearCard();
    closePreview();
    clarification = null;
    const card = document.createElement('section');
    card.className = 'assist-confirm';
    card.dataset.assist = 'pairPreview';
    const choices = document.createElement('div');
    choices.className = 'assist-pair-choices';
    const kinds = [];
    const exits = [];
    function toggleChoice(toggle, selected, value) {
      const index = selected.indexOf(value);
      if (index < 0) selected.push(value);
      else selected.splice(index,1);
      toggle.setAttribute('aria-pressed',String(index < 0));
      refreshPreview();
    }
    for (const kind of model.realKinds) {
      const toggle = button(kind,() => toggleChoice(toggle,kinds,kind),'assist-back');
      toggle.dataset.pairKind = kind;
      toggle.setAttribute('aria-pressed','false');
      choices.append(toggle);
    }
    const details = document.createElement('div');
    details.dataset.assist = 'pairPayload';
    const request = button('sendReal',sendReal,'assist-back');
    request.dataset.assist = 'pairSendReal';
    request.disabled = true;
    const cancel = button('cancel',() => { closePreview(); setStatus(''); real.focus(); },'assist-back');
    card.append(choices);
    const context = bridge()?.context();
    const outgoing = context?.targets?.filter(target => target.exit && target.start && target.end && !target.locked && !target.related);
    if (outgoing?.length) {
      const group = document.createElement('details'), heading = document.createElement('summary');
      heading.dataset.assistText = 'pair.exits';
      heading.textContent = word('exits');
      const people = document.createElement('div');
      people.className = choices.className;
      for (const [index,{castId}] of outgoing.entries()) {
        const name = context.cast?.find(person => person.castId === castId)?.name;
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'assist-back';
        toggle.dataset.assist = 'pairExit';
        toggle.textContent = (typeof name === 'string' && name.trim()) || word('exitLabel',{n:index+1});
        toggle.setAttribute('aria-pressed','false');
        toggle.addEventListener('click',() => toggleChoice(toggle,exits,castId));
        people.append(toggle);
      }
      if (people.childNodes.length) { group.append(heading,people); card.append(group); }
    }
    const nameReview = document.createElement('p');
    nameReview.dataset.assist = 'pairNameReview';
    nameReview.dataset.assistText = 'pair.nameReview';
    nameReview.textContent = word('nameReview');
    card.append(nameReview,details,request,cancel);
    preview = {card,kinds,exits,details,request};
    notice.before(card);
    refreshPreview();
    choices.firstElementChild?.focus();
  }

  function refreshPreview() {
    if (!preview || composing) return;
    clearTimeout(preview.timer);
    const {kinds, exits, details, request} = preview;
    preview.reviewed = null;
    request.disabled = true;
    details.style.visibility = '';
    details.removeAttribute('aria-hidden');
    details.replaceChildren();
    try {
      const context = bridge()?.context();
      const text = composer.value;
      const prepared = model.prepareReal(context,text,kinds,exits);
      const {payload} = prepared;
      for (const key of ['sendPreview','sendConfirm']) {
        const paragraph = document.createElement('p');
        paragraph.dataset.assistText = 'pair.'+key;
        paragraph.textContent = word(key);
        details.append(paragraph);
      }
      if (prepared.rosterNotice) {
        const notice = document.createElement('p');
        const key = prepared.rosterNotice;
        notice.dataset.assist = 'pairRosterNotice';
        notice.dataset.assistText = 'pair.'+key;
        notice.setAttribute('role','status');
        notice.textContent = word(key);
        details.append(notice);
      }
      const list = document.createElement('ul');
      const row = (key, values) => {
        const li = document.createElement('li');
        li.className = 'assist-message';
        li.textContent = word(key,values);
        list.append(li);
      };
      row('message',{text:payload.text});
      for (const {k,start,end,facing} of payload.context.targets) {
        row('performer',{k,su:start.u,sv:start.v,eu:end.u,ev:end.v,facing});
      }
      row('dimensions',payload.context.size);
      row('duration',{seconds:payload.context.transitionSeconds});
      details.append(list);
      preview.reviewed = {prepared,text,before:context.expected,kinds:[...kinds],exits:[...exits],basis:model.realBasis(prepared)};
      request.disabled = false;
      setStatus('');
    } catch (error) {
      if (error.code === 'realLabelCollision') {
        const warning = document.createElement('p');
        const labels = error.labels.join(', ');
        warning.dataset.assist = 'pairLabelWarning';
        warning.setAttribute('role','status');
        warning.textContent = word(error.code,{labels});
        details.append(warning);
        setStatus('');
        return;
      }
      if (!nameWarnings.has(error.code) && error.code !== 'realNameAdjacent') { setStatus(failure(error.code)); return; }
      const key = error.code;
      const warning = document.createElement('p');
      warning.dataset.assist = 'pairNameWarning';
      if (!error.term) warning.dataset.assistText = 'pair.'+key;
      warning.setAttribute('role','status');
      warning.textContent = word(key,{term:error.term});
      details.append(warning);
      setStatus('');
    }
  }

  function sameRealRequest(reviewed, context) {
    if (!sameSource(reviewed.before,context?.expected)) return false;
    try {
      return model.realBasis(model.prepareReal(context,reviewed.text,reviewed.kinds,reviewed.exits)) === reviewed.basis;
    } catch { return false; }
  }

  async function sendReal() {
    if (working || isBusy() || isEnded() || panel.hidden || composer.disabled || !preview?.reviewed) return;
    if (!authorized()) { closePreview(); setStatus('realUnavailable'); return; }
    const reviewed = preview.reviewed;
    const context = bridge()?.context();
    if (composer.value !== reviewed.text || !sameRealRequest(reviewed,context)) {
      closePreview(); setStatus('stale'); real.focus(); return;
    }
    working = real.disabled = send.disabled = true;
    closePreview();
    setStatus('waitingReal');
    notice.focus();
    try {
      const result = await model.requestReal(reviewed.prepared);
      if (panel.hidden || !panel.isConnected) return;
      if (result.key) { setNotice(result.key,result.usage,result.remaining); return; }
      if (!authorized() || !sameRealRequest(reviewed,bridge()?.context())) {
        setNotice('pair.stale','pair.countedFailure',result.remaining);
        return;
      }
      try {
        model.planAlternatives(reviewed.prepared,result.reply,{pieces:context.expected.pieces,rehearsal:context.rehearsal});
      } catch (error) {
        setNotice('pair.'+failure(error.code),'pair.countedFailure',result.remaining);
        return;
      }
      setNotice('pair.ready',null,result.remaining);
      confirm(reviewed.text,false,reviewed.before,result.reply,{...reviewed,...result});
    } catch { setStatus('realUnavailable'); }
    finally { working = real.disabled = send.disabled = false; }
  }
  function schedulePreview() {
    if (!preview) return;
    preview.reviewed = null;
    preview.request.disabled = true;
    // Reserve the previous height while an obsolete preview is hidden.
    preview.details.style.visibility = 'hidden';
    preview.details.setAttribute('aria-hidden','true');
    clearTimeout(preview.timer);
    if (!composing) preview.timer = setTimeout(refreshPreview,120);
  }
  composer.addEventListener('input',schedulePreview);
  composer.addEventListener('compositionstart',() => {
    composing = true;
    schedulePreview();
  });
  composer.addEventListener('compositionend',() => {
    composing = false;
    schedulePreview();
  });
  new MutationObserver(() => { syncAvailability(); refreshPreview(); })
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  // An answer submitted while the clarification is visible follows the same local path.
  get('form').addEventListener('submit',event => {
    if (!clarification && !preview && !working) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!blockOtherSend() && clarification) void sendPair();
  },true);
  return {blockOtherSend};
}
