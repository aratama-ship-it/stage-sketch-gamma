(() => {
  const toggle = document.querySelector('.login-password-toggle');
  const password = document.querySelector('input[name="pass"]');
  toggle?.addEventListener('click', () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.setAttribute('aria-label', show ? toggle.dataset.hidePassword : toggle.dataset.showPassword);
  });

  const next = document.querySelector('input[name="next"]');
  if (next && location.hash && !next.value.includes('#')) next.value += location.hash;
})();
