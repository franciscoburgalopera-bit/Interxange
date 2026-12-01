import { supabase } from './supabase';

/** Shrinks a picked photo to a square-ish JPEG (max 800 px) so it uploads fast and stays small. */
async function shrink(file: File, max = 800): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('photo'))), 'image/jpeg', 0.85));
}

/** Uploads into the person's own folder of the public "avatars" bucket and returns its public URL. */
export async function uploadAvatar(userId: string, file: File): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) return { error: 'type' };
  let blob: Blob;
  try { blob = await shrink(file); } catch { return { error: 'read' }; }
  const path = `${userId}/avatar-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) return { error: error.message };
  return { url: supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl };
}
