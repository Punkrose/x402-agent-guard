#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { evaluatePayment } from './policy.js';

function usage() {
  console.error('Usage: x402-agent-guard check <request.json> --policy <policy.json> [--ledger <ledger.json>]');
  process.exit(2);
}

const [, , command, requestPath, ...args] = process.argv;
if (command !== 'check' || !requestPath) usage();

let policyPath = null;
let ledgerPath = null;
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--policy') policyPath = args[++i];
  else if (args[i] === '--ledger') ledgerPath = args[++i];
  else usage();
}
if (!policyPath) usage();

const request = JSON.parse(readFileSync(requestPath, 'utf8'));
const policy = JSON.parse(readFileSync(policyPath, 'utf8'));
const ledger = ledgerPath ? JSON.parse(readFileSync(ledgerPath, 'utf8')) : {};
const decision = evaluatePayment(request, policy, ledger);
console.log(JSON.stringify(decision, null, 2));
process.exit(decision.allowed ? 0 : 1);
