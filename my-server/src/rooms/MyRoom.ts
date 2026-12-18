import { Room, Client, CloseCode } from "colyseus";
import { MyRoomState } from "./schema/MyRoomState.js";

type PlayerInfo = {
  sessionId: string;
  joinedAt: number;
};

export class MyRoom extends Room<{ state: MyRoomState }> {
  maxClients = 4;
  state = new MyRoomState();

  // 1. 維護目前在線玩家清單
  private players = new Map<string, PlayerInfo>();

  private getPlayerList(): PlayerInfo[] {
    return Array.from(this.players.values());
  }

  private broadcastLobbyPlayers() {
    this.broadcast("lobby_players", {
      count: this.players.size,
      players: this.getPlayerList(),
    });
  }

  // 2. 在 messages 物件裡補上 ping，避免被 4002 踢掉
  messages = {
    yourMessageType: (client: Client, message: any) => {
      console.log(client.sessionId, "sent a message:", message);
    },
    ping: (client: Client, message: any) => {
      console.log(client.sessionId, "ping:", message);
      client.send("pong", {
        ok: true,
        echo: message,
        count: this.players.size,
      });
    },
  };

  onCreate(options: any) {
    /**
     * Called when a new room is created.
     */
  }

  onJoin(client: Client, options: any) {
    console.log(client.sessionId, "joined!");

    this.players.set(client.sessionId, {
      sessionId: client.sessionId,
      joinedAt: Date.now(),
    });

    // 回傳給剛進來的玩家（含自己的 sessionId 與目前大廳名單）
    client.send("welcome", {
      sessionId: client.sessionId,
      players: this.getPlayerList(),
    });

    // 廣播給房內所有人更新名單
    this.broadcastLobbyPlayers();
  }

  onLeave(client: Client, code: CloseCode) {
    console.log(client.sessionId, "left!", code);

    this.players.delete(client.sessionId);
    this.broadcastLobbyPlayers();
  }

  onDispose() {
    console.log("room", this.roomId, "disposing...");
  }
}