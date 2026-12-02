import assert from 'node:assert/strict';
import {test} from 'node:test';
import {quoteOffsets,samePassage} from './quoteLocation.mjs';
test('finds a quote across text spans and PDF whitespace',()=>{
 const match=quoteOffsets(['Before. The study involved ','twenty participants. After.'],'The study involved\n twenty participants.');
 assert.deepEqual(match.start,{node:0,start:8,end:9});assert.equal(match.end.node,1);assert.equal(match.end.end,20);
});
test('normalizes ligatures and line-end hyphenation without losing offsets',()=>{
 const match=quoteOffsets(['The ﬁndings demon-','strate usefulness.'],'The findings demonstrate usefulness.');
 assert.equal(match.start.start,0);assert.equal(match.end.node,1);assert.equal(match.end.end,18);
});
test('does not highlight a missing or ambiguous quote',()=>{
 const quote='This is a repeated sentence.';
 assert.ok(quoteOffsets([quote,quote],quote).error);
 assert.ok(quoteOffsets(['Some actual text.'],'An entirely different sentence.').error);
});
test('duplicate detection is scoped to PDF version and page',()=>{
 const a={quote:'Original\n text with context.',page:2,documentSha:'a'};
 assert.equal(samePassage(a,{...a,quote:'Original text with context.'}),true);
 assert.equal(samePassage(a,{...a,page:3}),false);
 assert.equal(samePassage(a,{...a,documentSha:'b'}),false);
});
