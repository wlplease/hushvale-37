import manifest from '../../collection/manifest-v1.json' with { type: 'json' };
import { createPublicClient, http } from 'viem';
import { base } from 'viem/chains';

const abi = [
  { type: 'function', name: 'manifestCommitment', stateMutability: 'view', inputs: [], outputs: [{ type: 'bytes32' }] },
  { type: 'function', name: 'manifestMerkleRoot', stateMutability: 'view', inputs: [], outputs: [{ type: 'bytes32' }] },
  { type: 'function', name: 'recipeIndexForToken', stateMutability: 'view', inputs: [{ name: 'tokenId', type: 'uint256' }], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'tokenURI', stateMutability: 'view', inputs: [{ name: 'tokenId', type: 'uint256' }], outputs: [{ type: 'string' }] },
  { type: 'function', name: 'ownerOf', stateMutability: 'view', inputs: [{ name: 'tokenId', type: 'uint256' }], outputs: [{ type: 'address' }] },
];
const rarities = ['Common', 'Uncommon', 'Rare', 'Legendary'];
const charms = ['North Star', 'Snowflake', 'Crescent Moon', 'Wish Spark', 'Kindness Heart'];
const trims = ['Violet Velvet', 'Rose Frost', 'Midnight Indigo', 'Glacier Blue', 'Gilded Amber'];
const starfields = Array.from({ length: 10 }, (_, i) => `Constellation ${String(i + 1).padStart(2, '0')}`);

export async function tokenRecipe(tokenIdValue) {
  const tokenId = Number(tokenIdValue);
  if (!Number.isSafeInteger(tokenId) || tokenId < 1 || tokenId > 3700) throw new Error('invalid_token_id');
  const contractAddress = process.env.CONTRACT_ADDRESS;
  if (!/^0x[0-9a-fA-F]{40}$/.test(contractAddress || '')) throw new Error('contract_not_configured');
  const client = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL || 'https://mainnet.base.org') });
  const address = contractAddress;
  const [commitment, root, recipeIndex, owner] = await Promise.all([
    client.readContract({ address, abi, functionName: 'manifestCommitment' }),
    client.readContract({ address, abi, functionName: 'manifestMerkleRoot' }),
    client.readContract({ address, abi, functionName: 'recipeIndexForToken', args: [BigInt(tokenId)] }),
    client.readContract({ address, abi, functionName: 'ownerOf', args: [BigInt(tokenId)] }),
  ]);
  if (!owner) throw new Error('token_not_minted');
  const expectedCommitment = `0x${manifest.commitment.slice('sha256:'.length)}`;
  if (String(commitment).toLowerCase() !== expectedCommitment.toLowerCase() || String(root).toLowerCase() !== manifest.merkleRoot.toLowerCase()) throw new Error('manifest_commitment_mismatch');
  const row = manifest.entries[Number(recipeIndex)];
  if (!row || row.index !== Number(recipeIndex)) throw new Error('invalid_recipe_index');
  return {
    tokenId,
    recipeIndex: row.index,
    recipe: {
      character: manifest.characters[row.character],
      background: manifest.backgrounds[row.background],
      trim: row.trim,
      charm: row.charm,
      starfield: row.starfield,
      rarity: row.rarity,
      serial: row.index,
    },
    attributes: [
      { trait_type: 'Character', value: manifest.characters[row.character].replace(/-/g, ' ') },
      { trait_type: 'Scene', value: manifest.backgrounds[row.background].replace(/-/g, ' ') },
      { trait_type: 'Charm', value: charms[row.charm] },
      { trait_type: 'Trim', value: trims[row.trim] },
      { trait_type: 'Constellation', value: starfields[row.starfield] },
      { trait_type: 'Rarity', value: row.rarity },
    ],
  };
}

export const paletteHex = ['#d29fff', '#ffcaeb', '#9991f8', '#e0f6ff', '#ffe0a1'];
export const charmGlyph = ['✦', '❄', '☾', '✧', '♥'];
