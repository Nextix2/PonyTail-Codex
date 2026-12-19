// Standard API USD per million tokens, checked 2026-12-19.
// https://developers.openai.com/api/docs/models/gpt-6-luna
// https://developers.openai.com/api/docs/models/gpt-5.6-luna
const rates = {
  'gpt-6-luna': [0.10, 0.01, 0.50],
  'gpt-5.6-luna': [0.20, 0.02, 1.20],
  'gpt-6-sol': [2, 0.20, 10],
  'gpt-6-astra': [10, 1, 50],
  'gpt-6.1-terra': [1, 0.05, 5],
  'gpt-6.2-sol': [2, .10, 10],
  'gpt-6.3-astra': [8, .40, 40],
  'gpt-5.6-sol': [5, .50, 30],
  'gpt-5.6-terra': [2, .20, 12],
  'gpt-5.6': [5, .50, 30],
  'gpt-5.4': [2.50, .25, 15],
  'gpt-5.4-mini': [.75, .075, 4.50],
  'gpt-5.4-nano': [.20, .02, 1.25],
  'gpt-5.3-codex': [1.75, .175, 14],
  'gpt-5.2-codex': [1.75, .175, 14],
  'gpt-5.1-codex': [1.25, .125, 10],
  'gpt-5-codex': [1.25, .125, 10],
  'gpt-5.2': [1.75, .175, 14],
  'gpt-5.1': [1.25, .125, 10],
  'gpt-5': [1.25, .125, 10],
  'gpt-5-mini': [.25, .025, 2]
};
const longContextModels=new Set(['gpt-6-luna','gpt-5.6-luna','gpt-6-sol','gpt-6-astra',
  'gpt-6.1-terra','gpt-6.2-sol','gpt-6.3-astra','gpt-5.6-sol','gpt-5.6-terra','gpt-5.6','gpt-5.4']);
function estimate(model, usage, longContext = false) {
  const id=model?.replace(/-\d{4}-\d{2}-\d{2}$/, '');
  const rate = rates[id];
  if (!rate || !usage || !Number.isFinite(usage.input_tokens) || !Number.isFinite(usage.output_tokens)) return null;
  const input = Math.max(0, usage.input_tokens);
  const cached = Math.min(input, Math.max(0, usage.cached_input_tokens || 0));
  const writes = Math.min(input - cached, Math.max(0, usage.cache_write_input_tokens || 0));
  const extended=longContext && longContextModels.has(id);
  const scale = extended ? 2 : 1;
  return ((input - cached - writes) * rate[0] * scale + cached * rate[1] * scale
    + writes * rate[0] * 1.25 * scale + Math.max(0, usage.output_tokens) * rate[2] * (extended ? 1.5 : 1)) / 1e6;
}
module.exports = {estimate};
