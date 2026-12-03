import { buildTruth, checkDigit } from './truth.mjs';

const truth = buildTruth('A', 1001);
console.log(JSON.stringify(truth, null, 2));

// The generated container number must pass its own check digit.
const container = truth.containerNumber;
console.log('Container valid:', checkDigit(container.slice(0, 10)) === Number(container[10]));