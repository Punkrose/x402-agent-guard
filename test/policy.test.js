import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePayment, parseAmount, formatAmount } from '../src/policy.js';

const policy = {
  dailyLimit: '25.00',
  recurringRequiresWhitelist: true,
  whitelistedMerchants: {
    'api.vendor.example': {
      monthlyLimit: '10.00',
      allowedCurrencies: ['USDC'],
      allowedChains: ['base']
    }
  }
};

test('allows whitelisted recurring payment within limits', () => {
  const request = {
    merchant: 'api.vendor.example',
    kind: 'recurring',
    amount: '2.50',
    currency: 'USDC',
    chain: 'base'
  };
  const decision = evaluatePayment(request, policy, { spentToday: '1.00' });
  assert.equal(decision.allowed, true);
});

test('denies recurring payment for unknown merchant', () => {
  const decision = evaluatePayment({
    merchant: 'unknown.example',
    kind: 'recurring',
    amount: '1.00',
    currency: 'USDC',
    chain: 'base'
  }, policy);
  assert.equal(decision.allowed, false);
  assert.match(decision.reason, /recurring_whitelist/);
});

test('denies over daily limit', () => {
  const decision = evaluatePayment({
    merchant: 'api.vendor.example',
    kind: 'recurring',
    amount: '2.00',
    currency: 'USDC',
    chain: 'base'
  }, policy, { spentToday: '24.00' });
  assert.equal(decision.allowed, false);
  assert.match(decision.reason, /daily_limit/);
});

test('amount parser keeps decimal precision', () => {
  assert.equal(formatAmount(parseAmount('1.2300')), '1.23');
});
