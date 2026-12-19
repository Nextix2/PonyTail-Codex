// Standard API USD per million tokens, checked 2026-12-19.
// Standard text-token rates. Source: https://developers.openai.com/api/docs/pricing.md
// Each entry is [input, cached input, output]. Pro models have no cache discount.
const rates = {
  'gpt-6.3-astra': [8, .40, 40],
  'gpt-6.2-astra': [8, .40, 40],
  'gpt-6.2-sol': [2, .10, 10],
  'gpt-6.1-sol': [2, .10, 10],
  'gpt-6.1-terra': [1, .05, 5],
  'gpt-6-luna': [.10, .01, .50],
  'gpt-6-sol': [2, .20, 10],
  'gpt-6-astra': [10, 1, 50],
  'gpt-6-cyber': [20, 2, 100],
  'gpt-6-rosalind': [10, 1, 50],
  'gpt-rosalind-research': [5, .50, 25],
  'gpt-rosalind-discovery': [5, .50, 25],
  'gpt-6.2-astra-law': [8, .40, 40],
  'gpt-6-astra-law': [10, 1, 50],
  'gpt-6.3-astra-healthcare': [8, .40, 40],
  'gpt-6.2-astra-healthcare': [8, .40, 40],
  'gpt-6.2-sol-healthcare': [2, .10, 10],
  'gpt-6-astra-healthcare': [10, 1, 50],
  'gpt-6.1-sol-healthcare': [2, .10, 10],
  'gpt-6.1-terra-healthcare': [1, .05, 5],
  'gpt-6-luna-healthcare': [.10, .01, .50],
  'gpt-5.6': [5, .50, 30],
  'gpt-5.6-sol': [5, .50, 30],
  'gpt-5.6-terra': [2, .20, 12],
  'gpt-5.6-luna': [.20, .02, 1.20],
  'gpt-5.6-cyber': [12.50, 1.25, 75],
  'gpt-5.5': [5, .50, 30],
  'gpt-5.5-pro': [30, 30, 180],
  'gpt-5.5-cyber-preview': [12.50, 1.25, 75],
  'gpt-5.4': [2.50, .25, 15],
  'gpt-5.4-pro': [30, 30, 180],
  'gpt-5.4-mini': [.75, .075, 4.50],
  'gpt-5.4-nano': [.20, .02, 1.25],
  'gpt-5.3-codex': [1.75, .175, 14],
  'gpt-5.2-codex': [1.75, .175, 14],
  'gpt-5.1-codex': [1.25, .125, 10],
  'gpt-5.1-codex-max': [1.25, .125, 10],
  'gpt-5.1-codex-mini': [.25, .025, 2],
  'gpt-5-codex': [1.25, .125, 10],
  'gpt-5.2': [1.75, .175, 14],
  'gpt-5.2-pro': [21, 21, 168],
  'gpt-5.1': [1.25, .125, 10],
  'gpt-5': [1.25, .125, 10],
  'gpt-5-pro': [15, 15, 120],
  'gpt-5-mini': [.25, .025, 2],
  'gpt-5-nano': [.05, .005, .40],
  'gpt-5-chat-latest': [1.25, .125, 10],
  'gpt-5.1-chat-latest': [1.25, .125, 10],
  'gpt-5.2-chat-latest': [1.75, .175, 14],
  'gpt-5.3-chat-latest': [1.75, .175, 14],
  'chat-latest': [5, .50, 30],
  'gpt-5-search-api': [1.25, .125, 10]
};
const longContextModels=new Set([
  'gpt-6.3-astra','gpt-6.2-astra','gpt-6.2-sol','gpt-6.1-sol','gpt-6.1-terra',
  'gpt-6-luna','gpt-6-sol','gpt-6-astra','gpt-6-cyber','gpt-6-rosalind',
  'gpt-6.2-astra-law','gpt-6-astra-law','gpt-6.3-astra-healthcare','gpt-6.2-astra-healthcare',
  'gpt-6.2-sol-healthcare','gpt-6-astra-healthcare','gpt-6.1-sol-healthcare','gpt-6.1-terra-healthcare','gpt-6-luna-healthcare',
  'gpt-5.6','gpt-5.6-sol','gpt-5.6-terra','gpt-5.6-luna','gpt-5.6-cyber',
  'gpt-5.5','gpt-5.5-pro','gpt-5.4','gpt-5.4-pro'
]);
// Models with published 30-minute cache write rates. Other models use input rates.
const writeModels=new Set([
  'gpt-6.3-astra','gpt-6.2-astra','gpt-6.2-sol','gpt-6.1-sol','gpt-6.1-terra',
  'gpt-6-luna','gpt-6-sol','gpt-6-astra','gpt-6-cyber','gpt-6-rosalind','gpt-6.2-astra-law',
  'gpt-6.3-astra-healthcare','gpt-6.2-astra-healthcare','gpt-6.2-sol-healthcare',
  'gpt-6.1-terra-healthcare','gpt-6-luna-healthcare',
  'gpt-5.6','gpt-5.6-sol','gpt-5.6-terra','gpt-5.6-luna','gpt-5.6-cyber'
]);
function estimate(model, usage, longContext = false) {
  const id=model?.replace(/-\d{4}-\d{2}-\d{2}$/, '');
  const rate = Object.hasOwn(rates,id) ? rates[id] : null;
  if (!rate || !usage || !Number.isFinite(usage.input_tokens) || !Number.isFinite(usage.output_tokens)) return null;
  const input = Math.max(0, usage.input_tokens);
  const cached = Math.min(input, Math.max(0, usage.cached_input_tokens || 0));
  const writes = Math.min(input - cached, Math.max(0, usage.cache_write_input_tokens || 0));
  const extended=longContext && longContextModels.has(id);
  const scale = extended ? 2 : 1;
  return ((input - cached - writes) * rate[0] * scale + cached * rate[1] * scale
    + writes * rate[0] * (writeModels.has(id) ? 1.25 : 1) * scale
    + Math.max(0, usage.output_tokens) * rate[2] * (extended ? 1.5 : 1)) / 1e6;
}
module.exports = {estimate};
