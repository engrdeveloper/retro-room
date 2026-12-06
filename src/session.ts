export type ClientSession = {
  roomId: string;
  participantToken: string;
  adminToken?: string;
};

function roomKey(roomId: string): string {
  return `retro-room:${roomId}`;
}

function joinKey(joinToken: string): string {
  return `retro-join:${joinToken}`;
}

export function saveSession(session: ClientSession, joinToken?: string): void {
  localStorage.setItem(roomKey(session.roomId), JSON.stringify(session));
  if (joinToken) localStorage.setItem(joinKey(joinToken), JSON.stringify(session));
}

export function loadJoinSession(joinToken: string): ClientSession | null {
  const raw = localStorage.getItem(joinKey(joinToken));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ClientSession;
  } catch {
    return null;
  }
}
