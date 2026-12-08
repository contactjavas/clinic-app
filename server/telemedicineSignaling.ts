import 'server-only';
import crypto from 'node:crypto';

export type SignalingPayloadType = 'offer' | 'answer' | 'ice-candidate' | 'bye';

export interface SignalingMessage {
  id: string;
  roomId: string;
  fromPeerId: string;
  fromName: string;
  toPeerId?: string;
  type: SignalingPayloadType;
  payload: unknown;
  createdAt: number;
}

export interface RoomPeer {
  peerId: string;
  name: string;
  role: 'HOST' | 'GUEST';
  lastSeenAt: number;
}

interface RoomState {
  roomId: string;
  peers: Map<string, RoomPeer>;
  messages: SignalingMessage[];
  updatedAt: number;
}

const ROOM_TTL_MS = 1000 * 60 * 30;
const PEER_STALE_MS = 1000 * 60 * 2;
const MAX_ROOM_MESSAGES = 80;

const rooms = new Map<string, RoomState>();

function pruneStaleState(now = Date.now()) {
  for (const [roomId, room] of rooms.entries()) {
    for (const [peerId, peer] of room.peers.entries()) {
      if (now - peer.lastSeenAt > PEER_STALE_MS) {
        room.peers.delete(peerId);
      }
    }
    if (now - room.updatedAt > ROOM_TTL_MS && room.peers.size === 0) {
      rooms.delete(roomId);
    }
  }
}

function getOrCreateRoom(roomId: string): RoomState {
  let room = rooms.get(roomId);
  if (!room) {
    room = {
      roomId,
      peers: new Map(),
      messages: [],
      updatedAt: Date.now(),
    };
    rooms.set(roomId, room);
  }
  return room;
}

export function joinSignalingRoom(input: {
  roomId: string;
  name: string;
  role: 'HOST' | 'GUEST';
}): { peerId: string; peers: RoomPeer[] } {
  const now = Date.now();
  pruneStaleState(now);
  const room = getOrCreateRoom(input.roomId);
  const peerId = `PEER-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  room.peers.set(peerId, {
    peerId,
    name: input.name,
    role: input.role,
    lastSeenAt: now,
  });
  room.updatedAt = now;
  return {
    peerId,
    peers: Array.from(room.peers.values()),
  };
}

export function pushSignalingMessage(input: {
  roomId: string;
  fromPeerId: string;
  fromName: string;
  toPeerId?: string;
  type: SignalingPayloadType;
  payload: unknown;
}): SignalingMessage {
  const now = Date.now();
  pruneStaleState(now);
  const room = getOrCreateRoom(input.roomId);
  const sender = room.peers.get(input.fromPeerId);
  if (sender) sender.lastSeenAt = now;

  const message: SignalingMessage = {
    id: `SIG-${crypto.randomUUID().slice(0, 8)}`,
    roomId: input.roomId,
    fromPeerId: input.fromPeerId,
    fromName: input.fromName,
    toPeerId: input.toPeerId,
    type: input.type,
    payload: input.payload,
    createdAt: now,
  };
  room.messages.push(message);
  if (room.messages.length > MAX_ROOM_MESSAGES) {
    room.messages = room.messages.slice(-MAX_ROOM_MESSAGES);
  }
  room.updatedAt = now;
  return message;
}

export function pollSignalingRoom(input: {
  roomId: string;
  peerId: string;
  sinceTimestamp: number;
}): { peers: RoomPeer[]; messages: SignalingMessage[]; serverTime: number } {
  const now = Date.now();
  pruneStaleState(now);
  const room = rooms.get(input.roomId);
  if (!room) {
    return { peers: [], messages: [], serverTime: now };
  }
  const peer = room.peers.get(input.peerId);
  if (peer) {
    peer.lastSeenAt = now;
    room.updatedAt = now;
  }

  const messages = room.messages.filter(
    (m) =>
      m.createdAt > input.sinceTimestamp &&
      m.fromPeerId !== input.peerId &&
      (!m.toPeerId || m.toPeerId === input.peerId)
  );
  return {
    peers: Array.from(room.peers.values()),
    messages,
    serverTime: now,
  };
}

export function leaveSignalingRoom(roomId: string, peerId: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  const departing = room.peers.get(peerId);
  room.peers.delete(peerId);
  if (departing) {
    room.messages.push({
      id: `SIG-${crypto.randomUUID().slice(0, 8)}`,
      roomId,
      fromPeerId: peerId,
      fromName: departing.name,
      type: 'bye',
      payload: null,
      createdAt: Date.now(),
    });
  }
  room.updatedAt = Date.now();
}
