/* Public trust configuration only. Deployment must pin issuer + ES256 public JWKs
   here AND in the Mac bundle (GammaLicenseConfiguration). No production defaults.
   Never put a private JWK, password or Cookie in this asset. */
if (!globalThis.GAMMA_LICENSE_CONFIG) globalThis.GAMMA_LICENSE_CONFIG = Object.freeze({
  required: true,
  issuer: 'https://app.stagesketch.app',
  keys: Object.freeze({
    'gamma-lic-2026-11': Object.freeze({
      kty: 'EC', crv: 'P-256',
      x: '4N1Q9HV5tcPgOeJYSZQFHv7Uz6Wj5_JNjzht317aBns',
      y: 'wjQQYdu7yURAsuDgi809pr-ql7TSngQLgr1F94CVP6c'
    })
  })
});
