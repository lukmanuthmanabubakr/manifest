import { extractionProvider } from '../ai/index.js';

const result = await extractionProvider.explain({
  draft:
    'Gross weight differs by 4.0%: packing list says 9230.5 kg, bill of lading says 9599.72 kg. Carriers and customs rely on the declared weight, so confirm the correct figure and fix the document that is wrong.',
  expected: '9230.5',
  found: '9599.72',
});
console.log(result.text);
console.log('tokens:', result.usage?.totalTokenCount);