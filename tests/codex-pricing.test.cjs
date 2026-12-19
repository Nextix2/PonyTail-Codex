const test=require('node:test');
const assert=require('node:assert/strict');
const {estimate}=require('../scripts/codex-pricing.cjs');
test('standard pricing separates cached input and output',()=>{
  assert.ok(Math.abs(estimate('gpt-6-luna',{input_tokens:1000000,cached_input_tokens:500000,output_tokens:100000})-0.105)<1e-10);
  assert.equal(estimate('unknown',{input_tokens:100,output_tokens:1}),null);
  assert.equal(estimate('codex-auto-review',{input_tokens:100,output_tokens:1}),null);
  assert.equal(estimate('gpt-6-sol',{input_tokens:1000000,output_tokens:1000000}),12);
  assert.equal(estimate('gpt-6-astra',{input_tokens:1000000,output_tokens:1000000}),60);
  assert.equal(estimate('gpt-6.1-terra',{input_tokens:1000000,output_tokens:1000000}),6);
  assert.ok(Math.abs(estimate('gpt-5.6-luna',{input_tokens:1000000,output_tokens:1000000},true)-2.2)<1e-10);
});
