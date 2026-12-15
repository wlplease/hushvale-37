import { createClient } from '@farcaster/quick-auth';
import { createPublicClient, http, isAddress } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { base } from 'viem/chains';

const quickAuth = createClient();
const abi = [
  { type: 'function', name: 'fidNonce', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'fidPending', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'fidClaimed', stateMutability: 'view', inputs: [{ name: 'fid', type: 'uint256' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'walletPending', stateMutability: 'view', inputs: [{ name: 'wallet', type: 'address' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'walletClaimed', stateMutability: 'view', inputs: [{ name: 'wallet', type: 'address' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'verifier', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
];
const claimTypes = { MintAuthorization: [
  { name: 'recipient', type: 'address' },
  { name: 'fid', type: 'uint256' },
  { name: 'nonce', type: 'uint256' },
  { name: 'deadline', type: 'uint256' },
] };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const domain = process.env.FARCASTER_AUTH_DOMAIN || (process.env.NODE_ENV === 'development' ? String(req.headers.host || '').split(':')[0] : '');
  if (!domain) return res.status(503).json({ error: 'identity_not_configured' });
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ') || authorization.length > 8192) return res.status(401).json({ error: 'authentication_required' });

  let fid;
  try { fid = (await quickAuth.verifyJwt({ token: authorization.slice(7), domain })).sub; }
  catch { return res.status(401).json({ error: 'invalid_farcaster_session' }); }

  const contractAddress = process.env.CONTRACT_ADDRESS;
  const signerKey = process.env.CLAIM_SIGNER_PRIVATE_KEY;
  const apiKey = process.env.NEYNAR_API_KEY;
  if (!contractAddress || !signerKey || !apiKey) return res.status(503).json({ error: 'mint_not_configured' });
  if (!isAddress(contractAddress)) return res.status(503).json({ error: 'contract_configuration_invalid' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const recipient = body?.recipient;
    if (!isAddress(recipient)) return res.status(400).json({ error: 'wallet_address_invalid' });

    const profileResponse = await fetch(`https://api.neynar.com/v2/farcaster/user/bulk?fids=${encodeURIComponent(fid)}`, {
      headers: { 'x-api-key': apiKey, accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!profileResponse.ok) throw new Error('identity_lookup_failed');
    const profile = await profileResponse.json();
    const user = profile.users?.find(item => Number(item.fid) === Number(fid));
    const primary = user?.verified_addresses?.primary?.eth_address;
    if (!isAddress(primary)) return res.status(409).json({ error: 'farcaster_base_wallet_missing' });
    if (primary.toLowerCase() !== recipient.toLowerCase()) return res.status(403).json({ error: 'wallet_must_match_farcaster_primary' });

    const client = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL || 'https://mainnet.base.org') });
    const address = contractAddress;
    const [fidClaimed, fidPending, walletClaimed, walletPending, nonce, verifier] = await Promise.all([
      client.readContract({ address, abi, functionName: 'fidClaimed', args: [BigInt(fid)] }),
      client.readContract({ address, abi, functionName: 'fidPending', args: [BigInt(fid)] }),
      client.readContract({ address, abi, functionName: 'walletClaimed', args: [recipient] }),
      client.readContract({ address, abi, functionName: 'walletPending', args: [recipient] }),
      client.readContract({ address, abi, functionName: 'fidNonce', args: [BigInt(fid)] }),
      client.readContract({ address, abi, functionName: 'verifier' }),
    ]);
    if (fidClaimed || fidPending || walletClaimed || walletPending) return res.status(409).json({ error: 'already_claimed_or_pending' });

    const account = privateKeyToAccount(signerKey);
    if (account.address.toLowerCase() !== verifier.toLowerCase()) return res.status(503).json({ error: 'claim_signer_mismatch' });
    const deadline = Math.floor(Date.now() / 1000) + 180;
    const signature = await account.signTypedData({
      domain: { name: 'Hushvale 37', version: '1', chainId: 8453, verifyingContract: address },
      types: claimTypes,
      primaryType: 'MintAuthorization',
      message: { recipient, fid: BigInt(fid), nonce, deadline: BigInt(deadline) },
    });
    return res.status(200).json({ fid, recipient, nonce: nonce.toString(), deadline, signature });
  } catch (error) {
    console.error('Claim authorization failed', error instanceof Error ? error.message : 'unknown error');
    return res.status(503).json({ error: 'claim_authorization_unavailable' });
  }
}
