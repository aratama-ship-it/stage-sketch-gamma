/* 25-6 contract, shared by classic browser scripts and the Worker. */
(function (root) {
  'use strict';
  const MOCK_LIMITS = Object.freeze({description:240, question:240});
  // The older direct evaluation keeps its own cap.
  const ASSIST_PAIR_EVAL_MAX_TOKENS = 1_024;
  const ASSIST_PAIR_WORKER_MAX_TOKENS = 1_536;
  const ASSIST_PAIR_ACCOUNT_DAILY = 20;
  const ASSIST_PAIR_GLOBAL_DAILY = 100;
  const ASSIST_PAIR_MAX_TARGETS = 8;
  const ASSIST_PAIR_TITLE_LENGTH = 40;
  const WORKER_LIMITS = Object.freeze({description:100, question:100, operations:ASSIST_PAIR_MAX_TARGETS, decimalPlaces:4, strictText:true});
  const validPoint = p => p && Number.isFinite(p.u) && Number.isFinite(p.v);
  const bounded = p => validPoint(p) && p.u >= -.2 && p.u <= 1.2 && p.v >= -.2 && p.v <= 1.2;
  const exactKeys = (value, names) => value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key));
  const safeText = (value, limit, strict = false) => typeof value === 'string' && value.trim()
    && [...value].length <= limit
    && !(strict ? /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u : /[\u0000-\u001f\u007f]/).test(value);
  const operationKeys = Object.freeze({
    bend:['op','k','u','v'], delay:['op','k','fraction'], face:['op','k','facing'],
  });
  const fail = code => { throw Object.assign(new Error(code), {code}); };

  function* performerLabels(text) {
    // Adjacent text never hides a label. Consume the entire digit run and fold
    // full-width forms while keeping the original offsets and letter case.
    for (const {0: raw, index: start} of text.matchAll(/[pPｐＰ][0-9０-９]+/gu)) {
      yield {label:raw.normalize('NFKC'), start, end:start + raw.length};
    }
  }

  function isPerformerLabel(text) {
    const match = performerLabels(text).next().value;
    return match?.start === 0 && match.end === text.length;
  }

  function unknownPerformerLabels(text, targets) {
    const allowed = new Set(targets.map(({k}) => k));
    const unknown = new Set();
    for (const {label} of performerLabels(text)) {
      if (!allowed.has(label)) unknown.add(label);
    }
    return [...unknown];
  }

  function validOperation(op, decimalPlaces) {
    if (!Object.hasOwn(operationKeys, op.op) || !exactKeys(op, operationKeys[op.op])) return false;
    const precise = value => decimalPlaces === undefined || Number(value.toFixed(decimalPlaces)) === value;
    if (op.op === 'bend') return bounded(op) && precise(op.u) && precise(op.v);
    if (op.op === 'delay') {
      return Number.isFinite(op.fraction) && op.fraction > 0 && op.fraction <= .5 && precise(op.fraction);
    }
    return Number.isInteger(op.facing) && op.facing >= 0 && op.facing < 360;
  }

  function validateReply(reply, targets, limits) {
    if (!exactKeys(reply, ['options','question']) || !safeText(reply.question, limits.question, limits.strictText)
        || !Array.isArray(reply.options) || reply.options.length !== 2) fail('response');
    const allowed = new Map(targets.map(({k, allow}) => [k, allow]));
    const allowedKinds = new Set(targets.flatMap(({allow}) => allow));
    const maxOps = Math.min(targets.length, limits.operations ?? targets.length);
    for (const [index, option] of reply.options.entries()) {
      if (!exactKeys(option, ['id','title','description','ops']) || option.id !== index + 1
          || !safeText(option.title, ASSIST_PAIR_TITLE_LENGTH, limits.strictText)
          || !safeText(option.description, limits.description, limits.strictText)
          || !Array.isArray(option.ops) || !option.ops.length || option.ops.length > maxOps) fail('response');
      const seen = new Set();
      for (const op of option.ops) {
        if (!allowedKinds.has(op?.op)) fail('constraint');
        const permissions = allowed.get(op.k);
        if (!permissions || seen.has(op.k)) fail('target');
        if (!permissions.includes(op.op) || !validOperation(op, limits.decimalPlaces)) fail('constraint');
        seen.add(op.k);
      }
    }
    return reply;
  }

  const api = Object.freeze({ASSIST_PAIR_EVAL_MAX_TOKENS, ASSIST_PAIR_WORKER_MAX_TOKENS, ASSIST_PAIR_ACCOUNT_DAILY,
    ASSIST_PAIR_GLOBAL_DAILY, ASSIST_PAIR_MAX_TARGETS, ASSIST_PAIR_TITLE_LENGTH,
    MOCK_LIMITS, WORKER_LIMITS, bounded, validPoint, exactKeys, safeText,
    performerLabels, isPerformerLabel, unknownPerformerLabels, validateReply});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GAMMA_ASSIST_PAIR_CONTRACT = api;
})(typeof window !== 'undefined' ? window : globalThis);
