import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ChatConversation, ChatMessage } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ChatService } from '../../core/services/chat.service';
import { AvatarService } from '../../core/services/avatar.service';
import { GeoService } from '../../core/services/geo.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Conversas" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner chat-page">
          <aside class="chat-list card">
            <div class="chat-list__header">
              <h1>Conversas</h1>
              <span class="badge badge--primary">{{ conversations().length }}</span>
            </div>
            @if (loadingConversations()) {
              @for (i of [1,2,3]; track i) { <div class="conversation-skeleton skeleton skeleton--rounded"></div> }
            } @else if (conversations().length === 0) {
              <div class="empty-chat">As conversas aparecem depois de uma reserva aceite.</div>
            } @else {
              @for (conversation of conversations(); track conversation.uuid) {
                <button class="conversation-item" [class.active]="selected()?.uuid === conversation.uuid" (click)="open(conversation)">
                  <div class="avatar avatar--sm">
                    @if (otherAvatar(conversation)) {
                      <img [src]="otherAvatar(conversation)" [alt]="otherName(conversation)">
                    } @else {
                      {{ avatar.initials(otherName(conversation)) }}
                    }
                  </div>
                  <div>
                    <strong>{{ otherName(conversation) }}</strong>
                    <span>{{ routeLabel(conversation) }}</span>
                    <small>{{ conversation.last_message || 'Conversa pronta para iniciar' }}</small>
                  </div>
                </button>
              }
            }
          </aside>

          <section class="chat-panel card">
            @if (!selected()) {
              <div class="empty-state">
                <div class="empty-state__icon">TK</div>
                <div class="empty-state__title">Selecione uma conversa</div>
                <div class="empty-state__message">Fale com o motorista ou passageiro sobre ponto de encontro, atraso ou detalhes da viagem.</div>
              </div>
            } @else {
              <header class="chat-panel__header">
                <div class="avatar avatar--md">
                  @if (otherAvatar(selected()!)) {
                    <img [src]="otherAvatar(selected()!)" [alt]="otherName(selected()!)">
                  } @else {
                    {{ avatar.initials(otherName(selected()!)) }}
                  }
                </div>
                <div>
                  <strong>{{ otherName(selected()!) }}</strong>
                  <span>{{ routeLabel(selected()!) }}</span>
                </div>
              </header>

              <div class="messages" #messageList>
                @if (loadingMessages()) {
                  <div class="message-loading">A carregar mensagens...</div>
                } @else {
                  @for (message of messages(); track message.uuid || message.id) {
                    <article class="message" [class.mine]="message.sender_id === currentUserId()">
                      <div class="message__bubble">
                        @if (message.type === 'location' && message.latitude && message.longitude) {
                          <a class="location-message" [href]="mapsUrl(message)" target="_blank" rel="noreferrer">Ver localizacao partilhada</a>
                        } @else {
                          {{ messageText(message) }}
                        }
                      </div>
                      <time>{{ message.created_at | date:'dd/MM HH:mm' }}</time>
                    </article>
                  }
                }
              </div>

              <form class="composer" (ngSubmit)="send()">
                <button type="button" class="btn btn--secondary btn--icon" title="Partilhar localizacao" (click)="sendLocation()">⌖</button>
                <input class="form-input" name="message" [(ngModel)]="draft" placeholder="Escreva a sua mensagem">
                <button class="btn btn--primary" [disabled]="sending() || !draft.trim()">Enviar</button>
              </form>
            }
          </section>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .chat-page { display:grid; grid-template-columns:340px minmax(0,1fr); gap:var(--space-5); min-height:calc(100vh - var(--navbar-height) - 48px); }
    .chat-list, .chat-panel { overflow:hidden; border-radius:var(--radius-xl); }
    .chat-list { display:flex; flex-direction:column; min-height:640px; }
    .chat-list__header { display:flex; align-items:center; justify-content:space-between; padding:var(--space-5); border-bottom:1px solid var(--border-default); }
    .chat-list__header h1 { font-size:1.25rem; margin:0; }
    .conversation-item { display:flex; gap:var(--space-3); width:100%; padding:var(--space-4); border:0; border-bottom:1px solid var(--border-default); background:transparent; color:var(--text-primary); text-align:left; cursor:pointer; }
    .conversation-item:hover, .conversation-item.active { background:var(--bg-input); }
    .conversation-item div:last-child { display:grid; gap:2px; min-width:0; }
    .conversation-item strong, .conversation-item span, .conversation-item small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .conversation-item span, .conversation-item small, .empty-chat { color:var(--text-muted); font-size:.82rem; }
    .empty-chat { padding:var(--space-5); }
    .conversation-skeleton { height:72px; margin:var(--space-3); }
    .chat-panel { display:grid; grid-template-rows:auto 1fr auto; min-height:640px; background:var(--bg-card); border:1px solid var(--border-default); }
    .chat-panel__header { display:flex; align-items:center; gap:var(--space-3); padding:var(--space-5); border-bottom:1px solid var(--border-default); }
    .chat-panel__header .avatar { width:44px; height:44px; }
    .chat-panel__header strong { display:block; }
    .chat-panel__header span { color:var(--text-muted); font-size:.86rem; }
    .messages { display:flex; flex-direction:column; gap:var(--space-3); padding:var(--space-5); overflow-y:auto; background:linear-gradient(180deg, var(--bg-surface), var(--bg-card)); }
    .message { display:grid; gap:4px; max-width:68%; align-self:flex-start; }
    .message.mine { align-self:flex-end; }
    .message__bubble { padding:var(--space-3) var(--space-4); border-radius:18px 18px 18px 6px; background:var(--bg-input); border:1px solid var(--border-default); color:var(--text-primary); }
    .message.mine .message__bubble { background:var(--brand-primary); color:#111; border-color:var(--brand-primary); border-radius:18px 18px 6px 18px; }
    .message.mine .message__bubble, .message.mine .message__bubble a { color:#111; }
    .message__bubble a { color:var(--brand-secondary); }
    .location-message { display:inline-block; transition:transform var(--transition-fast), opacity var(--transition-fast); }
    .location-message:hover { transform:translateY(-1px); opacity:.85; }
    .location-message:active { transform:scale(.96); opacity:.75; }
    .message time { color:var(--text-muted); font-size:.72rem; padding:0 var(--space-2); }
    .message.mine time { text-align:right; }
    .message-loading { color:var(--text-muted); text-align:center; padding:var(--space-6); }
    .composer { display:grid; grid-template-columns:auto 1fr auto; gap:var(--space-3); padding:var(--space-4); border-top:1px solid var(--border-default); }
    .btn--icon { width:44px; padding:0; font-size:1.2rem; }
    @media (max-width:900px) { .chat-page { grid-template-columns:1fr; } .chat-list, .chat-panel { min-height:auto; } .chat-panel { min-height:560px; } }
  `]
})
export class ChatComponent implements OnInit, OnDestroy {
  theme = inject(ThemeService);
  private api = inject(ChatService);
  private auth = inject(AuthService);
  private geo = inject(GeoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  avatar = inject(AvatarService);

  conversations = signal<ChatConversation[]>([]);
  selected = signal<ChatConversation | null>(null);
  messages = signal<ChatMessage[]>([]);
  loadingConversations = signal(true);
  loadingMessages = signal(false);
  sending = signal(false);
  currentUserId = computed(() => Number(this.auth.currentUser()?.id || 0));
  draft = '';
  private poller: any;

  ngOnInit(): void {
    this.loadConversations();
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) this.loadConversation(id);
    });
    this.route.queryParamMap.subscribe(params => {
      const bookingId = params.get('booking');
      if (bookingId) this.loadConversationByBooking(bookingId);
    });
    this.poller = setInterval(() => {
      const selected = this.selected();
      if (selected) this.loadConversation(selected.uuid, true);
    }, 8000);
  }

  ngOnDestroy(): void {
    if (this.poller) clearInterval(this.poller);
  }

  open(conversation: ChatConversation): void {
    this.router.navigate(['/chat', conversation.uuid]);
  }

  send(): void {
    const selected = this.selected();
    const body = this.draft.trim();
    if (!selected || !body) return;
    this.sending.set(true);
    this.api.sendMessage(selected.uuid, body).subscribe({
      next: message => {
        this.messages.update(items => [...items, message]);
        this.draft = '';
        this.sending.set(false);
        this.loadConversations();
      },
      error: err => {
        this.sending.set(false);
        this.toast.error('Mensagem nao enviada', err.error?.error || err.error?.message || 'Tente novamente.');
      }
    });
  }

  sendLocation(): void {
    const selected = this.selected();
    if (!selected) return;
    this.geo.currentPosition().then(position => {
      this.api.sendLocation(selected.uuid, position.lat, position.lng).subscribe({
        next: message => this.messages.update(items => [...items, message]),
        error: () => this.toast.error('Erro', 'Nao foi possivel partilhar a localizacao.')
      });
    }).catch(() => this.toast.error('Sem permissao', 'Ative a localizacao do navegador.'));
  }

  otherName(conversation: ChatConversation): string {
    const userId = this.currentUserId();
    return userId === conversation.driver_id
      ? conversation.passenger?.name || 'Passageiro'
      : conversation.driver?.name || 'Motorista';
  }

  otherAvatar(conversation: ChatConversation): string {
    const userId = this.currentUserId();
    const avatar = userId === conversation.driver_id
      ? conversation.passenger?.avatar
      : conversation.driver?.avatar;
    return this.avatar.src(avatar);
  }

  routeLabel(conversation: ChatConversation): string {
    return `${conversation.trip?.origin || 'Origem'} -> ${conversation.trip?.destination || 'Destino'}`;
  }

  mapsUrl(message: ChatMessage): string {
    return `https://www.openstreetmap.org/?mlat=${message.latitude}&mlon=${message.longitude}#map=16/${message.latitude}/${message.longitude}`;
  }

  messageText(message: ChatMessage): string {
    const body = (message.body || '').trim();
    if (body) return body;
    if (message.type === 'location') return 'Localizacao partilhada';
    if (message.type === 'trip_status') return 'Atualizacao da viagem';
    return 'Mensagem sem conteudo';
  }

  private loadConversations(): void {
    this.api.conversations().subscribe({
      next: conversations => { this.conversations.set(conversations); this.loadingConversations.set(false); },
      error: () => { this.conversations.set([]); this.loadingConversations.set(false); }
    });
  }

  private loadConversation(id: string, silent = false): void {
    if (!silent) this.loadingMessages.set(true);
    this.api.conversation(id).subscribe({
      next: detail => {
        this.selected.set(detail.conversation);
        this.messages.set(detail.messages);
        this.loadingMessages.set(false);
      },
      error: () => {
        this.loadingMessages.set(false);
        if (!silent) this.toast.error('Erro', 'Nao foi possivel abrir a conversa.');
      }
    });
  }

  private loadConversationByBooking(bookingId: string): void {
    this.loadingMessages.set(true);
    this.api.conversationByBooking(bookingId).subscribe({
      next: detail => {
        this.selected.set(detail.conversation);
        this.messages.set(detail.messages);
        this.loadingMessages.set(false);
      },
      error: () => {
        this.loadingMessages.set(false);
        this.toast.error('Conversa indisponivel', 'O chat fica disponivel quando a reserva for aceite.');
      }
    });
  }
}
