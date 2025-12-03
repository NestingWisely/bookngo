import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'

/**
 * Script to disable Safe Mode by removing SAFE_MODE from .env.local
 */

const envLocalPath = join(process.cwd(), '.env.local')

function disableSafeMode() {
  console.log('🔓 DISABLING SAFE MODE\n')
  console.log('='.repeat(70))

  if (!existsSync(envLocalPath)) {
    console.log('⚠️  .env.local file not found')
    console.log('   Safe Mode is not enabled (no .env.local file)\n')
    return
  }

  let envContent = readFileSync(envLocalPath, 'utf-8')
  let modified = false

  // Remove SAFE_MODE
  const safeModeRegex = /^SAFE_MODE=(1|true)\s*$/m
  if (safeModeRegex.test(envContent)) {
    envContent = envContent.replace(safeModeRegex, '')
    modified = true
    console.log('✅ Removed SAFE_MODE\n')
  } else {
    console.log('ℹ️  SAFE_MODE not found in .env.local\n')
  }

  if (modified) {
    // Backup original
    const backupPath = `${envLocalPath}.backup.${Date.now()}`
    writeFileSync(backupPath, readFileSync(envLocalPath, 'utf-8'))
    console.log(`📦 Backup created: ${backupPath}\n`)
    
    // Write modified content
    writeFileSync(envLocalPath, envContent)
    console.log('✅ Safe Mode disabled\n')
  }

  console.log('='.repeat(70))
  console.log('✅ Safe Mode is now disabled')
  console.log('   Scripts can now access the database again')
  console.log('='.repeat(70))
}

disableSafeMode()

