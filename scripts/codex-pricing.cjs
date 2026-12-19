// Standard API USD per million tokens, checked 2026-12-19.
// https://developers.openai.com/api/docs/models/gpt-6-luna
// https://developers.openai.com/api/docs/models/gpt-5.6-luna
const rates = {
  'gpt-6-luna': [0.10, 0.01, 0.50],
  'gpt-5.6-luna': [0.20, 0.02, 1.20],
  'gpt-6-sol': [2, 0.20, 10],
  'gpt-6-astra': [10, 1, 50],
  'gpt-6.1-terra': [1, 0.05, 5]
};
function estimate(model, usage, longContext = false) {
  const rate = rates[model?.replace(/-\d{4}-\d{2}-\d{2}$/, '')];
  if (!rate || !usage || !Number.isFinite(usage.input_tokens) || !Number.isFinite(usage.output_tokens)) return null;
  const input = Math.max(0, usage.input_tokens);
  const cached = Math.min(input, Math.max(0, usage.cached_input_tokens || 0));
  const writes = Math.min(input - cached, Math.max(0, usage.cache_write_input_tokens || 0));
  const scale = longContext ? 2 : 1;
  return ((input - cached - writes) * rate[0] * scale + cached * rate[1] * scale
    + writes * rate[0] * 1.25 * scale + Math.max(0, usage.output_tokens) * rate[2] * (longContext ? 1.5 : 1)) / 1e6;
}
module.exports = {estimate};
