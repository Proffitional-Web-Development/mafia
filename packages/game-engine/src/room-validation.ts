import { ROOM_CODE_CHARS, ROOM_CODE_LENGTH } from "./constants.js";

export function generateRoomCode(): string {
  const chars: string[] = [];
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    chars.push(
      ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)],
    );
  }
  return chars.join("");
}

export function validateDuration(
  label: string,
  duration: number | null | undefined,
): void {
  if (label === "Discussion") {
    if (duration === null || duration === undefined) return;
    if (duration < 10 || duration > 600) {
      throw new Error(
        `Discussion duration must be between 10 and 600 seconds.`,
      );
    }
    return;
  }

  if (duration === null || duration === undefined) return;
  if (duration < 5 || duration > 600) {
    throw new Error(`${label} duration must be between 5 and 600 seconds.`);
  }
}
