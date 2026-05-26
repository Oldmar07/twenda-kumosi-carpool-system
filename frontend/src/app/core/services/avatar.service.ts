import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AvatarService {
  src(avatar?: string | null): string {
    if (!avatar) return '';
    if (/^(https?:|data:|blob:)/i.test(avatar)) return avatar;
    const apiRoot = environment.apiUrl.replace(/\/api\/v1\/?$/, '');
    return `${apiRoot}/${avatar.replace(/^\/+/, '')}`;
  }

  initials(name?: string | null): string {
    const text = String(name || '').trim();
    if (!text) return '?';
    return text.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  }
}
