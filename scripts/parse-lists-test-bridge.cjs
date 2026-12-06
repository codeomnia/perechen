const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const parserUrl = pathToFileURL(resolve(process.cwd(), 'scripts', 'parse-lists.mjs')).href;
const runner = `
  const { parseListDocument } = await import(process.argv[1]);
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const { sourceText, metadata } = JSON.parse(input);
  process.stdout.write(JSON.stringify(parseListDocument(sourceText, metadata)));
`;

exports.parseListDocument = async (sourceText, metadata) => {
  const output = execFileSync(
    process.execPath,
    ['--input-type=module', '-e', runner, parserUrl],
    { input: JSON.stringify({ sourceText, metadata }), encoding: 'utf8' },
  );
  return JSON.parse(output);
};
