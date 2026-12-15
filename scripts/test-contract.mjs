import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import ganache from 'ganache';
import { BrowserProvider, ContractFactory, Wallet, keccak256, toUtf8Bytes } from 'ethers';

const root = path.resolve(import.meta.dirname, '..');
const artifact = JSON.parse(await readFile(path.join(root, 'contracts', 'out', 'WishUpon37.json')));
const localChain = ganache.provider({ logging: { quiet: true } });
const provider = new BrowserProvider(localChain);
const first = Object.values(localChain.getInitialAccounts())[0];
const signer = new Wallet(first.secretKey, provider);
const minter = await provider.getSigner(1);
const second = await provider.getSigner(2);
const factory = new ContractFactory(artifact.abi, artifact.evm.bytecode.object, signer);
const contract = await factory.deploy(await signer.getAddress());
await contract.waitForDeployment();
const chainId = (await provider.getNetwork()).chainId;
const domain = { name: 'Wish Upon 37', version: '1', chainId, verifyingContract: await contract.getAddress() };
const types = { Mint: [
  { name: 'recipient', type: 'address' }, { name: 'tokenId', type: 'uint256' },
  { name: 'uriHash', type: 'bytes32' }, { name: 'deadline', type: 'uint256' },
] };
const uri = 'ipfs://bafyexamplemetadata';
const deadline = Math.floor(Date.now() / 1000) + 3600;
const voucher = async (recipient, tokenId, metadataURI = uri, until = deadline) => signer.signTypedData(domain, types, {
  recipient, tokenId, uriHash: keccak256(toUtf8Bytes(metadataURI)), deadline: until,
});
const recipient = await minter.getAddress();
const signature = await voucher(recipient, 37);
assert.equal(await contract.MAX_SUPPLY(), 3700n);
await assert.rejects(contract.connect(second).mint.staticCall(37, uri, deadline, signature), /InvalidVoucher/);
await assert.rejects(contract.connect(minter).mint.staticCall(37, 'https://example.com', deadline, signature), /InvalidURI/);
await assert.rejects(contract.connect(minter).mint.staticCall(37, uri, 1, signature), /ExpiredVoucher/);
await (await contract.connect(minter).mint(37, uri, deadline, signature)).wait();
assert.equal(await contract.ownerOf(37), recipient);
assert.equal(await contract.tokenURI(37), uri);
assert.equal(await contract.totalMinted(), 1n);
assert.equal(await contract.hasMinted(recipient), true);
await assert.rejects(contract.connect(minter).mint.staticCall(38, uri, deadline, await voucher(recipient, 38)), /AlreadyMinted/);
await assert.rejects(contract.connect(second).mint.staticCall(37, uri, deadline, await voucher(await second.getAddress(), 37)), /TokenAlreadyMinted/);
console.log('Contract checks passed: signed recipient, fixed cap, IPFS URI, expiry, one per wallet, unique token.');
