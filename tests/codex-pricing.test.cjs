const test=require('node:test');
const assert=require('node:assert/strict');
const {estimate}=require('../scripts/codex-pricing.cjs');

test('published GPT-5 and GPT-6 text models have standard rates',()=>{
  const models=[
    'gpt-5','gpt-5-mini','gpt-5-nano','gpt-5-pro','gpt-5-codex','gpt-5-chat-latest',
    'gpt-5.1','gpt-5.1-codex','gpt-5.1-codex-max','gpt-5.1-codex-mini','gpt-5.1-chat-latest',
    'gpt-5.2','gpt-5.2-pro','gpt-5.2-codex','gpt-5.2-chat-latest',
    'gpt-5.3-codex','gpt-5.3-chat-latest','gpt-5.4','gpt-5.4-pro','gpt-5.4-mini','gpt-5.4-nano',
    'gpt-5.5','gpt-5.5-pro','gpt-5.5-cyber-preview','gpt-5.6','gpt-5.6-sol','gpt-5.6-terra',
    'gpt-5.6-luna','gpt-5.6-cyber','gpt-6-luna','gpt-6-sol','gpt-6-astra','gpt-6-cyber',
    'gpt-6.1-sol','gpt-6.1-terra','gpt-6.2-sol','gpt-6.2-astra','gpt-6.3-astra',
    'gpt-6-rosalind','gpt-rosalind-research','gpt-rosalind-discovery','gpt-6.2-astra-law','gpt-6-astra-law',
    'gpt-6.3-astra-healthcare','gpt-6.2-astra-healthcare','gpt-6.2-sol-healthcare',
    'gpt-6-astra-healthcare','gpt-6.1-sol-healthcare','gpt-6.1-terra-healthcare','gpt-6-luna-healthcare',
    'chat-latest','gpt-5-search-api'
  ];
  for(const model of models) assert.ok(estimate(model,{input_tokens:1000000,output_tokens:1000000})>0,model);
  assert.equal(estimate('gpt-6.1-sol',{input_tokens:1000000,cached_input_tokens:1000000,output_tokens:1000000},true),15.2);
  assert.equal(estimate('gpt-5.5-pro',{input_tokens:1000000,cached_input_tokens:1000000,output_tokens:1000000}),210);
  assert.equal(estimate('gpt-5.4',{input_tokens:1000000,cache_write_input_tokens:1000000,output_tokens:0}),2.5);
  assert.equal(estimate('gpt-6-luna',{input_tokens:1000000,cache_write_input_tokens:1000000,output_tokens:0}),.125);
});
test('standard pricing separates cached input and output',()=>{
  assert.ok(Math.abs(estimate('gpt-6-luna',{input_tokens:1000000,cached_input_tokens:500000,output_tokens:100000})-0.105)<1e-10);
  assert.equal(estimate('unknown',{input_tokens:100,output_tokens:1}),null);
  assert.equal(estimate('codex-auto-review',{input_tokens:100,output_tokens:1}),null);
  assert.equal(estimate('gpt-6-sol',{input_tokens:1000000,output_tokens:1000000}),12);
  assert.equal(estimate('gpt-6-astra',{input_tokens:1000000,output_tokens:1000000}),60);
  assert.equal(estimate('gpt-6.1-terra',{input_tokens:1000000,output_tokens:1000000}),6);
  assert.equal(estimate('gpt-5.3-codex',{input_tokens:1000000,cached_input_tokens:500000,output_tokens:100000}),2.3625);
  assert.equal(estimate('gpt-5.4-2026-03-05',{input_tokens:1000000,output_tokens:1000000}),17.5);
  assert.equal(estimate('gpt-5.3-codex',{input_tokens:1000000,output_tokens:1000000},true),15.75);
  assert.ok(Math.abs(estimate('gpt-5.6-luna',{input_tokens:1000000,output_tokens:1000000},true)-2.2)<1e-10);
});
