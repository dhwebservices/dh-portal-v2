import { supabase } from './supabase'
import { logAction } from './audit'

export async function openSecureDocument({
  bucket = 'hr-documents',
  filePath = '',
  fallbackUrl = '',
  userEmail = '',
  userName = '',
  action = 'document_opened',
  entity = 'document',
  entityId = '',
  details = {},
}) {
  let targetUrl = ''

  if (filePath) {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(filePath, 60)
    if (error) throw error
    targetUrl = data?.signedUrl || ''
  }

  if (!targetUrl && fallbackUrl) {
    targetUrl = fallbackUrl
  }

  if (!targetUrl) {
    throw new Error('No secure file link is available for this document.')
  }

  await logAction(userEmail, userName, action, entity, entityId, {
    bucket,
    file_path: filePath || '',
    ...details,
  })

  window.open(targetUrl, '_blank', 'noopener,noreferrer')
}

// Opens a file saved as a public storage URL by swapping it for a 60-second
// signed link, so the bucket can stay private. Non-storage URLs open as-is.
export async function openStoredFile(fileUrl = '') {
  const m = String(fileUrl).match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/([^?]+)/)
  let target = fileUrl
  if (m) {
    const { data, error } = await supabase.storage.from(m[1]).createSignedUrl(decodeURIComponent(m[2]), 60)
    if (error) throw error
    target = data?.signedUrl || fileUrl
  }
  if (target) window.open(target, '_blank', 'noopener,noreferrer')
}
