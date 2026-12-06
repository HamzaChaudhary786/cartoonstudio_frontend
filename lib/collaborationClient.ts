import { getWsBaseUrl } from "@/lib/api";
import {
  Collaborator,
  CollaboratorRole,
  SceneLock,
  ReviewComment,
  CollaborationRoomState
} from "@/types/studio";

export interface CollaborationClientConfig {
  projectId: string;
  userId: string;
  userName: string;
  userRole: CollaboratorRole;
  avatarColor?: string;
  onRoomState?: (state: CollaborationRoomState) => void;
  onUserJoined?: (user: Collaborator) => void;
  onUserLeft?: (userId: string, releasedSceneIndices: number[]) => void;
  onSceneLocked?: (lock: SceneLock) => void;
  onSceneUnlocked?: (sceneIndex: number, releasedBy: string) => void;
  onCommentAdded?: (comment: ReviewComment) => void;
  onStatusChange?: (status: "connected" | "connecting" | "disconnected") => void;
}

export class CollaborationClient {
  private socket: WebSocket | null = null;
  private config: CollaborationClientConfig;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private reconnectDelay = 1000;
  private isExplicitlyClosed = false;

  constructor(config: CollaborationClientConfig) {
    this.config = config;
  }

  public get userId(): string {
    return this.config.userId;
  }

  public get userName(): string {
    return this.config.userName;
  }

  public get userRole(): CollaboratorRole {
    return this.config.userRole;
  }

  public connect() {
    this.isExplicitlyClosed = false;
    this.config.onStatusChange?.("connecting");

    const wsUrl = `${getWsBaseUrl()}/ws/collaborate/${encodeURIComponent(this.config.projectId)}`;

    try {
      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        this.reconnectDelay = 1000;
        this.config.onStatusChange?.("connected");

        // Send initial join payload
        this.send({
          type: "join",
          payload: {
            user_id: this.config.userId,
            name: this.config.userName,
            role: this.config.userRole,
            avatar_color: this.config.avatarColor || "#4F46E5",
          },
        });

        // Start periodic heartbeat
        this.startHeartbeat();
      };

      this.socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          this.handleMessage(msg);
        } catch (e) {
          console.error("[CollaborationClient] Error parsing message:", e);
        }
      };

      this.socket.onclose = () => {
        this.stopHeartbeat();
        this.config.onStatusChange?.("disconnected");
        if (!this.isExplicitlyClosed) {
          this.scheduleReconnect();
        }
      };

      this.socket.onerror = () => {
        this.socket?.close();
      };
    } catch (e) {
      this.config.onStatusChange?.("disconnected");
      this.scheduleReconnect();
    }
  }

  private handleMessage(msg: { type: string; payload?: any }) {
    switch (msg.type) {
      case "room_state":
        if (msg.payload) {
          this.config.onRoomState?.(msg.payload as CollaborationRoomState);
        }
        break;
      case "user_joined":
        if (msg.payload?.collaborator) {
          this.config.onUserJoined?.(msg.payload.collaborator as Collaborator);
        }
        break;
      case "user_left":
        if (msg.payload?.user_id) {
          this.config.onUserLeft?.(
            msg.payload.user_id,
            msg.payload.released_scene_indices || []
          );
        }
        break;
      case "scene_locked":
        if (msg.payload?.lock) {
          this.config.onSceneLocked?.(msg.payload.lock as SceneLock);
        }
        break;
      case "scene_unlocked":
        if (msg.payload?.scene_index !== undefined) {
          this.config.onSceneUnlocked?.(
            msg.payload.scene_index,
            msg.payload.released_by || ""
          );
        }
        break;
      case "comment_added":
        if (msg.payload?.comment) {
          this.config.onCommentAdded?.(msg.payload.comment as ReviewComment);
        }
        break;
      case "heartbeat_ack":
        break;
      default:
        break;
    }
  }

  public claimLock(sceneIndex: number) {
    this.send({
      type: "claim_lock",
      payload: { scene_index: sceneIndex },
    });
  }

  public releaseLock(sceneIndex: number) {
    this.send({
      type: "release_lock",
      payload: { scene_index: sceneIndex },
    });
  }

  public addComment(comment: Partial<ReviewComment>) {
    this.send({
      type: "add_comment",
      payload: {
        ...comment,
        user_id: this.config.userId,
        user_name: this.config.userName,
        role: this.config.userRole,
      },
    });
  }

  public disconnect() {
    this.isExplicitlyClosed = true;
    this.stopHeartbeat();
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.config.onStatusChange?.("disconnected");
  }

  private send(data: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    }
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      this.send({ type: "heartbeat" });
    }, 25000);
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) return;
    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = null;
      this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, 15000);
      this.connect();
    }, this.reconnectDelay);
  }
}
