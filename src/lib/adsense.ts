const defaultClient = 'ca-pub-7777536386845474';
const defaultSlot = '9970802556';
const configuredEnabled = import.meta.env.PUBLIC_ADSENSE_ENABLED?.trim().toLowerCase();

// Keep local development placeholder-only unless ads are explicitly enabled.
export const adsenseEnabled =
  configuredEnabled === 'true' || (configuredEnabled !== 'false' && import.meta.env.PROD);
const configuredClient = import.meta.env.PUBLIC_ADSENSE_CLIENT?.trim();
const configuredSlot = import.meta.env.PUBLIC_ADSENSE_SLOT?.trim();
export const adsenseClient = adsenseEnabled
  ? (configuredClient || defaultClient)
  : undefined;
export const adsenseSlot = adsenseEnabled
  ? (configuredSlot || defaultSlot)
  : undefined;
