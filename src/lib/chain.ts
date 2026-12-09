/** Address of the deployed Guestbook contract on Base (empty until deployed). */
export const GUESTBOOK_ADDRESS = (import.meta.env.VITE_GUESTBOOK_ADDRESS ?? '').trim() as `0x${string}` | '';
