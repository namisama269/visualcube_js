/**
 * Compare cube.js (legacy 3×3) vs nxnCube.js for various algorithms.
 * Usage: node test_compare_cubes.js [--random=N] [--length=M]
 */
const Cube3 = require('./cube.js');
require('./nxnCube.js');

const NxCube = globalThis.RubiksCubeNxN;

if (typeof NxCube !== 'function') {
  console.error('RubiksCubeNxN is not available. Ensure nxnCube.js exports it globally.');
  process.exit(1);
}

const BASE_SEQUENCES = [
  'U', "U'", 'U2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'D', "D'", 'D2',
  'F', "F'", 'F2',
  'B', "B'", 'B2',
  'R U',
  "R U R' U'",
  "L' U2 L U",
  "F R U R' U' F'",
  "R2 U R U R' U' R' U' R' U R'",
  "R U2 R' U' R U' R'",
  "U R U' L' U R' U' L",
  "F U R U' R' F'",
  "L F R' F' L' R",
  "U F D' R' D2 L U R L2 B U R2 L2 U F2 U' F2 D F2 R2 F2 D2",
  "F2 U' R B U L' U R' L' B U' R2 B2 U F2 U L2 B2 D2 F2",
  "F' B L' F' D2 R B L B L F2 B2 R2 F2 D' F2 R2 U' F2 R2 D' L2",
  "F D R2 L F L2 B D2 L D' F2 D B2 R2 U L2 U2 L2 B2 R2 F2 D",
  "D' L2 U' R' F B' L F L U2 R2 L2 F2 L2 D B2 U F2 L2 D2 B2 U2",
];

const RANDOM_MOVE_SET = [
  'U', "U'", 'U2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'D', "D'", 'D2',
  'F', "F'", 'F2',
  'B', "B'", 'B2',
];

const DEFAULT_RANDOM_COUNT = 0;
const DEFAULT_SEQUENCE_LENGTH = 12;

function seededRandom(seed) {
  let x = seed >>> 0;
  return () => {
    x = (1103515245 * x + 12345) & 0x7fffffff;
    return x / 0x80000000;
  };
}

function generateRandomSequences(count, length, seed = 123456789) {
  const rand = seededRandom(seed);
  const sequences = [];
  for (let i = 0; i < count; i++) {
    const moves = [];
    for (let j = 0; j < length; j++) {
      const idx = Math.floor(rand() * RANDOM_MOVE_SET.length);
      moves.push(RANDOM_MOVE_SET[idx]);
    }
    sequences.push(moves.join(' '));
  }
  return sequences;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    randomCount: DEFAULT_RANDOM_COUNT,
    sequenceLength: DEFAULT_SEQUENCE_LENGTH,
  };
  args.forEach((arg) => {
    if (arg.startsWith('--random=')) {
      options.randomCount = parseInt(arg.split('=')[1], 10) || DEFAULT_RANDOM_COUNT;
    } else if (arg.startsWith('--length=')) {
      options.sequenceLength = parseInt(arg.split('=')[1], 10) || DEFAULT_SEQUENCE_LENGTH;
    }
  });
  return options;
}

function compareSequence(seq) {
  const legacy = new Cube3();
  try {
    legacy.move(seq);
  } catch (err) {
    if (err && typeof err.message === 'string' && err.message.includes('Invalid move')) {
      console.warn(`Skipping sequence "${seq}" (unsupported by cube.js)`);
      // Still ensure nx cube can execute the sequence without throwing.
      const nxOnly = new NxCube(3);
      nxOnly.applyMoves(seq);
      return true;
    }
    throw err;
  }

  const nx = new NxCube(3);
  nx.applyMoves(seq);

  const legacyStr = legacy.asString();
  const nxStr = nx.toCubeString();

  const match = legacyStr === nxStr;
  if (!match) {
    console.error(`Mismatch for sequence "${seq}":`);
    console.error('  cube.js :', legacyStr);
    console.error('  nxnCube :', nxStr);
    return false;
  } else {
    console.log(`OK  - ${seq}`);
    return true;
  }
}

function main() {
  const { randomCount, sequenceLength } = parseArgs();
  const randomSequences = generateRandomSequences(randomCount, sequenceLength);

  let failures = 0;
  for (const seq of [...BASE_SEQUENCES, ...randomSequences]) {
    const ok = compareSequence(seq);
    if (!ok) failures += 1;
  }

  if (failures === 0) {
    console.log('\nAll sequences matched.');
  } else {
    console.error(`\n${failures} sequences mismatched. See logs above.`);
    process.exitCode = 1;
  }
}

main();
