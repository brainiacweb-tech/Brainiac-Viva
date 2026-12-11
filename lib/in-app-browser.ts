/**
 * Google refuses OAuth sign-in inside embedded browsers ("Error 403: disallowed_useragent"), which is where links
 * tapped in WhatsApp, Instagram, Facebook, TikTok and similar apps open. Detect them so the login page can say so.
 */
const IN_APP = /\b(FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Snapchat|TikTok|musical_ly|BytedanceWebview|Twitter|LinkedInApp|MicroMessenger|GSA\/)|; wv\)/i;

export function inAppBrowser(userAgent: string | null | undefined): { inApp: boolean; android: boolean } {
  const ua = userAgent ?? "";
  return { inApp: IN_APP.test(ua), android: /Android/i.test(ua) };
}
