import type { BoardResponse, StoryResponse } from "@shared/types";

type CreateResponse = {
  participantToken: string;
  adminPath: string;
  joinPath: string;
  storyPath: string;
  board: BoardResponse;
};

type JoinResponse = { participantToken: string; board: BoardResponse };

async function send<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(path, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data as T;
}

function auth(token: string): HeadersInit {
  return { authorization: `Bearer ${token}` };
}

export const api = {
  health: () => send<{ ok: boolean; aiMode: "mock" | "live" }>("/api/health"),
  demo: () => send<{ joinPath: string; storyPath: string; teamName: string; headerPeriod: string }>("/api/demo"),
  createRoom: (body: {
    teamName: string;
    facilitatorName: string;
    periodKind: string;
    teamType?: string;
    start?: string;
    end?: string;
  }) => send<CreateResponse>("/api/rooms", { method: "POST", body: JSON.stringify(body) }),
  demos: () => send<Array<{ teamType: string; teamName: string; storyPath: string; briefPath: string; viewPath: string }>>("/api/demos"),
  demoBoard: (teamType: string) => send<BoardResponse>(`/api/demos/${teamType}`),
  joinPreview: (token: string) =>
    send<{ teamName: string; headerPeriod: string; phase: string; participantCount: number; isDemo: boolean }>(
      `/api/join/${token}`,
    ),
  join: (token: string, displayName: string) =>
    send<JoinResponse>(`/api/join/${token}`, { method: "POST", body: JSON.stringify({ displayName }) }),
  admin: (token: string) => send<JoinResponse>(`/api/admin/${token}`),
  board: (roomId: string, token: string) => send<BoardResponse>(`/api/rooms/${roomId}`, { headers: auth(token) }),
  story: (token: string) => send<StoryResponse>(`/api/story/${token}`),
  addNote: (roomId: string, token: string, body: { columnId: string; body: string; anonymous: boolean; when?: string }) =>
    send<BoardResponse>(`/api/rooms/${roomId}/notes`, { method: "POST", headers: auth(token), body: JSON.stringify(body) }),
  moveNote: (roomId: string, token: string, noteId: string, when: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/notes/${noteId}/when`, {
      method: "PATCH",
      headers: auth(token),
      body: JSON.stringify({ when }),
    }),
  addMilestone: (roomId: string, token: string, title: string, when: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/milestones`, {
      method: "POST",
      headers: auth(token),
      body: JSON.stringify({ title, when }),
    }),
  brief: (token: string) => send<{ teamName: string; periodLabel: string; teamType: string; brief: BoardResponse["brief"] }>(`/api/brief/${token}`),
  updateBrief: (roomId: string, token: string, body: Record<string, unknown>) =>
    send<BoardResponse>(`/api/rooms/${roomId}/brief`, { method: "PUT", headers: auth(token), body: JSON.stringify(body) }),
  briefStatus: (roomId: string, token: string, status: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/brief/status`, {
      method: "POST",
      headers: auth(token),
      body: JSON.stringify({ status }),
    }),
  coach: (roomId: string, token: string, body: { index: number; choice: "accepted" | "kept"; experiment?: { action: string; successSignal: string; checkDate: string } }) =>
    send<BoardResponse>(`/api/rooms/${roomId}/goals/coach`, { method: "POST", headers: auth(token), body: JSON.stringify(body) }),
  deleteNote: (roomId: string, token: string, noteId: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/notes/${noteId}`, { method: "DELETE", headers: auth(token) }),
  addColumn: (roomId: string, token: string, title: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/columns`, {
      method: "POST",
      headers: auth(token),
      body: JSON.stringify({ title }),
    }),
  renameColumn: (roomId: string, token: string, columnId: string, title: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/columns/${columnId}`, {
      method: "PATCH",
      headers: auth(token),
      body: JSON.stringify({ title }),
    }),
  template: (roomId: string, token: string, template: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/template`, {
      method: "POST",
      headers: auth(token),
      body: JSON.stringify({ template }),
    }),
  settings: (roomId: string, token: string, votesPerPerson: number) =>
    send<BoardResponse>(`/api/rooms/${roomId}/settings`, {
      method: "PATCH",
      headers: auth(token),
      body: JSON.stringify({ votesPerPerson }),
    }),
  phase: (roomId: string, token: string, phase: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/phase`, {
      method: "POST",
      headers: auth(token),
      body: JSON.stringify({ phase }),
    }),
  regenerate: (roomId: string, token: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/reveal/regenerate`, { method: "POST", headers: auth(token) }),
  goals: (roomId: string, token: string, goals: BoardResponse["room"]["goals"]) =>
    send<BoardResponse>(`/api/rooms/${roomId}/goals`, {
      method: "PUT",
      headers: auth(token),
      body: JSON.stringify({ goals }),
    }),
  acceptGoals: (roomId: string, token: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/goals/accept`, { method: "POST", headers: auth(token) }),
  vote: (roomId: string, token: string, noteId: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/votes`, {
      method: "POST",
      headers: auth(token),
      body: JSON.stringify({ noteId }),
    }),
  unvote: (roomId: string, token: string, voteId: string) =>
    send<BoardResponse>(`/api/rooms/${roomId}/votes/${voteId}`, { method: "DELETE", headers: auth(token) }),
};
