import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import ganache from 'ganache';
import { BrowserProvider, ContractFactory, Wallet } from 'ethers';

const root = path.resolve(import.meta.dirname, '..');
const contractArtifact = JSON.parse(await readFile(path.join(root, 'contracts', 'out', 'Hushvale37.json')));
const mockArtifact = JSON.parse(await readFile(path.join(root, 'contracts', 'out', 'VRFCoordinatorMock.json')));
const manifest = JSON.parse(await readFile(path.join(root, 'collection', 'manifest-v1.json'), 'utf8'));
const local = ganache.provider({ logging: { quiet: true } });
const provider = new BrowserProvider(local);
const verifierKey = Object.values(local.getInitialAccounts())[0].secretKey;
const verifier = new Wallet(verifierKey, provider);
const minter = await provider.getSigner(1);
const stranger = await provider.getSigner(2);
const owner = await provider.getSigner(3);
const mockFactory = new ContractFactory(mockArtifact.abi, mockArtifact.evm.bytecode.object, owner);
const coordinator = await mockFactory.deploy();
await coordinator.waitForDeployment();
const factory = new ContractFactory(contractArtifact.abi, contractArtifact.evm.bytecode.object, owner);
const manifestSha = `0x${manifest.commitment.slice('sha256:'.length)}`;
const contract = await factory.deploy(
  await owner.getAddress(), await verifier.getAddress(), await coordinator.getAddress(), 1,
  `0x${'11'.repeat(32)}`, 3, 500_000, manifestSha, manifest.merkleRoot,
  'https://hushvale-37.example/api/metadata/',
);
await contract.waitForDeployment();
const domain = { name: 'Hushvale 37', version: '1', chainId: (await provider.getNetwork()).chainId, verifyingContract: await contract.getAddress() };
const types = { MintAuthorization: [
  { name: 'recipient', type: 'address' },
  { name: 'fid', type: 'uint256' },
  { name: 'nonce', type: 'uint256' },
  { name: 'deadline', type: 'uint256' },
] };
const deadline = Math.floor(Date.now() / 1000) + 300;
const sign = async (recipient, fid, nonce = 0, expires = deadline) => verifier.signTypedData(domain, types, { recipient, fid, nonce, deadline: expires });
const expectCustomError = (promise, name, target = contract) => assert.rejects(promise, error => {
  const selector = target.interface.getError(name).selector.toLowerCase();
  const actual = error.info?.error?.data?.result ?? error.data ?? '';
  return String(actual).toLowerCase().startsWith(selector);
});

assert.equal(await contract.MAX_SUPPLY(), 3700n);
assert.equal(await contract.totalMinted(), 0n);
assert.equal(await contract.supportsInterface('0x2a55205a'), true, 'Contract advertises ERC-2981 royalty support');
const royalty = await contract.royaltyInfo(1, 10_000n);
assert.equal(royalty[0].toLowerCase(), (await owner.getAddress()).toLowerCase(), 'Royalty receiver is the initial owner');
assert.equal(royalty[1], 100n, 'Royalty is 1% of the sale price');
const minterAddress = await minter.getAddress();
const badSignature = await sign(await stranger.getAddress(), 101);
await expectCustomError(contract.connect(minter).requestMint(101, minterAddress, deadline, badSignature), 'InvalidClaim');
await expectCustomError(contract.connect(minter).requestMint(101, await stranger.getAddress(), deadline, await sign(await stranger.getAddress(), 101)), 'InvalidAddress');
await expectCustomError(contract.connect(minter).requestMint(101, minterAddress, 1, await sign(minterAddress, 101, 0, 1)), 'ExpiredClaim');

const requestReceipt = await (await contract.connect(minter).requestMint(101, minterAddress, deadline, await sign(minterAddress, 101))).wait();
const requested = requestReceipt.logs.map(log => { try { return contract.interface.parseLog(log); } catch { return null; } }).find(log => log?.name === 'MintRequested');
const requestId = requested.args.requestId;
assert.equal(await contract.balanceOf(minterAddress), 0n, 'No NFT is revealed before VRF fulfillment');
await expectCustomError(contract.connect(stranger).rawFulfillRandomWords(requestId, [37]), 'WrongCoordinator');
await expectCustomError(contract.connect(minter).requestMint(101, minterAddress, deadline, await sign(minterAddress, 101, 1)), 'AlreadyClaimed');

await (await coordinator.fulfill(requestId, 37)).wait();
assert.equal(await contract.ownerOf(1), minterAddress);
assert.equal(await contract.fidClaimed(101), true);
assert.equal(await contract.fidToTokenId(101), 1n);
assert.equal(await contract.fidToRecipient(101), minterAddress);
assert.equal(await contract.tokenURI(1), 'https://hushvale-37.example/api/metadata/1');
const recipeIndex = await contract.recipeIndexForToken(1);
assert(recipeIndex >= 0n && recipeIndex < 3700n);

await expectCustomError(contract.connect(minter).requestMint(202, minterAddress, deadline, await sign(minterAddress, 202)), 'AlreadyClaimed');
const secondAddress = await stranger.getAddress();
const secondReceipt = await (await contract.connect(stranger).requestMint(202, secondAddress, deadline, await sign(secondAddress, 202))).wait();
const secondRequested = secondReceipt.logs.map(log => { try { return contract.interface.parseLog(log); } catch { return null; } }).find(log => log?.name === 'MintRequested');
await (await coordinator.fulfill(secondRequested.args.requestId, 37)).wait();
const secondRecipeIndex = await contract.recipeIndexForToken(2);
assert.notEqual(secondRecipeIndex, recipeIndex, 'Recipe slots are assigned without replacement');
await expectCustomError(contract.tokenURI(3), 'ERC721NonexistentToken');

await (await contract.connect(owner).setPaused(true)).wait();
await expectCustomError(contract.connect(owner).requestMint(303, await owner.getAddress(), deadline, await sign(await owner.getAddress(), 303)), 'ContractPaused');
await (await contract.connect(owner).setPaused(false)).wait();
console.log('VRF contract checks pass for signature binding, no reveal before fulfillment, one-per-FID/wallet, unique recipe slots, token URI, and pause.');
await local.disconnect();
