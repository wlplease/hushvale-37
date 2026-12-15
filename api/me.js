import { createClient } from '@farcaster/quick-auth';
import { createPublicClient, http } from 'viem';
import { base } from 'viem/chains';

const quickAuth = createClient();
const abi = [
  { type: 'function', name: 'fidClaimed', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'fidPending', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'pendingRequestForFid', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'fidToTokenId', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'fidToRecipient', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'address' }] },
  { type: 'function', name: 'tokenURI', stateMutability: 'view', inputs: [{ name: 'tokenId', type: 'uint256' }], outputs: [{ type: 'string' }] },
];

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Authorization');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });

  const domain = process.env.FARCASTER_AUTH_DOMAIN || (process.env.NODE_ENV === 'development' ? String(req.headers.host || '').split(':')[0] : '');
  const authorization = req.headers.authorization;
  if (!domain) return res.status(503).json({ error: 'identity_not_configured' });
  if (!authorization?.startsWith('Bearer ') || authorization.length > 8192) return res.status(401).json({ error: 'authentication_required' });

  let fid;
  try {
    const payload = await quickAuth.verifyJwt({ token: authorization.slice(7), domain });
    fid = payload.sub;
  } catch {
    return res.status(401).json({ error: 'invalid_farcaster_session' });
  }

  const neynarKey = process.env.NEYNAR_API_KEY;
  if (!neynarKey) return res.status(503).json({ error: 'identity_provider_not_configured' });
  try {
    const profileResponse = await fetch(`https://api.neynar.com/v2/farcaster/user/bulk?fids=${encodeURIComponent(fid)}`, {
      headers: { 'x-api-key': neynarKey, accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!profileResponse.ok) throw new Error('Neynar identity lookup failed');
    const profile = await profileResponse.json();
    const user = profile.users?.find(item => Number(item.fid) === Number(fid));
    const recipient = user?.verified_addresses?.primary?.eth_address;
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient || '')) return res.status(409).json({ error: 'farcaster_base_wallet_missing' });

    const contractAddress = process.env.CONTRACT_ADDRESS;
    if (!contractAddress) return res.status(200).json({ fid, recipient, claimStatus: 'mint_not_deployed' });
    if (!/^0x[0-9a-fA-F]{40}$/.test(contractAddress)) return res.status(503).json({ error: 'contract_configuration_invalid' });

    const publicClient = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL || 'https://mainnet.base.org') });
    const address = contractAddress;
    const [claimed, pending] = await Promise.all([
      publicClient.readContract({ address, abi, functionName: 'fidClaimed', args: [BigInt(fid)] }),
      publicClient.readContract({ address, abi, functionName: 'fidPending', args: [BigInt(fid)] }),
    ]);
    if (pending) {
      const requestId = await publicClient.readContract({ address, abi, functionName: 'pendingRequestForFid', args: [BigInt(fid)] });
      return res.status(200).json({ fid, recipient, claimStatus: 'pending', requestId: requestId.toString() });
    }
    if (!claimed) return res.status(200).json({ fid, recipient, claimStatus: 'eligible' });
    const tokenId = await publicClient.readContract({ address, abi, functionName: 'fidToTokenId', args: [BigInt(fid)] });
    const originalRecipient = await publicClient.readContract({ address, abi, functionName: 'fidToRecipient', args: [BigInt(fid)] });
    const tokenURI = tokenId > 0n ? await publicClient.readContract({ address, abi, functionName: 'tokenURI', args: [tokenId] }) : null;
    return res.status(200).json({ fid, recipient, claimStatus: 'claimed', tokenId: tokenId.toString(), originalRecipient, tokenURI });
  } catch {
    return res.status(503).json({ error: 'identity_or_chain_lookup_unavailable' });
  }
}
