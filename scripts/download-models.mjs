#!/usr/bin/env node

/**
 * Pre-download Whisper ONNX models into model-cache/ for offline use.
 *
 * Usage:
 *   node scripts/download-models.mjs                    # all 6 models
 *   node scripts/download-models.mjs --models tiny,base.en
 */

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { pipeline as streamPipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import { parseArgs } from 'node:util'

const CACHE_DIR = 'model-cache'
const HF_ORIGIN = 'https://huggingface.co'
const REVISION = 'main'

const ALL_MODELS = ['tiny', 'tiny.en', 'base', 'base.en', 'small', 'small.en']

/** Files that transformers.js fetches for a q8 Whisper model */
const MODEL_FILES = [
  'config.json',
  'generation_config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'preprocessor_config.json',
  'onnx/encoder_model_quantized.onnx',
  'onnx/decoder_model_merged_quantized.onnx',
]

function getHFModelId(modelId) {
  return `onnx-community/whisper-${modelId}`
}

async function downloadFile(hfModelId, file) {
  const urlPath = `${hfModelId}/resolve/${REVISION}/${file}`
  const localPath = path.join(CACHE_DIR, urlPath)

  // Skip if already cached
  if (fs.existsSync(localPath)) {
    console.log(`  [skip] ${file} (already cached)`)
    return
  }

  const url = `${HF_ORIGIN}/${urlPath}`
  console.log(`  [fetch] ${file}`)

  const response = await fetch(url)
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status} for ${url}`)
  }

  await fsp.mkdir(path.dirname(localPath), { recursive: true })

  const tmpPath = localPath + '.tmp'
  const nodeStream = Readable.fromWeb(response.body)
  const fileStream = fs.createWriteStream(tmpPath)
  await streamPipeline(nodeStream, fileStream)
  await fsp.rename(tmpPath, localPath)
}

async function downloadModel(modelId) {
  const hfModelId = getHFModelId(modelId)
  console.log(`\nDownloading ${hfModelId}...`)

  for (const file of MODEL_FILES) {
    await downloadFile(hfModelId, file)
  }

  console.log(`  [done] ${hfModelId}`)
}

// ─── Main ───────────────────────────────────────────────────────────

const { values } = parseArgs({
  options: {
    models: { type: 'string', short: 'm' },
  },
  strict: false,
})

const selectedModels = values.models
  ? values.models.split(',').map((m) => m.trim())
  : ALL_MODELS

// Validate model names
for (const m of selectedModels) {
  if (!ALL_MODELS.includes(m)) {
    console.error(`Unknown model: "${m}". Valid models: ${ALL_MODELS.join(', ')}`)
    process.exit(1)
  }
}

console.log(`Models to download: ${selectedModels.join(', ')}`)
console.log(`Cache directory: ${CACHE_DIR}/`)

for (const modelId of selectedModels) {
  await downloadModel(modelId)
}

console.log('\nAll models downloaded successfully.')
