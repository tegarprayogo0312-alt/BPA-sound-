export type BpaAppEdition = 'v10' | 'v20';

const rawEdition = (import.meta.env.VITE_APP_EDITION ?? 'v20').toLowerCase().trim();

export const APP_EDITION: BpaAppEdition = rawEdition === 'v10' ? 'v10' : 'v20';
export const IS_V10_EDITION = APP_EDITION === 'v10';
export const EDITION_TAG = IS_V10_EDITION ? 'V10' : 'V40.0 RESMI';
export const APP_DISPLAY_NAME = IS_V10_EDITION
  ? 'BPA SOUND V10'
  : 'BPA SOUND SIMULATOR';
export const BUILD_FOOTER_LABEL = IS_V10_EDITION
  ? 'BPA SOUND V10 · Build 10.5'
  : 'BPA SOUND V40.0 · Ultra HD Real-Life';
export const VIDEOTRON_IDLE_LABEL = IS_V10_EDITION
  ? 'BANGTO PRO AUDIO · V10 LIVE'
  : 'BANGTO PRO AUDIO · V40.0 OFFICIAL';
export const BACKUP_APP_ID = IS_V10_EDITION ? 'BPA_SOUND_V10' : 'BPA_SOUND_V20';
export const BACKUP_SCHEMA_VERSION = IS_V10_EDITION ? 105 : 400;
