import { tokenRecipe } from '../_lib/collection.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  try {
    const token = await tokenRecipe(req.query.tokenId);
    const appUrl = process.env.APP_URL?.replace(/\/$/, '');
    if (!appUrl || !/^https:\/\//.test(appUrl)) return res.status(503).json({ error: 'metadata_host_not_configured' });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=31536000, immutable');
    return res.status(200).json({
      name: `Hushvale 37 #${String(token.tokenId).padStart(5, '0')}`,
      description: 'A holiday keepsake from Hushvale, an independent community project. The story and artwork do not imply endorsement by Farcaster or Network State.',
      image: `${appUrl}/api/image/${token.tokenId}`,
      external_url: appUrl,
      attributes: token.attributes,
      collection: { name: 'Hushvale 37', family: 'Hushvale 37' },
      properties: { manifest: 'v1', recipeIndex: token.recipeIndex },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'invalid_token_id' || message === 'token_not_minted') return res.status(404).json({ error: 'token_not_found' });
    console.error('Token metadata unavailable', message);
    return res.status(503).json({ error: 'metadata_unavailable' });
  }
}
