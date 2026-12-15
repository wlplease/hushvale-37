import fs from 'node:fs';
import path from 'node:path';
import solc from 'solc';

const root = path.resolve(import.meta.dirname, '..');
const source = fs.readFileSync(path.join(root, 'contracts', 'WishUpon37.sol'), 'utf8');
const input = { language: 'Solidity', sources: { 'WishUpon37.sol': { content: source } }, settings: { evmVersion: 'shanghai', optimizer: { enabled: true, runs: 200 }, outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } } };
const findImports = file => {
  const location = path.join(root, 'node_modules', file);
  return fs.existsSync(location) ? { contents: fs.readFileSync(location, 'utf8') } : { error: `Missing import ${file}` };
};
const result = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
const errors = result.errors?.filter(item => item.severity === 'error') || [];
if (errors.length) throw new Error(errors.map(item => item.formattedMessage).join('\n'));
const artifact = result.contracts['WishUpon37.sol'].WishUpon37;
if (process.argv.includes('--write')) {
  fs.mkdirSync(path.join(root, 'contracts', 'out'), { recursive: true });
  fs.writeFileSync(path.join(root, 'contracts', 'out', 'WishUpon37.json'), JSON.stringify(artifact, null, 2));
}
console.log(`WishUpon37 compiled with solc ${solc.version()}`);
