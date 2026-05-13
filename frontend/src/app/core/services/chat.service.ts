import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatConversation, ChatMessage } from '../models';

interface ChatDetail {
  conversation: ChatConversation;
  messages: ChatMessage[];
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  conversations(): Observable<ChatConversation[]> {
    return this.http.get<{ data: ChatConversation[] } | ChatConversation[]>(`${this.API}/chat`).pipe(
      map(res => this.unwrap<ChatConversation[]>(res))
    );
  }

  conversation(id: string | number): Observable<ChatDetail> {
    return this.http.get<{ data: ChatDetail } | ChatDetail>(`${this.API}/chat/${id}`).pipe(
      map(res => this.unwrap<ChatDetail>(res))
    );
  }

  conversationByBooking(bookingId: string | number): Observable<ChatDetail> {
    return this.http.get<{ data: ChatDetail } | ChatDetail>(`${this.API}/chat/booking/${bookingId}`).pipe(
      map(res => this.unwrap<ChatDetail>(res))
    );
  }

  sendMessage(conversationId: string | number, body: string): Observable<ChatMessage> {
    return this.http.post<{ data: ChatMessage } | ChatMessage>(`${this.API}/chat/${conversationId}/messages`, { type: 'text', body }).pipe(
      map(res => this.unwrap<ChatMessage>(res))
    );
  }

  sendLocation(conversationId: string | number, latitude: number, longitude: number): Observable<ChatMessage> {
    return this.http.post<{ data: ChatMessage } | ChatMessage>(`${this.API}/chat/${conversationId}/messages`, {
      type: 'location',
      body: 'Localizacao partilhada',
      latitude,
      longitude
    }).pipe(map(res => this.unwrap<ChatMessage>(res)));
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }
}
