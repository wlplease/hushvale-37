import fs from 'node:fs';
import path from 'node:path';
import solc from 'solc';

const root = path.resolve(import.meta.dirname, '..');
const source = fs.readFileSync(path.join(root, 'contracts', 'Hushvale37.sol'), 'utf8');
const mockSource = fs.readFileSync(path.join(root, 'contracts', 'test', 'VRFCoordinatorMock.sol'), 'utf8');
const input = { language: 'Solidity', sources: { 'Hushvale37.sol': { content: source }, 'test/VRFCoordinatorMock.sol': { content: mockSource } }, settings: { evmVersion: 'shanghai', optimizer: { enabled: true, runs: 200 }, outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } } };
const findImports = file => {
  const location = file.startsWith('../') ? path.join(root, 'contracts', 'test', file) : path.join(root, 'node_modules', file);
  return fs.existsSync(location) ? { contents: fs.readFileSync(location, 'utf8') } : { error: `Missing import ${file}` };
};
const result = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
const errors = result.errors?.filter(item => item.severity === 'error') || [];
if (errors.length) throw new Error(errors.map(item => item.formattedMessage).join('\n'));
const artifact = result.contracts['Hushvale37.sol'].Hushvale37;
if (process.argv.includes('--write')) {
  fs.mkdirSync(path.join(root, 'contracts', 'out'), { recursive: true });
  fs.writeFileSync(path.join(root, 'contracts', 'out', 'Hushvale37.json'), JSON.stringify(artifact, null, 2));
  const mockArtifact = result.contracts['test/VRFCoordinatorMock.sol'].VRFCoordinatorMock;
  fs.writeFileSync(path.join(root, 'contracts', 'out', 'VRFCoordinatorMock.json'), JSON.stringify(mockArtifact, null, 2));
}
console.log(`Hushvale37 compiled with solc ${solc.version()}`);
