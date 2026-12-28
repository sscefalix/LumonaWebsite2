/** Копирует текст в буфер обмена и сообщает, удалось ли это сделать. */
export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
