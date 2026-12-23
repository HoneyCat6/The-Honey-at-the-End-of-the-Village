// The pacing simulation needs the real rules in src/sim, which are built in M1.
// Fail clearly until then, so nobody mistakes an empty run for a result.
console.error('npm run balance: not available yet. The pacing simulation is part of M1 (PRD 6.8).');
process.exitCode = 1;
