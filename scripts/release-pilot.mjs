#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const root = process.cwd()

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

async function nextRelease(name) {
  const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error(`npm returned HTTP ${response.status} for ${name}.`)
  const registry = await response.json()
  const majors = Object.keys(registry.versions).map(versionMajor)
  if (!majors.length) throw new Error(`No published npm versions found for ${name}.`)
  const number = Math.max(...majors) + 1
  if (!Number.isSafeInteger(number)) throw new Error('The next release number is outside the npm version range.')

  const refs = git(['ls-remote', '--refs', '--tags', 'origin', 'refs/tags/v*'])
  const remote = [...refs.matchAll(/\trefs\/tags\/(.+)/g)].map((match) => match[1])
  const local = git(['tag', '--list', 'v*']).split('\n')
  for (const existing of [...remote, ...local]) {
    if (/^v\d/.test(existing) && versionMajor(existing.slice(1)) >= number) {
      throw new Error(`Release ${number} is already covered by tag ${existing}. Check its GitHub Actions run.`)
    }
  }
  return number
}

function rehearseArchive(manifest, version, source) {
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
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

try {
  if (resolve(git(['rev-parse', '--show-toplevel'])) !== root) throw new Error('Run from the IDv1 repository root.')
  if (git(['branch', '--show-current']) !== 'main') throw new Error('Release from main.')
  if (git(['status', '--porcelain'])) throw new Error('Commit the release source before preparing it.')

  const source = git(['rev-parse', 'HEAD'])
  const manifest = JSON.parse(git(['show', `${source}:package.json`]))
  const releaseNumber = await nextRelease(manifest.name)
  const version = `${releaseNumber}.0.0`
  const subject = `${manifest.name} Release ${releaseNumber}`
  console.log(`${subject} → npm ${version} (dry run)`)

  run('vp', ['run', 'check'], { env: { CI: 'true' } })
  run('vp', ['run', 'test'], { env: { CI: 'true' } })
  if (git(['status', '--porcelain']) || git(['rev-parse', 'HEAD']) !== source) {
    throw new Error('The release source changed during verification.')
  }
  rehearseArchive(manifest, version, source)
  console.log(`Dry run passed for ${subject}.`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
