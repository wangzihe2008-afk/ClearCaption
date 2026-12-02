import test from 'node:test';
import assert from 'node:assert/strict';
import {TITLE_LIMIT,titleCharacters,limitTitle,validEditedTitle} from '../web/shared/session-title.js';

test('edited titles count spaces and visible Unicode characters within the twenty-character limit',()=>{
 assert.equal(TITLE_LIMIT,20);assert.equal(limitTitle('a'.repeat(21)),'a'.repeat(20));
 assert.equal(titleCharacters('a b').length,3);assert.equal(validEditedTitle('a'.repeat(19)+' '),true);assert.equal(validEditedTitle('a'.repeat(20)+' '),false);
 assert.equal(validEditedTitle('  '),false);assert.equal(validEditedTitle('one\ntwo'),false);
 assert.equal(limitTitle('🙂'.repeat(21)),'🙂'.repeat(20));assert.equal(validEditedTitle('🙂'.repeat(20)),true);
 assert.equal(limitTitle('中文标题'.repeat(8)).length,20);
 assert.equal(titleCharacters('e\u0301').length,1);assert.equal(validEditedTitle('e\u0301'.repeat(20)),true);
});
