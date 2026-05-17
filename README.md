# x402-agent-guard

Policy guard for autonomous crypto agents using x402-style payments, recurring merchant whitelists, and spend limits.

## Why this exists

AI agents are starting to pay for APIs, datasets, inference, and on-chain actions directly. The hot area is not just "agent wallets", but **agent payment policy**: what an agent may pay for, how often, and when it must ask the owner first.

`x402-agent-guard` is a small local guardrail layer for that workflow.

## Features

- Merchant whitelist for recurring x402-style payments
- Per-merchant spend caps
- Global daily spend cap
- Transfer/swap/bridge/mint action policy model
- Deterministic allow/deny decision output
- Zero secret handling: this project validates payment intent, it does not store private keys

## Quick start

```bash
npm install
npm test
npm run demo
```

Demo output:

```json
{
  "allowed": true,
  "reason": "merchant whitelisted and spend within limits"
}
```

## CLI

```bash
node src/cli.js check examples/payment-request.json --policy examples/policy.json
```

## Payment request format

```json
{
  "merchant": "api.vendor.example",
  "kind": "recurring",
  "amount": "2.50",
  "currency": "USDC",
  "chain": "base",
  "purpose": "monthly API access"
}
```

## Policy format

```json
{
  "dailyLimit": "25.00",
  "recurringRequiresWhitelist": true,
  "whitelistedMerchants": {
    "api.vendor.example": {
      "monthlyLimit": "10.00",
      "allowedCurrencies": ["USDC"],
      "allowedChains": ["base"]
    }
  }
}
```

## Decision model

The guard returns:

- `allowed: true` when the request is safe to execute automatically
- `allowed: false` when the agent must stop or ask for owner approval
- `reason` with a short machine-readable explanation
- `checks` with detailed pass/fail items

## Roadmap

- x402 HTTP middleware
- EVM wallet transaction simulator
- Token allowance scanner
- Telegram approval callback
- Merchant reputation registry
- SQLite spend ledger

## Security

This project must not receive private keys. Keep wallet credentials in your own secure path and pass only unsigned payment intent into the guard.
