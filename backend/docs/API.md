# 🚗 Twenda Kumosi — Documentação da API REST

**Versão:** 1.0.0 | **Base URL:** `http://localhost:8000/api/v1` | **Formato:** JSON

---

## 📋 Índice

- [Autenticação](#autenticação)
- [Headers Obrigatórios](#headers-obrigatórios)
- [Utilizadores](#utilizadores)
- [Viagens](#viagens)
- [Reservas](#reservas)
- [Avaliações](#avaliações)
- [Notificações](#notificações)
- [Geolocalização](#geolocalização)
- [Admin](#admin)
- [Relatórios](#relatórios)
- [Códigos de Erro](#códigos-de-erro)

---

## 🔑 Autenticação

### POST `/auth/register`
Cria uma nova conta. Envia email de verificação.

**Body:**
```json
{
  "name": "João Silva",
  "email": "joao@exemplo.ao",
  "password": "MinhaS3nh@",
  "password_confirmation": "MinhaS3nh@",
  "role": "passenger",
  "phone": "+244923000000",
  "language": "pt"
}
```
**Resposta 201:**
```json
{
  "success": true,
  "message": "Conta criada com sucesso! Já pode fazer login.",
  "data": { "id": 2, "email": "joao@exemplo.ao" }
}
```

---

### POST `/auth/login`
**Body:**
```json
{ "email": "joao@exemplo.ao", "password": "MinhaS3nh@" }
```
**Resposta 200:**
```json
{
  "success": true,
  "data": {
    "access_token": "eyJ0eXAiOiJKV1Q...",
    "refresh_token": "eyJ0eXAiOiJKV1Q...",
    "token_type": "Bearer",
    "expires_in": 3600,
    "user": {
      "id": 2, "uuid": "...", "name": "João Silva",
      "email": "joao@exemplo.ao", "role": "passenger",
      "avatar": null, "average_rating": 0
    }
  }
}
```

---

### POST `/auth/logout`
Requer `Authorization: Bearer <token>`

---

### POST `/auth/refresh`
```json
{ "refresh_token": "eyJ0eXAiOiJKV1Q..." }
```

---

### POST `/auth/forgot-password`
```json
{ "email": "joao@exemplo.ao" }
```

---

### POST `/auth/reset-password`
```json
{
  "token": "abc123...",
  "password": "NovaS3nh@",
  "password_confirmation": "NovaS3nh@"
}
```

---

## 📡 Headers Obrigatórios

| Header | Valor | Obrigatório |
|--------|-------|-------------|
| `Content-Type` | `application/json` | Sempre |
| `Authorization` | `Bearer <access_token>` | Rotas protegidas |
| `X-Language` | `pt` ou `en` | Opcional (default: `pt`) |

---

## 👤 Utilizadores

### GET `/users/me` 🔒
Retorna o perfil do utilizador autenticado.

### PUT `/users/me` 🔒
Atualiza o perfil.
```json
{
  "name": "João Silva",
  "phone": "+244923000001",
  "bio": "Motorista experiente de Luanda.",
  "gender": "male",
  "language": "pt",
  "theme": "dark",
  "car_model": "Toyota Corolla",
  "car_plate": "LD-12-34-AB",
  "car_color": "Branco",
  "car_year": 2020
}
```

### POST `/users/me/avatar` 🔒
Upload de foto de perfil via `multipart/form-data`.
- Campo: `avatar`
- Tipos: JPG, PNG, WEBP
- Máximo: 5MB

### PUT `/users/me/password` 🔒
```json
{
  "current_password": "MinhaS3nh@",
  "password": "NovaS3nh@2024",
  "password_confirmation": "NovaS3nh@2024"
}
```

### GET `/users/{uuid}` 🔒
Perfil público de outro utilizador.

### DELETE `/users/me` 🔒
```json
{ "password": "MinhaS3nh@" }
```

---

## 🚗 Viagens

### GET `/trips`
Lista viagens disponíveis. Parâmetros de pesquisa:

| Param | Tipo | Descrição |
|-------|------|-----------|
| `origin` | string | Cidade de origem |
| `destination` | string | Cidade de destino |
| `date` | YYYY-MM-DD | Data de partida |
| `min_price` | float | Preço mínimo |
| `max_price` | float | Preço máximo |
| `seats` | int | Vagas mínimas |
| `page` | int | Página (default: 1) |
| `per_page` | int | Por página (default: 15) |

**Resposta 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "uuid": "...",
      "driver_name": "Carlos Motorista",
      "driver_rating": 4.8,
      "car_model": "Toyota Prado",
      "car_color": "Prata",
      "origin_address": "Talatona, Luanda Sul",
      "origin_city": "Luanda",
      "dest_address": "Centro, Benguela",
      "dest_city": "Benguela",
      "departure_date": "2025-01-20",
      "departure_time": "06:00:00",
      "price_per_seat": 2500.00,
      "total_seats": 4,
      "available_seats": 3,
      "distance_km": 412.5,
      "duration_minutes": 300,
      "luggage_allowed": true,
      "pets_allowed": false,
      "status": "scheduled"
    }
  ],
  "meta": {
    "total": 50, "per_page": 15, "current_page": 1,
    "last_page": 4, "from": 1, "to": 15
  }
}
```

---

### POST `/trips` 🔒 (Motorista)
```json
{
  "origin_address": "Talatona, Luanda Sul",
  "origin_city": "Luanda",
  "dest_address": "Largo das Escolas, Benguela",
  "dest_city": "Benguela",
  "departure_date": "2025-01-20",
  "departure_time": "06:00",
  "price_per_seat": 2500,
  "total_seats": 4,
  "description": "Viagem confortável, paragem em Sumbe.",
  "luggage_allowed": true,
  "pets_allowed": false,
  "smoking_allowed": false
}
```

### GET `/trips/{uuid}`
Detalhes de uma viagem.

### PUT `/trips/{uuid}` 🔒 (Motorista/Admin)
Atualiza dados da viagem (mesmos campos do POST).

### DELETE `/trips/{uuid}` 🔒 (Motorista/Admin)

### POST `/trips/{uuid}/cancel` 🔒 (Motorista/Admin)
```json
{ "reason": "Problema mecânico." }
```

### GET `/trips/my` 🔒
Viagens do utilizador. Parâmetros: `status`, `page`, `per_page`.

---

## 📋 Reservas

### GET `/bookings` 🔒
Lista reservas do utilizador autenticado.
Parâmetros: `status`, `page`, `per_page`.

### POST `/bookings` 🔒 (Passageiro)
```json
{
  "trip_uuid": "...",
  "seats": 2,
  "message": "Tenho uma mala grande."
}
```

### GET `/bookings/{uuid}` 🔒

### POST `/bookings/{uuid}/accept` 🔒 (Motorista)

### POST `/bookings/{uuid}/reject` 🔒 (Motorista)

### POST `/bookings/{uuid}/cancel` 🔒
```json
{ "reason": "Mudança de planos." }
```

---

## ⭐ Avaliações

### POST `/ratings` 🔒
Avaliar após viagem concluída.
```json
{
  "trip_uuid": "...",
  "rated_uuid": "...",
  "score": 5,
  "comment": "Excelente motorista, muito pontual!"
}
```

### GET `/ratings/{user_uuid}`
Avaliações recebidas por um utilizador.

---

## 🔔 Notificações

### GET `/notifications` 🔒
Parâmetros: `unread=1`, `page`, `per_page`.

### PUT `/notifications/{id}` 🔒
Marca notificação como lida.

### PUT `/notifications/read-all` 🔒
Marca todas como lidas.

### DELETE `/notifications/{id}` 🔒

---

## 🗺️ Geolocalização

### GET `/geo/search?q=Luanda&limit=5`
Autocomplete de endereços via Nominatim/OpenStreetMap.

```json
{
  "success": true,
  "data": [
    {
      "display_name": "Luanda, Angola",
      "lat": -8.8368,
      "lng": 13.2343,
      "type": "city"
    }
  ]
}
```

### GET `/geo/reverse?lat=-8.84&lng=13.23`
Geocodificação inversa.

### GET `/geo/route?olat=-8.84&olng=13.23&dlat=-12.37&dlng=13.55`
Calcula distância e duração entre dois pontos.
```json
{
  "success": true,
  "data": { "distance_km": 412.5, "duration_minutes": 295 }
}
```

---

## 🛡️ Admin

> Todas as rotas admin requerem `role: admin`.

### GET `/admin/dashboard` 🔒👑
Dashboard completo com estatísticas, gráficos e top utilizadores.

### GET `/admin/users` 🔒👑
Parâmetros: `role`, `search`, `blocked`, `page`, `per_page`.

### PUT `/admin/users/{uuid}/block` 🔒👑
```json
{ "reason": "Violação dos termos de serviço." }
```

### PUT `/admin/users/{uuid}/unblock` 🔒👑

### DELETE `/admin/users/{uuid}` 🔒👑

### GET `/admin/trips` 🔒👑
Parâmetros: `status`, `origin`, `dest`, `page`, `per_page`.

### DELETE `/admin/trips/{uuid}` 🔒👑

### GET `/admin/logs` 🔒👑
Parâmetros: `search`, `action`, `page`, `per_page`.

---

## 📊 Relatórios

### GET `/reports/csv?type=trips&from=2025-01-01&to=2025-01-31` 🔒👑
Exporta relatório em CSV.
- `type`: `trips`, `users`, `bookings`

### GET `/reports/pdf?type=trips&from=2025-01-01&to=2025-01-31` 🔒👑
Exporta relatório em PDF (requer `dompdf/dompdf`).

---

## ❌ Códigos de Erro

| Código | Significado |
|--------|-------------|
| `200` | OK |
| `201` | Criado |
| `400` | Pedido inválido |
| `401` | Não autenticado |
| `403` | Sem permissão |
| `404` | Não encontrado |
| `422` | Erro de validação |
| `429` | Muitas tentativas |
| `500` | Erro interno |

**Formato de erro:**
```json
{
  "success": false,
  "error": "Mensagem de erro.",
  "errors": {
    "email": "O campo email é obrigatório.",
    "password": "O campo password deve ter pelo menos 8 caracteres."
  }
}
```

---

## 🔐 Fluxo de Autenticação

```
1. POST /auth/register  → Cria conta ativa
2. POST /auth/login  → Obtém access_token + refresh_token
3. Requisições com: Authorization: Bearer <access_token>
4. POST /auth/refresh  → Renova tokens
5. POST /auth/logout  → Invalida sessão
```

---

*Twenda Kumosi © 2025 · Angola · Sistema de Caronas*
