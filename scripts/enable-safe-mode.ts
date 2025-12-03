import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'

/**
 * Script to help enable Safe Mode by modifying .env.local
 * This will comment out or disable Supabase keys to prevent script execution
 */

const envLocalPath = join(process.cwd(), '.env.local')

function enableSafeMode() {
  console.log('🔒 ENABLING SAFE MODE\n')
  console.log('='.repeat(70))

  if (!existsSync(envLocalPath)) {
    console.log('⚠️  .env.local file not found')
    console.log('   Creating .env.local with Safe Mode enabled...\n')
    
    const safeEnvContent = `# Safe Mode Enabled - Database access blocked
SAFE_MODE=1

# Supabase keys are disabled for safety
# NEXT_PUBLIC_SUPABASE_URL=
# NEXT_PUBLIC_SUPABASE_ANON_KEY=
# SUPABASE_SERVICE_ROLE_KEY=
# SUPABASE_PASSWORD=
`
    writeFileSync(envLocalPath, safeEnvContent)
    console.log('✅ Created .env.local with Safe Mode enabled\n')
    return
  }

  let envContent = readFileSync(envLocalPath, 'utf-8')
  let modified = false

  // Enable SAFE_MODE
  if (!envContent.includes('SAFE_MODE=1') && !envContent.includes('SAFE_MODE=true')) {
    envContent = `SAFE_MODE=1\n${envContent}`
    modified = true
    console.log('✅ Added SAFE_MODE=1\n')
  } else {
    console.log('✅ SAFE_MODE already enabled\n')
  }

  // Comment out Supabase keys (optional - user can uncomment if needed)
  const keysToDisable = [
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_PASSWORD'
  ]

  for (const key of keysToDisable) {
    // Check if key exists and is not already commented
    const keyRegex = new RegExp(`^${key}=`, 'm')
    const commentedRegex = new RegExp(`^#\\s*${key}=`, 'm')
    
    if (keyRegex.test(envContent) && !commentedRegex.test(envContent)) {
      envContent = envContent.replace(keyRegex, `# ${key}=`)
      modified = true
      console.log(`✅ Disabled ${key}\n`)
    }
  }

  if (modified) {
    // Backup original
    const backupPath = `${envLocalPath}.backup.${Date.now()}`
    writeFileSync(backupPath, readFileSync(envLocalPath, 'utf-8'))
    console.log(`📦 Backup created: ${backupPath}\n`)
    
    // Write modified content
    writeFileSync(envLocalPath, envContent)
    console.log('✅ .env.local updated with Safe Mode enabled\n')
  } else {
    console.log('ℹ️  .env.local already configured for Safe Mode\n')
  }

  console.log('='.repeat(70))
  console.log('✅ Safe Mode is now enabled!')
  console.log('\n📋 Next Steps:')
  console.log('1. Close any running terminal sessions with scripts')
  console.log('2. Rotate Supabase keys in Dashboard if desired')
  console.log('3. To disable Safe Mode, remove SAFE_MODE=1 from .env.local')
  console.log('='.repeat(70))
}

enableSafeMode()

