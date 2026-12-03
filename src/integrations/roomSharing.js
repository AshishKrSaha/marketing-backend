/**
 * Room sharing helper — PLANNED, built as a separate service.
 *
 * This site only stores and shows the helper's URL (settings.roomSharing).
 * When the separate service exists, it can be linked here. Optional later
 * step: single sign-on so a signed-in user lands in the helper already
 * signed in. See docs/INTEGRATION_PLAN.md → "Room sharing helper".
 */
export const roomSharingIntegration = {
  ready: false,
  // eslint-disable-next-line no-unused-vars
  buildLaunchUrl(baseUrl, _user) {
    return baseUrl || null;
  },
};
