import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network } from '../src/atlas/graph.js'
import {
  all,
  sights,
  areas,
  source,
  inArea,
  credits,
  labels,
  atlasPoints,
  categoryFor,
  districtOf,
  hasRoad,
} from '../src/atlas/catalog.js'
import { field } from '../src/atlas/guide.js'
const raw = gunzipSync(fs.readFileSync('public/roads.bin'))
const net = network(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
const numbers = (ps) => [
  ps.length,
  ...['Areas', 'Sights', 'Towns', 'Transport', 'Food', 'Stays', 'Road stops', 'Shopping', 'Other'].map(
    (k) => ps.filter((p) => categoryFor(p) === k).length,
  ),
  ps.filter((p) => hasRoad(p, false)).length,
  ps.filter((p) => hasRoad(p, true)).length,
]
const towns = atlasPoints.filter((p) => categoryFor(p) === 'Towns').length,
  refs = JSON.parse(fs.readFileSync('reports/reference.json'))
const n = (ps, test) => ps.filter(test).length
const duplicates = (fn) => sights.length - new Set(sights.map(fn)).size
const driving = new Map(),
  walking = new Map()
for (const p of [...sights, ...all]) {
  driving.set(p.id, p.island ? null : net.snap(p, false))
  walking.set(p.id, p.island ? null : net.snap(p, true, 270))
}
const districts = [...new Set(all.map((a) => a.d))]
const summary = (ps) =>
  [
    ps.length,
    n(ps, (p) => !p.accessTag),
    n(ps, (p) => !p.entry),
    n(ps, (p) => !p.access),
    n(ps, (p) => !p.hours),
    n(ps, (p) => !driving.get(p.id)),
    n(ps, (p) => !walking.get(p.id)),
    n(ps, (p) => !p.src),
    n(ps, (p) => field[p.id]),
  ].join(' | ')
const head =
  'Places | No access tag | No separate approach | No wheelchair tag | No hours | No car | No walk | No source | Custom text |'
const bar = ' ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
const totals = '| All | Unique | ' + summary(sights) + ' |'
const rowsByDistrict = districts
  .slice()
  .sort()
  .map((d) => [d, ...numbers(atlasPoints.filter((p) => districtOf(p) === d))])
const dirHeader = [
  'District',
  'Locations',
  'Areas',
  'Sights',
  'Settlements',
  'Transport',
  'Food',
  'Stays',
  'Road stops',
  'Shopping',
  'Other',
  'Driving match',
  'Walking match',
]
const dirTable = [dirHeader, ...rowsByDistrict, ['Total', ...numbers(atlasPoints)]]
const report = [
  '# Pocket Ceylon 7.2.0 coverage',
  '',
  '150 Island finds and scene context use the 25 December 2026 extract. The road graph is dated ' +
    net.date +
    '.',
  '',
  'The atlas contains ' +
    new Set(all.map((a) => a.pr)).size +
    ' provinces, ' +
    districts.length +
    ' districts, ' +
    all.length +
    ' editorial areas and ' +
    sights.length +
    ' unique mapped places. Local search also includes ' +
    towns +
    ' settlement records. The address pack contains ' +
    JSON.parse(gunzipSync(fs.readFileSync('public/addresses.bin'))).length +
    ' selected public-facing venues with mapped street numbers. Settlements, street-address matches and walking collections do not count as sights.',
  '',
  'All districts have two or more areas. The smallest collection contains ' +
    Math.min(...all.map((a) => inArea(a.id).length)) +
    ' places. Colombo has ' +
    areas.colombo.count +
    ', Matara has ' +
    areas.matara.count +
    ' and Nuwara Eliya has ' +
    areas.nuwaraeliya.count +
    '. Nallur Kandaswamy Temple occurs in both Jaffna and Nallur, with one canonical record. A separate Madhu collection was withheld because there were too few corroborated visitor points. The Mannar district has two collections.',
  '',
  '## Locations available to the trip planner',
  '',
  'The three selection roles and the via comparison use one shared catalogue. These are counts of selectable records. Facilities and settlements are separate from the sightseeing count. Area centres can be close to points of interest. Address and road-name search results are additional. Dormant records kept solely to resolve old trip IDs are excluded from these totals.',
  '',
  'A driving or walking match indicates proximity to a vertex in the connected network. The route solver still checks direction, barriers and toll preferences. Opening, physical access, ferry availability and private permissions are separate questions. The more restrictive limits for GPS and street pins are 210 m by car and 130 m on foot.',
  '',
  '| ' + dirHeader.join(' | ') + ' |',
  '| --- |' + ' ---: |'.repeat(dirHeader.length - 1),
  ...dirTable.slice(1).map((row) => '| ' + row.join(' | ') + ' |'),
  '',
  'See [districts.csv](reports/districts.csv) for the same totals and [planner.csv](reports/planner.csv) for stable IDs, feature types, matched modes and map sources.',
  '',
  '## 3D coverage',
  '',
  'See [models by ID](reports/models.csv) and [scene metadata](reports/scenes.json). The local registry covers every area and sight. The three studio scenes are retained. Generated art uses map features and illustrative architecture. Other selectable points get a terrain and road context with a marker. A mesh signature is a duplicate check, not proof of a faithful replica.',
  '',
  '## What the numbers mean',
  '',
  'Each pin represents a named, sourced map feature or a documented location. The release target of 500 independently reviewed visitor records remains open. No record has independent evidence in this release for all of identity, current visitor access and a confirmed approach. 500 full reviews remain. Only ' +
    n(sights, (p) => p.accessTag) +
    ' features carry an explicit access tag in the extracted records. Even these can change. Unverified premises are never advertised as open or step-free. Confirm permission, permits, opening times, accessible approaches and conditions before relying on a guide.',
  '',
  'A separate approach means a mapped entrance coordinate in addition to the feature coordinate. A few records, including Yala, reference the gate itself. The two road columns count places without a match on the connected mainland graph within 650 m by car or 270 m on foot. A nearby road can be separated by a barrier. A wheelchair tag can mean yes, no or limited. Unknown contributes no positive evidence.',
  '',
  'The custom text column counts individual editorial stories. Other records have a location description assembled from geography, category guidance and nearby sights. ' +
    Object.keys(credits).length +
    ' licensed photographs are bundled, including regional and neighbourhood views. Area and sight cards without a photo use the location’s rendered miniature. Other planner locations use local geographic context. Missing imagery is never substituted with an unrelated photo.',
  '',
  'The data audit found ' +
    duplicates((p) => p.id) +
    ' duplicate IDs, ' +
    duplicates((p) => p.src) +
    ' duplicate source references, ' +
    duplicates((p) => p.x + ',' + p.y) +
    ' repeated coordinate pairs and ' +
    n(sights, (p) => !p.src) +
    ' missing place sources. Repeated names alone can refer to distinct physical sites. See [the source register](reports/places.csv) for coordinates and per-feature attribution.',
  '',
  '## Districts',
  '',
  '| Province | District | ' + head,
  '| --- | --- |' + bar,
  ...districts.map(
    (d) =>
      '| ' +
      all.find((a) => a.d === d).pr +
      ' | ' +
      d +
      ' | ' +
      summary(sights.filter((p) => areas[p.area].d === d)) +
      ' |',
  ),
  totals,
  '',
  '## Collections',
  '',
  '| District | Area | ' + head,
  '| --- | --- |' + bar,
  ...all.map((a) => '| ' + a.d + ' | ' + a.name + ' | ' + summary(inArea(a.id)) + ' |'),
  '',
  '## Geographic checks',
  '',
  'The reference script checked ' +
    refs.bendsAndApproaches +
    ' approach and bend samples, covering ' +
    refs.uniqueVertices +
    ' unique vertices. ' +
    refs.unmatched +
    ' had no matching vertex in the uncompressed road ways. This detects conversion errors in the same OSM source. It cannot establish current road access or validate a journey against real traffic. The raw samples are in reports/bends.json and the OSM way references are in reports/reference.json.',
  '',
  'The following pins fall outside the 2017 geoBoundaries polygons. The nearest district agrees with the editorial district in each case. The listed separation is approximate.',
  '',
  '| Feature | District | Polygon distance |',
  '| --- | --- | ---: |',
  ...refs.districtReview.map(([, name, d, , m]) => '| ' + name + ' | ' + d + ' | ' + m + ' m |'),
  '',
  '## Data attribution',
  '',
  '© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits](CREDITS.md) and [photo register](reports/PHOTOS.md).',
  '',
]
fs.mkdirSync('reports', { recursive: true })
const csvCell = (value) => {
  const raw = String(value ?? '')
  return '"' + (/^[=+@\\-]/.test(raw) ? "'" : '') + raw.replaceAll('"', '""') + '"'
}
const saveCsv = (name, items) =>
  fs.writeFileSync(
    'reports/' + name + '.csv',
    '\ufeff' + items.map((line) => line.map(csvCell).join(',')).join('\r\n'),
  )
saveCsv('districts', dirTable)
saveCsv('planner', [
  [
    'ID',
    'Name',
    'Type',
    'Category',
    'District',
    'Longitude',
    'Latitude',
    'Car match',
    'Foot match',
    'Source',
  ],
  ...atlasPoints.map((p) => [
    p.id,
    p.name,
    p.kind || p.town || 'Area',
    categoryFor(p),
    districtOf(p),
    p.longitude,
    p.latitude,
    hasRoad(p, false),
    hasRoad(p, true),
    source(p),
  ]),
])
fs.writeFileSync('COVERAGE.md', report.join('\n'))
const csv = [
  [
    'id',
    'name',
    'area',
    'district',
    'province',
    'longitude',
    'latitude',
    'category',
    'source',
    'mapped access',
    'wheelchair',
    'mapped hours',
    'separate approach longitude',
    'separate approach latitude',
    'car gap m',
    'walk gap m',
    'visit min',
    'transfer estimate min',
    'text',
    'photo',
    'review date',
  ],
]
for (const p of sights)
  csv.push([
    p.id,
    p.name,
    areas[p.area].name,
    areas[p.area].d,
    areas[p.area].pr,
    p.longitude,
    p.latitude,
    p.kind,
    source(p),
    p.accessTag,
    p.access,
    p.hours,
    p.entry && p.entry[0] / 1e5,
    p.entry && p.entry[1] / 1e5,
    driving.get(p.id)?.gap,
    walking.get(p.id)?.gap,
    p.visit,
    p.accessTime,
    field[p.id] ? 'individual' : 'location and category',
    p.photo,
    p.edition === 50 ? '2026-12-27' : '2026-12-25',
  ])
fs.writeFileSync(
  'reports/places.csv',
  '\ufeff' + csv.map((row) => row.map((v) => csvCell(v)).join(',')).join('\r\n'),
)
const rows = Object.entries(credits).map(([id, [subject, file, author, lic, url, page]]) =>
  [
    '| ' + id + '.webp',
    '[' + file + '](' + page.replaceAll('(', '%28').replaceAll(')', '%29') + ')',
    author,
    url ? '[' + lic + '](' + url + ')' : lic,
    '',
  ].join(' | '),
)
fs.writeFileSync(
  'reports/PHOTOS.md',
  [
    '# Image credits',
    '',
    'The local WebP files are resized copies of the photographs linked below. Each retains its stated licence. The file page includes the original resolution, creator information and licence history. Some cards show a labelled neighbourhood view. The source pages were consulted on 25 and 27 December 2026. Map and guide layouts crop some images to fit their frames.',
    '',
    '| Local file | Original file page | Author | Rights |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n'),
)
console.log(totals, net.n, net.count)
