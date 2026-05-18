import { Injectable, NgZone, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Injectable({ providedIn: 'root' })
export class LegacyTranslationService {
  private translate = inject(TranslateService);
  private zone = inject(NgZone);
  private observer?: MutationObserver;
  private readonly originals = new WeakMap<Node, string>();
  private readonly attrOriginals = new WeakMap<Element, Map<string, string>>();

  private readonly ptToEn: Record<string, string> = {
    'Inicio': 'Home',
    'Início': 'Home',
    'Principal': 'Main',
    'Passageiro': 'Passenger',
    'Motorista': 'Driver',
    'Administração': 'Administration',
    'Pesquisar': 'Search',
    'Reservas': 'Bookings',
    'Chat': 'Chat',
    'Histórico': 'History',
    'Historico': 'History',
    'Avaliações': 'Ratings',
    'Avaliacoes': 'Ratings',
    'Sair': 'Sign out',
    'Nova Viagem': 'New Trip',
    'Ganhos': 'Earnings',
    'Utilizadores': 'Users',
    'Viagens': 'Trips',
    'Logs do Sistema': 'System Logs',
    'Perfil': 'Profile',
    'Editar perfil': 'Edit profile',
    'Ver perfil': 'View profile',
    'Encontrar viagem': 'Find trip',
    'Avaliação': 'Rating',
    'Avaliacao': 'Rating',
    'Estado': 'Status',
    'Na plataforma': 'On platform',
    'Detalhes': 'Details',
    'Email': 'Email',
    'Telefone': 'Phone',
    'Tipo': 'Type',
    'Dados da dashboard': 'Dashboard data',
    'A carregar': 'Loading',
    'Total de reservas': 'Total bookings',
    'Viagens realizadas': 'Completed trips',
    'Viagens pendentes': 'Pending trips',
    'Viagens canceladas': 'Cancelled trips',
    'Gastos do mes': 'Monthly spend',
    'Gastos totais': 'Total spend',
    'Avaliacoes feitas': 'Ratings given',
    'Motoristas favoritos': 'Favorite drivers',
    'Minhas reservas': 'My bookings',
    'Acompanhe confirmacoes, cancelamentos e viagens futuras.': 'Track confirmations, cancellations, and upcoming trips.',
    'Todas': 'All',
    'Pendentes': 'Pending',
    'Confirmadas': 'Confirmed',
    'Concluidas': 'Completed',
    'Confirmada': 'Confirmed',
    'Pendente': 'Pending',
    'Concluida': 'Completed',
    'Cancelada': 'Cancelled',
    'Partida:': 'Departure:',
    'lugar(es)': 'seat(s)',
    'Motorista:': 'Driver:',
    'A confirmar': 'To confirm',
    'Cancelar': 'Cancel',
    'Sem reservas neste filtro': 'No bookings in this filter',
    'Pesquise novas viagens ou altere o estado selecionado.': 'Search for new trips or change the selected status.',
    'Detalhes da viagem': 'Trip details',
    'Reservar viagem': 'Book trip',
    'A reservar...': 'Booking...',
    'Ver motorista': 'View driver',
    'Viagem concluida': 'Trip completed',
    'Viagem cancelada': 'Trip cancelled',
    'Reserva indisponivel': 'Booking unavailable',
    'Data expirada': 'Expired date',
    'Sem lugares': 'No seats',
    'Kz por lugar': 'Kz per seat',
    'Lugares': 'Seats',
    'Km estimados': 'Estimated km',
    'Rota': 'Route',
    'Motorista verificado': 'Verified driver',
    'Viagem não encontrada': 'Trip not found',
    'Viagem nÃ£o encontrada': 'Trip not found',
    'Pesquisar viagens': 'Search trips',
    'Minhas viagens': 'My trips',
    'Historico do motorista': 'Driver history',
    'Historico, viagens ativas e proximas partidas.': 'History, active trips, and upcoming departures.',
    'Nova viagem': 'New trip',
    'Todos os estados': 'All statuses',
    'Agendadas': 'Scheduled',
    'Em curso': 'In progress',
    'Canceladas': 'Cancelled',
    'Partida': 'Departure',
    'Preço': 'Price',
    'PreÃ§o': 'Price',
    'Ações': 'Actions',
    'AÃ§Ãµes': 'Actions',
    'Concluir': 'Complete',
    'Reagendar': 'Reschedule',
    'Reutilizar': 'Reuse',
    'Passageiros': 'Passengers',
    'Criar viagem': 'Create trip',
    'Criar nova viagem': 'Create new trip',
    'Defina rota, horário, lugares e preço com dados reais do mapa.': 'Set route, time, seats, and price using real map data.',
    'Defina rota, horÃ¡rio, lugares e preÃ§o com dados reais do mapa.': 'Set route, time, seats, and price using real map data.',
    'Origem': 'Origin',
    'Destino': 'Destination',
    'Data e hora': 'Date and time',
    'Escolha uma data futura': 'Choose a future date',
    'Lugares disponíveis': 'Available seats',
    'Lugares disponÃ­veis': 'Available seats',
    'Preço por lugar': 'Price per seat',
    'PreÃ§o por lugar': 'Price per seat',
    'Preço inválido': 'Invalid price',
    'PreÃ§o invÃ¡lido': 'Invalid price',
    'Total potencial': 'Potential total',
    'Comodidades': 'Amenities',
    'Ar condicionado': 'Air conditioning',
    'Música': 'Music',
    'MÃºsica': 'Music',
    'Bagagem': 'Luggage',
    'Animais': 'Pets',
    'Fumar proibido': 'No smoking',
    'Reserva': 'Booking',
    'Manual': 'Manual',
    'Automática': 'Automatic',
    'AutomÃ¡tica': 'Automatic',
    'Conversa': 'Conversation',
    'Flexível': 'Flexible',
    'FlexÃ­vel': 'Flexible',
    'Gosto de conversar': 'I like to chat',
    'Viagem tranquila': 'Quiet trip',
    'Pontos de parada': 'Stops',
    'Observações': 'Notes',
    'ObservaÃ§Ãµes': 'Notes',
    'Pré-visualização da rota': 'Route preview',
    'PrÃ©-visualizaÃ§Ã£o da rota': 'Route preview',
    'Distância estimada': 'Estimated distance',
    'DistÃ¢ncia estimada': 'Estimated distance',
    'Tempo estimado': 'Estimated time',
    'Aguardando origem e destino': 'Waiting for origin and destination',
    'Defina a rota': 'Set the route',
    'Publicar viagem': 'Publish trip',
    'A publicar...': 'Publishing...',
    'Pesquisar rota': 'Search route',
    'Pesquisar rota ou motorista': 'Search route or driver',
    'Meu perfil': 'My profile',
    'Notificacoes': 'Notifications',
    'Modo claro': 'Light mode',
    'Modo escuro': 'Dark mode'
  };

  private readonly translatableAttrs = ['placeholder', 'title', 'aria-label'];

  start(): void {
    this.zone.runOutsideAngular(() => {
      this.apply();
      this.observer?.disconnect();
      this.observer = new MutationObserver(() => this.applySoon());
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: this.translatableAttrs
      });
      this.translate.onLangChange.subscribe(() => this.applySoon());
    });
  }

  private applySoon(): void {
    window.setTimeout(() => this.apply(), 0);
  }

  private apply(): void {
    const lang = this.translate.currentLang || 'pt';
    this.walk(document.body, lang);
  }

  private walk(root: Node, lang: string): void {
    if (this.shouldSkip(root)) return;

    if (root.nodeType === Node.TEXT_NODE) {
      this.translateTextNode(root, lang);
      return;
    }

    if (root instanceof Element) {
      this.translateAttributes(root, lang);
    }

    root.childNodes.forEach(child => this.walk(child, lang));
  }

  private translateTextNode(node: Node, lang: string): void {
    const raw = this.originals.get(node) ?? node.textContent ?? '';
    if (!this.originals.has(node)) this.originals.set(node, raw);

    const trimmed = raw.trim();
    if (!trimmed) return;

    const translated = lang === 'en' ? this.ptToEn[trimmed] : undefined;
    node.textContent = translated ? raw.replace(trimmed, translated) : raw;
  }

  private translateAttributes(el: Element, lang: string): void {
    for (const attr of this.translatableAttrs) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      let map = this.attrOriginals.get(el);
      if (!map) {
        map = new Map<string, string>();
        this.attrOriginals.set(el, map);
      }
      if (!map.has(attr)) map.set(attr, value);
      const original = map.get(attr) || value;
      el.setAttribute(attr, lang === 'en' ? (this.ptToEn[original] || original) : original);
    }
  }

  private shouldSkip(node: Node): boolean {
    const el = node instanceof Element ? node : node.parentElement;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    return ['script', 'style', 'svg', 'path', 'canvas'].includes(tag)
      || !!el.closest('[data-no-translate], .leaflet-container');
  }
}
