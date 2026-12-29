// The Hermes plugin, loaded the way Hermes loads it but with a stand-in for its context.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { definitions, recipes, renderDocument, renderRecipe } from '../src/index.js';

const dir = fileURLToPath(new URL('../hermes/textcn', import.meta.url));
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const workout = JSON.parse(read('../examples/recipes/workout-tracker.json')).props;

// Runs all calls in one Python process. Each call is [tool, JSON text of its arguments].
const HOST = `
import importlib.util, json, sys
spec = importlib.util.spec_from_file_location("textcn_plugin", sys.argv[1] + "/__init__.py", submodule_search_locations=[sys.argv[1]])
module = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = module
spec.loader.exec_module(module)
class Context:
    tools, skills = {}, {}
    def register_tool(self, name, toolset, schema, handler, check_fn=None, **kwargs):
        self.tools[name] = (schema, handler, check_fn)
    def register_skill(self, name, path, description=""):
        self.skills[name] = path.read_text()
ctx = Context()
module.register(ctx)
results = [json.loads(ctx.tools[name][1](json.loads(text), task_id="t")) for name, text in json.load(sys.stdin)]
print(json.dumps({"schemas": {n: t[0] for n, t in ctx.tools.items()}, "ready": [t[2]() for t in ctx.tools.values()], "skills": list(ctx.skills), "results": results}))
`;
function host(...calls) {
  const input = JSON.stringify(calls.map(([name, args]) => [name, typeof args === 'string' ? args : JSON.stringify(args)]));
  const r = spawnSync('python3', ['-B', '-c', HOST, dir], { input, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
const rank = { component: 'rank', props: { items: [{ label: 'a', value: 12437, display: '12.4k' }] } };

test('the plugin offers three tools and a skill, with schemas from the library', () => {
  const { schemas, ready, skills } = host();
  assert.deepEqual(Object.keys(schemas), ['textcn_render', 'textcn_workout_tracker', 'textcn_schema']);
  assert.ok(ready.every(Boolean));
  assert.deepEqual(skills, ['textcn']);
  assert.deepEqual(schemas.textcn_schema.parameters.properties.component.enum, Object.keys(definitions));
  const { properties, required } = schemas.textcn_workout_tracker.parameters;
  assert.deepEqual(required, ['months']);
  for (const [name, field] of Object.entries(recipes['workout-tracker'].schema.properties)) assert.deepEqual(properties[name], JSON.parse(JSON.stringify(field)));
  for (const s of Object.values(schemas)) assert.doesNotMatch(Object.keys(s.parameters.properties).join(' '), /path|file|command|url|send|target/i);
});

test('tools draw the same text as the library, in one call', () => {
  const blocks = [rank, { component: 'spec', props: { rows: [{ label: 'x', value: 'é🙂' }] } }];
  const { results } = host(
    ['textcn_workout_tracker', { ...workout, preset: 'dashboard' }],
    ['textcn_render', { blocks, preset: 'minimal', width: 24 }],
    ['textcn_schema', { component: 'rank' }]);
  assert.deepEqual(results[0].messages, renderRecipe('workout-tracker', workout, { preset: 'dashboard' }));
  assert.deepEqual(results[1].messages, renderDocument({ blocks, combine: true, options: { preset: 'minimal', width: 24 } }));
  assert.equal(results[1].messages.length, 1);
  assert.deepEqual(Object.keys(results[2]), ['name', 'props_schema', 'example_props']);
});

test('numbers survive the trip through Python or are refused', () => {
  const spec = (value) => ['textcn_render', `{"blocks":[{"component":"spec","props":{"rows":[{"label":"ID","value":${value}}]}}]}`];
  const { results } = host(spec('123456789012345678'), spec('12345678901.23'), spec('0.12345678901234567'), spec('123456789012345678.0'), spec('NaN'),
    ['textcn_render', '{"blocks":[{"component":"endpoint","props":{"method":"GET","path":"/","response":{"id":123456789012345678,"p":1.0}}}]}']);
  assert.match(results[0].messages[0], /ID {2}123456789012345678\n/);
  assert.match(results[1].messages[0], /ID {2}12345678901\.23\n/);
  for (const r of results.slice(2, 4)) assert.match(r.error, /blocks\[0\]\.props\.rows\[0\]\.value has more than 15 digits/);
  assert.match(results[4].error, /finite/);
  assert.match(results[5].messages[0], /"id": 123456789012345678,\n {2}"p": 1\.0/);
});

test('bad calls return an error and reach no file or command', () => {
  const { results } = host(
    ['textcn_render', { blocks: [{ component: 'rank', props: { items: [{ label: 'a', value: 'x' }] } }] }],
    ['textcn_render', { blocks: [{ ...rank, command: 'id' }] }],
    ['textcn_render', { blocks: [rank], path: '/etc/passwd' }],
    ['textcn_render', { blocks: [] }],
    ['textcn_render', {}],
    ['textcn_render', []],
    ['textcn_render', { blocks: [rank], mode: '; id' }],
    ['textcn_schema', { component: '../../../../etc/passwd' }],
    ['textcn_schema', { component: ['rank'] }],
    ['textcn_workout_tracker', { months: [{ month: '2026-02', days: [30] }] }],
    ['textcn_workout_tracker', { ...workout, file: 'x' }],
    ['textcn_render', { blocks: [{ component: 'callout', props: { body: 'x'.repeat(250_000) } }] }],
    ['textcn_render', { blocks: [{ component: 'uptime', props: { days: Array(20).fill('ok*9999') } }] }]);
  for (const r of results) assert.deepEqual(Object.keys(r), ['error']);
  const said = [/must be a number/, /nothing else/, /Unknown field "path"/, /1 to 20/, /1 to 20/, /must be an object/, /Unknown mode/, /must be one of/, /must be one of/, /1 to 28/, /Unknown field "file"/, /limit is 200000/, /limit is 3,660/];
  results.forEach((r, i) => assert.match(r.error, said[i]));
});

test('calls that break the advertised schema are refused', () => {
  const calls = [];
  for (const field of ['mode', 'preset', 'plain', 'width']) for (const value of [null, [], 'nope', ['terminal'], ['uwu'], [28], [true]]) {
    calls.push(['textcn_render', { blocks: [rank], [field]: value }], ['textcn_workout_tracker', { ...workout, [field]: value }]);
  }
  for (const field of Object.keys(recipes['workout-tracker'].schema.properties)) calls.push(['textcn_workout_tracker', { ...workout, [field]: null }]);
  calls.push(
    ['textcn_schema', { component: 'rank', preset: 'uwu' }], ['textcn_schema', { component: null }], ['textcn_schema', {}],
    ['textcn_render', { blocks: [{ ...rank, component: 'GraphRank' }] }], ['textcn_render', { blocks: [{ ...rank, props: null }] }],
    ['textcn_render', { blocks: [{ ...rank, props: [] }] }], ['textcn_render', { blocks: Array(21).fill(rank) }]);
  host(...calls).results.forEach((r, i) => assert.deepEqual(Object.keys(r), ['error'], JSON.stringify(calls[i]).slice(-80)));
});

test('the renderer process cannot read other files, write files or start programs', () => {
  const probe = `
    const { readFileSync, writeFileSync } = await import('node:fs');
    const { spawnSync } = await import('node:child_process');
    for (const f of [() => readFileSync('/etc/hostname'), () => writeFileSync(${JSON.stringify(`${dir}/x`)}, ''), () => spawnSync('id')]) {
      try { f(); console.log('allowed'); } catch (e) { console.log(e.code); }
    }`;
  const flags = read('../hermes/textcn/tools.py').match(/\[node, "(--permission)", \*\(f"(--allow-fs-read)=\{p\}"/);
  assert.ok(flags, 'tools.py starts Node with its permission model');
  const r = spawnSync(process.execPath, [flags[1], `${flags[2]}=${dir}`, '--input-type=module', '-e', probe], { encoding: 'utf8', env: {} });
  assert.deepEqual(r.stdout.trim().split('\n'), Array(3).fill('ERR_ACCESS_DENIED'), r.stderr);
});
