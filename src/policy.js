const MONEY_RE = /^\d+(\.\d{1,18})?$/;

export function parseAmount(value) {
  if (typeof value !== 'string' || !MONEY_RE.test(value)) {
    throw new Error(`invalid amount: ${value}`);
  }
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole + fraction.padEnd(18, '0'));
}

export function formatAmount(value) {
  const sign = value < 0n ? '-' : '';
  const abs = value < 0n ? -value : value;
  const whole = abs / 10n ** 18n;
  const fraction = String(abs % (10n ** 18n)).padStart(18, '0').replace(/0+$/, '');
  return `${sign}${whole}${fraction ? `.${fraction}` : ''}`;
}

function pass(name, detail = '') {
  return { name, passed: true, detail };
}

function fail(name, detail = '') {
  return { name, passed: false, detail };
}

export function evaluatePayment(request, policy, ledger = {}) {
  const checks = [];

  if (!request || typeof request !== 'object') {
    return { allowed: false, reason: 'invalid request', checks: [fail('request_shape')] };
  }

  const merchant = request.merchant;
  if (!merchant) checks.push(fail('merchant_present'));
  else checks.push(pass('merchant_present', merchant));

  const amount = parseAmount(request.amount ?? '0');
  if (amount <= 0n) checks.push(fail('amount_positive'));
  else checks.push(pass('amount_positive', request.amount));

  const dailyLimit = parseAmount(policy.dailyLimit ?? '0');
  const spentToday = parseAmount(ledger.spentToday ?? '0');
  if (dailyLimit > 0n && spentToday + amount > dailyLimit) {
    checks.push(fail('daily_limit', `${formatAmount(spentToday + amount)} > ${policy.dailyLimit}`));
  } else {
    checks.push(pass('daily_limit'));
  }

  const merchantPolicy = policy.whitelistedMerchants?.[merchant];
  if (request.kind === 'recurring' && policy.recurringRequiresWhitelist !== false) {
    if (!merchantPolicy) checks.push(fail('recurring_whitelist', merchant));
    else checks.push(pass('recurring_whitelist', merchant));
  }

  if (merchantPolicy) {
    if (merchantPolicy.allowedCurrencies && !merchantPolicy.allowedCurrencies.includes(request.currency)) {
      checks.push(fail('currency_allowed', request.currency));
    } else {
      checks.push(pass('currency_allowed', request.currency));
    }

    if (merchantPolicy.allowedChains && !merchantPolicy.allowedChains.includes(request.chain)) {
      checks.push(fail('chain_allowed', request.chain));
    } else {
      checks.push(pass('chain_allowed', request.chain));
    }

    if (merchantPolicy.monthlyLimit) {
      const monthlySpent = parseAmount(ledger.monthlyByMerchant?.[merchant] ?? '0');
      const monthlyLimit = parseAmount(merchantPolicy.monthlyLimit);
      if (monthlySpent + amount > monthlyLimit) {
        checks.push(fail('merchant_monthly_limit', `${formatAmount(monthlySpent + amount)} > ${merchantPolicy.monthlyLimit}`));
      } else {
        checks.push(pass('merchant_monthly_limit'));
      }
    }
  }

  const failed = checks.filter((check) => !check.passed);
  return {
    allowed: failed.length === 0,
    reason: failed.length === 0 ? 'merchant whitelisted and spend within limits' : failed.map((check) => check.name).join(','),
    checks
  };
}
