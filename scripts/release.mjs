#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const args = process.argv.slice(2).filter((arg) => arg !== '--')
const dryRun = args.includes('--dry-run')
const root = process.cwd()
const workflow = '.github/workflows/release.yml'

function run(command, args, { cwd = root, env = {}, quiet = false } = {}) {
  const result = spawnSync(command, args, {
    cwd, env: { ...process.env, ...env }, encoding: 'utf8',
    stdio: quiet ? 'pipe' : 'inherit',
  })
  if (result.status !== 0) {
    const detail = result.error?.message || result.stderr?.trim()
    throw new Error(`${command} ${args.join(' ')} failed${detail ? `: ${detail}` : ''}`)
  }
  return result.stdout?.trim()
}

function git(args, options = {}) {
  return run('git', args, { quiet: true, ...options })
}

function versionMajor(version) {
  const match = /^(0|[1-9]\d*)\.\d+\.\d+(?:[-+][\w.+-]+)?$/.exec(version)
  if (!match || !Number.isSafeInteger(Number(match[1]))) throw new Error(`Invalid npm version: ${version}`)
  return Number(match[1])
}

async function checkOrder(name, number, tag) {
  const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error(`npm returned HTTP ${response.status} for ${name}.`)
  const registry = await response.json()
  const majors = Object.keys(registry.versions).map(versionMajor)
  if (!majors.length) throw new Error(`No published npm versions found for ${name}.`)
  const next = Math.max(...majors) + 1
  if (number !== next) throw new Error(`The next npm release number is ${next}; found Release ${number}.`)

  const refs = git(['ls-remote', '--refs', '--tags', 'origin', 'refs/tags/v*'])
  const remote = [...refs.matchAll(/\trefs\/tags\/(.+)/g)].map((match) => match[1])
  const local = git(['tag', '--list', 'v*']).split('\n')
  for (const existing of [...remote, ...local.filter((ref) => ref !== tag)]) {
    if (/^v\d/.test(existing) && versionMajor(existing.slice(1)) >= number) {
      throw new Error(`Release ${number} is already covered by tag ${existing}. Check its GitHub Actions run.`)
    }
  }
  return local.includes(tag)
}

function prepareArchive(manifest, version, source, tag, subject, retry) {
  const directory = mkdtempSync(join(tmpdir(), 'idv1-release-'))
  try {
    const sourceTar = join(directory, 'source.tar')
    git(['archive', '--format=tar', `--output=${sourceTar}`, source])
    run('tar', ['-xf', sourceTar, '-C', directory])
    writeFileSync(join(directory, 'package.json'), JSON.stringify({ ...manifest, version }, null, 2) + '\n')
    run('pnpm', ['pack', '--pack-destination', directory], { cwd: directory })
    const archives = readdirSync(directory).filter((file) => file.endsWith('.tgz'))
    if (archives.length !== 1) throw new Error('Packing must produce exactly one npm archive.')
    const archive = join(directory, archives[0])
    const packed = JSON.parse(run('tar', ['-xOf', archive, 'package/package.json'], { quiet: true }))
    if (packed.name !== manifest.name || packed.version !== version) throw new Error('The npm archive has the wrong name or version.')

    if (dryRun || retry) return
    const index = { env: { GIT_INDEX_FILE: join(directory, 'index') } }
    const blob = git(['hash-object', '-w', '--no-filters', archive], index)
    const workflowBlob = git(['rev-parse', `${source}:${workflow}`], index)
    git(['update-index', '--add', '--cacheinfo', `100644,${blob},package.tgz`], index)
    git(['update-index', '--add', '--cacheinfo', `100644,${workflowBlob},${workflow}`], index)
    const tree = git(['write-tree'], index)
    const release = git(['commit-tree', tree, '-m', subject], index)
    git(['tag', '-a', tag, release, '-m', subject, '-m', `Source commit: ${source}`])
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

try {
  if (args.some((arg) => arg !== '--dry-run')) throw new Error('Usage: vp run release [--dry-run]')
  if (resolve(git(['rev-parse', '--show-toplevel'])) !== root) throw new Error('Run from the IDv1 repository root.')
  if (git(['branch', '--show-current']) !== 'main') throw new Error('Release from main.')
  if (git(['status', '--porcelain'])) throw new Error('Commit the release source before preparing it.')

  const source = git(['rev-parse', 'HEAD'])
  const { releaseNumber, ...manifest } = JSON.parse(git(['show', `${source}:package.json`]))
  if (!Number.isSafeInteger(releaseNumber) || releaseNumber < 1 || 'version' in manifest) {
    throw new Error('Set one positive integer releaseNumber in package.json.')
  }
  const version = `${releaseNumber}.0.0`
  const tag = `v${version}`
  const subject = `${manifest.name} Release ${releaseNumber}`
  console.log(`${subject} → npm ${version}${dryRun ? ' (dry run)' : ''}`)

  const retry = await checkOrder(manifest.name, releaseNumber, tag)
  const tagRef = `refs/tags/${tag}`
  if (retry && !git(['for-each-ref', '--format=%(contents)', tagRef]).split('\n').includes(`Source commit: ${source}`)) {
    throw new Error(`${tag} was prepared from a different commit.`)
  }

  if (dryRun || !retry) {
    run('vp', ['run', 'check'], { env: { CI: 'true' } })
    run('vp', ['run', 'test'], { env: { CI: 'true' } })
    if (git(['status', '--porcelain']) || git(['rev-parse', 'HEAD']) !== source) {
      throw new Error('The release source changed during verification.')
    }
    prepareArchive(manifest, version, source, tag, subject, retry)
  }

  if (dryRun) {
    console.log(`Dry run passed for ${subject}.`)
  } else {
    run('git', ['push', '--no-follow-tags', 'origin', tagRef])
    console.log(`Pushed ${tag}. Watch the publish: gh run list --workflow release.yml --branch ${tag}`)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
