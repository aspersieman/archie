import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const source = await readFile(new URL('../app/utils/csv.ts', import.meta.url), 'utf8')
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText
const { exportWorkLogCsv, parseCsv, parseWorkLogCsv, workLogTemplateCsv } =
  await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`)

test('exports all listed fields, escaping CSV and spreadsheet formulas', () => {
  const csv = exportWorkLogCsv([
    {
      start: '2025-12-19 07:17:05', end: '2025-12-19 08:17:05', duration: '1h 00m',
      client: 'Acme, Inc.', description: 'First line\n"Second line"', reference: '=1+1',
      category: 'Maintenance', invoiced: true
    },
    { start: '2025-12-20 09:00:00', end: '', duration: '', client: 'Other', description: '  @formula' }
  ])
  assert.deepEqual(parseCsv(csv), [
    ['Start', 'End', 'Duration', 'Client', 'Description', 'Reference', 'Category', 'Invoiced'],
    ['2025-12-19 07:17:05', '2025-12-19 08:17:05', '1h 00m', 'Acme, Inc.', 'First line\n"Second line"', "'=1+1", 'Maintenance', 'Yes'],
    ['2025-12-20 09:00:00', '', '', 'Other', "'  @formula", '', '', 'No']
  ])
  const imported = parseWorkLogCsv(csv)
  assert.equal(imported.items.length, 1)
  assert.deepEqual(imported.errors, ['Line 3: invalid Start/End'])
})

test('empty export and template have headers accepted by the importer', () => {
  assert.equal(parseCsv(exportWorkLogCsv([])).length, 1)
  assert.deepEqual(parseWorkLogCsv(workLogTemplateCsv), { items: [], errors: [] })
  const result = parseWorkLogCsv(workLogTemplateCsv + '2025-12-19 7:17,2025-12-19 8:17,Work,ABC,Feature\r\n')
  assert.equal(result.items.length, 1)
  assert.deepEqual(result.errors, [])
  assert.equal(result.items[0].description, 'Work')
})
