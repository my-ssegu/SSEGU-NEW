import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cleanHtmlText } from '../src/lib/plain-text.ts';
import { getApprovedJobSources } from './aggregation/source-registry.ts';
import { runJobs } from './aggregation/run-jobs.ts';

const outputPath = 'src/data/snapshots/jobs.json';
const runFile = promisify(execFile);
const curlFetch = async (url, options = {}) => {
  const { stdout } = await runFile('curl', [
    '--fail', '--location', '--silent', '--show-error', '--max-time', '20',
    '--user-agent', options.headers?.['user-agent'] ?? 'SSEGU-Aggregation/1.0',
    '--header', 'Accept: application/json', String(url),
  ], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024, signal: options.signal });
  return new Response(stdout, { status: 200, headers: { 'content-type': 'application/json' } });
};
const now = new Date();
const today = now.toISOString().slice(0, 10);
let previous = [];
try {
  const data = JSON.parse(await readFile(outputPath, 'utf8'));
  if (Array.isArray(data)) previous = data;
} catch {}

const registry = getApprovedJobSources();
const outputBySource = new Map();
const results = [];
const slugRegistry = new Set();

for (const { source, adapter } of registry) {
  const accepted = [];
  const summary = await runJobs({
    source,
    adapter,
    now,
    slugRegistry,
    fetchImpl: curlFetch,
    onAcceptedJobs: (jobs) => accepted.push(...jobs),
  });
  results.push(summary);
  if (summary.outcome === 'success' || summary.outcome === 'partial' || summary.outcome === 'empty') {
    outputBySource.set(source.id, accepted
      .filter((job) => job.status === 'active' && (!job.deadlineAt || job.deadlineAt >= today))
      .map((job) => {
      let sourceData = {};
      try { sourceData = JSON.parse(job.sourceDataJson); } catch {}
      const sourceAllowsDetails = ['redistribute_with_attribution', 'open_license'].includes(job.permissionType);
      return {
        sourceEnabled: true,
        permissionType: job.permissionType,
        status: job.status === 'expired' ? 'expired' : 'active',
        sourceId: job.sourceId,
        canonicalUrl: job.canonicalUrl,
        applicationUrl: job.applicationUrl,
        slug: job.slug,
        title: job.title,
        employer: job.employer,
        location: job.location,
        country: job.country,
        category: job.category,
        employmentType: job.employmentType,
        workMode: job.workMode,
        publishedAt: job.publishedAt,
        deadlineAt: job.deadlineAt,
        salaryText: job.salaryText,
        salaryCurrency: job.salaryCurrency,
        salaryPeriod: job.salaryPeriod,
        permittedExcerpt: job.permittedExcerpt,
        description: sourceAllowsDetails
          ? (cleanHtmlText(sourceData.description ?? sourceData.description_text ?? '') ?? '')
          : '',
        requirements: sourceAllowsDetails && Array.isArray(sourceData.requirements) ? sourceData.requirements : [],
        qualifications: sourceAllowsDetails && Array.isArray(sourceData.qualifications) ? sourceData.qualifications : [],
        sourceAttribution: source.attributionText,
        prohibitJobpostingSchema: Boolean(job.prohibitJobpostingSchema),
      };
      }));
  }
}

// A failed source refresh must not delete its last good catalogue rows.
for (const { source } of registry) {
  if (!outputBySource.has(source.id)) {
    outputBySource.set(source.id, previous.filter((job) =>
      job.sourceId === source.id && job.status === 'active' && (!job.deadlineAt || job.deadlineAt.slice(0, 10) >= today),
    ));
  }
}
const otherSources = previous.filter((job) =>
  !registry.some(({ source }) => source.id === job.sourceId) &&
  job.status === 'active' &&
  (!job.deadlineAt || job.deadlineAt.slice(0, 10) >= today),
);
const rows = [
  ...otherSources,
  ...registry.flatMap(({ source }) => outputBySource.get(source.id) ?? []),
];
if (!rows.length) throw new Error('No global jobs were fetched and no prior snapshot rows are available');
await writeFile(outputPath, `${JSON.stringify(rows, null, 2)}\n`);
console.log(`Static jobs snapshot: ${rows.length} non-Work.co.ug records; ${results.map(({ sourceId, outcome, acceptedCount }) => `${sourceId}=${outcome}:${acceptedCount}`).join(', ')}`);
