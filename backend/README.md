# 🚗 Twenda Kumosi — Guia de Instalação

## Requisitos

| Tecnologia | Versão Mínima |
|-----------|---------------|
| PHP       | 8.1+          |
| MySQL     | 5.7+ / MariaDB 10.4+ |
| Apache / Nginx | Qualquer |
| Composer  | 2.x           |
| cURL      | Habilitado    |
| fileinfo  | Habilitado    |

---

## 🚀 Instalação Passo a Passo

### 1. Clonar / Copiar o projeto
```bash
cp -r twenda-kumosi/ /var/www/html/twenda-kumosi/
cd /var/www/html/twenda-kumosi/
```

### 2. Instalar dependências
```bash
composer install
```

### 3. Configurar variáveis de ambiente
```bash
cp .env.example .env
nano .env
```
Preencha todas as variáveis, especialmente:
- `DB_*` — credenciais do banco de dados
- `JWT_SECRET` — chave aleatória forte (mínimo 32 chars)
- `MAIL_*` — credenciais SMTP
- `FRONTEND_URL` — URL do frontend para links de confirmação de email

### 4. Criar o banco de dados
```bash
mysql -u root -p < database.sql
```
Ou via phpMyAdmin: importe o ficheiro `database.sql`.

### 5. Permissões de pastas
```bash
chmod -R 755 /var/www/html/twenda-kumosi/
chmod -R 777 uploads/ logs/
```

### 6. Configurar Apache VirtualHost
```apache
<VirtualHost *:80>
    ServerName api.twenda.ao
    DocumentRoot /var/www/html/twenda-kumosi

    <Directory /var/www/html/twenda-kumosi>
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/twenda_error.log
    CustomLog ${APACHE_LOG_DIR}/twenda_access.log combined
</VirtualHost>
```
```bash
a2ensite twenda.conf
a2enmod rewrite
systemctl restart apache2
```

### 7. Configurar Nginx (alternativa)
```nginx
server {
    listen 80;
    server_name api.twenda.ao;
    root /var/www/html/twenda-kumosi;
    index index.php;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/var/run/php/php8.1-fpm.sock;
    }

    location ~* \.(jpg|jpeg|png|webp)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Bloqueia acesso a ficheiros sensíveis
    location ~ /\.(env|git|htaccess) {
        deny all;
    }
    location ~ /(config|logs|vendor)/ {
        deny all;
    }
}
```

### 8. Servidor de desenvolvimento (PHP built-in)
```bash
cd backend
php -S localhost:8000 -t .
```
API disponível em: `http://localhost:8000/api/v1`

Em outro terminal, teste:
```bash
curl http://localhost:8000/api/v1/health
```

---

## ✉️ Configuração de Email

### Email com PHPMailer (confirmacao e recuperacao)
```env
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=587
MAIL_USERNAME=seu_user_mailtrap
MAIL_PASSWORD=sua_senha_mailtrap
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=noreply@twenda.ao
MAIL_FROM_NAME="Twenda Kumosi"
MAIL_REPLY_TO=suporte@twenda.ao
FRONTEND_URL=http://localhost:4200
```

Instale as dependencias do backend com `composer install` para usar PHPMailer. Sem `MAIL_USERNAME` e `MAIL_PASSWORD`, o backend nao envia email real e grava o link de desenvolvimento em `logs/YYYY-MM-DD.log`.

Fluxo preparado:
- Ao registar, o utilizador fica com `email_verified = 0` e recebe `/auth/confirm-email?token=...`.
- Antes de confirmar o email, o login e bloqueado.
- Em "Esqueceu a palavra-passe?", o backend envia `/auth/reset-password?token=...`.
- Tokens de email expiram em 24 horas; tokens de recuperacao expiram em 2 horas.

### Gmail (produção)
1. Ative "Acesso a apps menos seguros" ou use uma **App Password**
2. Em conta Google → Segurança → Senhas de app
```env
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=seu@gmail.com
MAIL_PASSWORD=xxxx_xxxx_xxxx_xxxx  # App Password gerada
MAIL_ENCRYPTION=tls
```

---

## 🔐 Credenciais do Admin Padrão

```
Email:  admin@twenda.ao
Senha:  

```
⚠️ **Altere imediatamente após a instalação!**

---

## 🧪 Testar a API

### Health check
```bash
curl http://localhost:8000/api/v1/health
# {"status":"ok","app":"Twenda Kumosi","version":"1.0.0"}
```

### Registar utilizador
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Carlos Motorista",
    "email": "carlos@teste.ao",
    "password": "Senha@123",
    "password_confirmation": "Senha@123",
    "role": "driver"
  }'
```

### Login
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@twenda.ao","password":"Admin@2024"}'
```

### Dashboard Admin
```bash
curl http://localhost:8000/api/v1/admin/dashboard \
  -H "Authorization: Bearer SEU_TOKEN"
```

---

## 🌍 Idiomas
Envie o header `X-Language: en` para respostas em inglês.
Suportados: `pt` (padrão), `en`.

---

## 📂 Estrutura do Projeto

```
twenda-kumosi/
├── config/           # Configurações (BD, email, app)
├── controllers/      # Controladores HTTP
├── services/         # Lógica de negócio
├── repositories/     # Acesso à base de dados
├── middlewares/      # Auth, Roles, Rate Limit, Idioma
├── helpers/          # JWT, Validator, Logger, etc.
├── routes/           # Roteador principal
├── lang/             # Strings pt/en
├── templates/email/  # Templates HTML de email
├── uploads/avatars/  # Fotos de perfil
├── logs/             # Logs diários
├── exports/          # Relatórios temporários
├── docs/             # Documentação API
├── index.php         # Ponto de entrada
├── database.sql      # Schema MySQL
├── composer.json     # Dependências
├── .env.example      # Variáveis de ambiente
└── .htaccess         # Config Apache
```

---

## 🛡️ Segurança Implementada

- ✅ Prepared Statements (proteção SQL Injection)
- ✅ `htmlspecialchars` em todas as saídas (XSS)
- ✅ JWT HS256 com expiração
- ✅ Refresh tokens com hash SHA-256
- ✅ Tokens de verificação com hash SHA-256
- ✅ Rate limiting por IP
- ✅ Validação de tipo MIME real (uploads)
- ✅ Bloqueio de emails temporários
- ✅ Headers de segurança HTTP
- ✅ Soft delete para preservar integridade referencial
- ✅ Logs de atividade completos

---

*Twenda Kumosi © 2026 · Sistema de Caronas · Angola*
