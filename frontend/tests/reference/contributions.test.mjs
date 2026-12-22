// Traces to: L2-072
import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {checkContribution, declarations, source, forIssue} from '../../tools/recovery/inspect.mjs';

test('locate a shared class by owner and validate a proposed name against the correct module', () => {
  const declaration = declarations.find(d => d.module === 'index' && d.names.includes('LYt'));
  assert.ok(forIssue(91).includes(declaration));
  assert.ok(forIssue(51).some(d => d.module === 'underline'));
  assert.equal(source(declaration).slice(0, 9), 'class LYt');
  const item = {module: 'index', symbol: 'LYt', name: 'GameApplication',
    anchor: 'roster=Ja', purpose: 'Owns the roster and routes transitions between live play and menus.'};
  const check = unit => checkContribution({ issue: 91, units: [unit], scenario: {
    given: 'an isolated profile', when: 'a game starts', then: 'six athletes appear'
  }});
  assert.doesNotThrow(() => check(item));
  assert.throws(() => check({...item, anchor:'made-up evidence'}), /anchor/);
  assert.throws(() => check({...item, name:'12'}), /identifier/);
  assert.throws(() => check({...item, module:'unknown'}), /binding/);
  assert.throws(() => check({...item, locals:{ madeUpName: 'leftArm' }}), /local/);
});
