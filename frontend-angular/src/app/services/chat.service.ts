import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private auth = inject(AuthService);
  readonly conversationId = this.loadConversationId();

  private loadConversationId(): string {
    const key = 'ebank-conversation-id';
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(key, id);
    }
    return id;
  }

  async stream(query: string, onChunk: (chunk: string) => void): Promise<void> {
    const params = new URLSearchParams({ query, conversationId: this.conversationId });
    const response = await fetch(`${environment.apiUrl}/chatStream?${params}`, {
      headers: { Accept: 'text/event-stream', Authorization: `Bearer ${this.auth.accessToken}` }
    });
    if (!response.ok || !response.body) {
      throw new Error(`Chat request failed (${response.status})`);
    }
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value.replace(/\r\n/g, '\n');
      let end: number;
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const event = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const data = event
          .split('\n')
          .filter(line => line.startsWith('data:'))
          .map(line => line.slice(5))
          .join('\n');
        if (data) onChunk(data);
      }
    }
  }
}
