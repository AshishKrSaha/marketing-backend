/**
 * YouTube integration — PLANNED, not built yet.
 *
 * Today the site only links visitors to the channel (settings.youtube.channelUrl).
 * When this is built it will pull the channel's latest uploads so new videos
 * appear on the site automatically. See docs/INTEGRATION_PLAN.md → "YouTube".
 *
 * Contract the rest of the app already relies on:
 *   getLatestVideos({ channelId, limit }) -> Promise<Array<{
 *     videoId: string, title: string, publishedAt: string,
 *     thumbnailUrl: string, url: string
 *   }>>
 */
export const youtubeIntegration = {
  ready: false,

  // eslint-disable-next-line no-unused-vars
  async getLatestVideos({ channelId, limit = 12 } = {}) {
    // Implementation sketch:
    //   1. GET https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id={channelId}&key={YOUTUBE_API_KEY}
    //      -> contentDetails.relatedPlaylists.uploads
    //   2. GET .../playlistItems?part=snippet&playlistId={uploads}&maxResults={limit}
    //   3. Map to the contract above, cache for ~15 minutes.
    return [];
  },
};
