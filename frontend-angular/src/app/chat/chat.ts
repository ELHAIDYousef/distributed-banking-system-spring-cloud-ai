import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MarkdownComponent } from 'ngx-markdown';
import { ChatMessage } from '../models/chat-message.model';
import { ChatService } from '../services/chat.service';

@Component({
  selector: 'app-chat',
  imports: [FormsModule, MarkdownComponent],
  template: `
    <h2 class="mb-3"><i class="bi bi-robot me-2"></i>AI Chat</h2>
    <p class="text-muted small">Conversation {{ chat.conversationId }}</p>

    <div class="border rounded p-3 mb-3 bg-light" style="min-height: 300px; max-height: 60vh; overflow-y: auto">
      @for (m of messages(); track $index) {
        <div class="mb-3" [class.text-end]="m.role === 'user'">
          <div class="d-inline-block rounded px-3 py-2 text-start"
               [class.bg-primary]="m.role === 'user'" [class.text-white]="m.role === 'user'"
               [class.bg-white]="m.role === 'assistant'" [class.border]="m.role === 'assistant'">
            @if (m.role === 'user') {
              {{ m.content }}
            } @else {
              <markdown [data]="m.content" />
            }
          </div>
        </div>
      } @empty {
        <p class="text-muted mb-0">Ask a question about the customers or the accounts.</p>
      }
    </div>

    @if (error()) {
      <div class="alert alert-danger">{{ error() }}</div>
    }

    <form class="input-group" (ngSubmit)="send()">
      <input class="form-control" name="question" placeholder="Your question..." [(ngModel)]="question" [disabled]="loading()">
      <button class="btn btn-primary" type="submit" [disabled]="loading() || !question.trim()">
        <i class="bi bi-send"></i> Send
      </button>
    </form>
  `
})
export class Chat {
  chat = inject(ChatService);

  messages = signal<ChatMessage[]>([]);
  loading = signal(false);
  error = signal('');
  question = '';

  async send() {
    const query = this.question.trim();
    if (!query) return;
    this.question = '';
    this.error.set('');
    this.loading.set(true);
    this.messages.update(list => [...list, { role: 'user', content: query }, { role: 'assistant', content: '' }]);
    try {
      await this.chat.stream(query, chunk => this.appendToAnswer(chunk));
    } catch {
      this.error.set('The assistant is not reachable. Is the gateway running?');
    } finally {
      this.loading.set(false);
    }
  }

  private appendToAnswer(chunk: string) {
    this.messages.update(list => {
      const copy = [...list];
      const last = copy[copy.length - 1];
      copy[copy.length - 1] = { ...last, content: last.content + chunk };
      return copy;
    });
  }
}
