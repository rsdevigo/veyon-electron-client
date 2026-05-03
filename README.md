# Veyon Client

Cliente **desktop (Electron)** e **web (React + Vite)** para laboratórios e salas de aula que falam com o **Veyon** através da [**Web API REST oficial**](https://docs.veyon.io/en/latest/developer/webapi.html). O monorepo inclui biblioteca TypeScript (`@veyon/api-client`), UI partilhada (`@veyon/ui`) e estado partilhado (`@veyon/shared`).

<!-- Coloque a captura em docs/screenshots/dashboard.png (ou altere o caminho abaixo). -->
![Painel principal do Veyon Client — placeholder](docs/screenshots/dashboard.png)

*Se a imagem não existir no repositório, o GitHub mostrará um ícone de imagem partida até adicionar o ficheiro.*

---

## Índice

1. [Título e descrição](#veyon-client) (esta secção)
2. [Funcionalidades (Web API)](#2-funcionalidades-web-api)
3. [Requisitos](#3-requisitos)
4. [Instalação](#4-instalação)
5. [Configuração](#5-configuração)
6. [Desenvolvimento](#6-rodando-em-desenvolvimento)
7. [Build e distribuição](#7-build)
8. [Estrutura do projeto](#8-estrutura-do-projeto)
9. [Uso da aplicação](#9-uso-da-aplicação)
10. [Segurança](#10-segurança)
11. [Resolução de problemas](#11-troubleshooting)
12. [Contribuição](#12-contribuição)
13. [Licença](#13-licença)

---

## 2. Funcionalidades (Web API)

A Web API do Veyon **não** expõe CRUD de “lista de computadores” nem execução livre de shell no cliente. O que existe é gestão de **sessão HTTP por máquina alvo**, **features** identificadas por UUID, **framebuffer** (imagem do ecrã), e metadados de **utilizador** e **sessão**. Este cliente usa esses recursos para construir dashboard, monitorização, “controlo remoto” (visualização via framebuffer) e ações.

### 2.1. Autenticação e ligação

| Operação | Método HTTP | Caminho (relativo à base `/api/v1`) | Descrição |
|----------|-------------|--------------------------------------|-----------|
| Listar métodos disponíveis para um host | `GET` | `/authentication/{host}` | Resposta com `methods` (UIDs e nomes opcionais). |
| Autenticar e obter sessão API | `POST` | `/authentication/{host}` | Corpo: `method` (UUID) + `credentials`. Resposta: `connection-uid` (ou `connectionUid`) e `validUntil`. |
| Encerrar sessão API | `DELETE` | `/authentication` | Cabeçalho **`Connection-Uid`** com o UID devolvido no `POST`. |

Métodos de autenticação conhecidos pelo cliente (constantes em `@veyon/api-client`):

| Nome | UUID (exemplo da documentação) |
|------|----------------------------------|
| AuthKeys | `0c69b301-81b4-42d6-8fae-128cdd113314` |
| AuthLogon | `63611f7c-b457-42c7-832e-67d0f9281085` |
| AuthLDAP (Veyon ≥ 5) | `6f0a491e-c1c6-4338-8244-f823b0bf8670` |
| AuthSimple (Veyon ≥ 5) | `73430b14-ef69-4c75-a145-ba635d1cc676` |

O servidor pode devolver outros métodos conforme plugins e configuração.

### 2.2. Features (estado e argumentos)

| Operação | Método HTTP | Caminho |
|----------|-------------|---------|
| Listar features | `GET` | `/feature` |
| Ativar / desativar feature | `PUT` | `/feature/{featureUuid}` |
| Ler estado (quando aplicável) | `GET` | `/feature/{featureUuid}` |

UUIDs de features suportados no código (alinhados à documentação):

| Feature | UUID |
|---------|------|
| Bloqueio de ecrã (ScreenLock) | `ccb535a2-1d24-4cc1-a709-8b47d2b2ac79` |
| Bloqueio de dispositivos de entrada | `e4a77879-e544-4fec-bc18-e534f33b934c` |
| Início de sessão de utilizador | `7310707d-3918-460d-a949-65bd152cb958` |
| Terminar sessão de utilizador | `7311d43d-ab53-439e-a03a-8cb25f7ed526` |
| Reinício | `4f7d98f0-395a-4fff-b968-e49b8d0f748c` |
| Desligar | `6f5a27a0-0e2f-496e-afcc-7aae62eede10` |
| Modo demonstração (servidor) | `e4b6e743-1f5b-491d-9364-e091086200f4` |
| Cliente demo ecrã completo | `7b6231bd-eb89-45d3-af32-f70663b2f878` |
| Cliente demo em janela | `ae45c3db-dc2e-4204-ae8b-374cdab8c62c` |
| Iniciar aplicação | `da9ca56a-b2ad-4fff-8f8a-929b2927b442` |
| Abrir sítio Web | `8a11a75d-b3db-48b6-b9cb-f8422ddd5b0c` |
| Mensagem de texto | `e75ae9c8-ac17-4d00-8f0d-019348346208` |

### 2.3. Framebuffer, utilizador e sessão

| Operação | Método HTTP | Caminho | Notas |
|----------|-------------|---------|--------|
| Captura de ecrã (streaming por pedidos) | `GET` | `/framebuffer` | Query: `format`, `compression`, `quality`, `width`, `height`. Resposta binária (ex.: PNG/JPEG). |
| Dados do utilizador na sessão alvo | `GET` | `/user` | |
| Dados da sessão (uptime, host, cliente, etc.) | `GET` | `/session` | |

Todas estas rotas (exceto as de `/authentication` antes da ligação) exigem o cabeçalho **`Connection-Uid`** igual ao devolvido após autenticação bem-sucedida.

### 2.4. Erros

O servidor pode responder com JSON no formato `{"error":{"code":N,"message":"..."}}`. Os códigos `0`–`12` estão descritos na [documentação da Web API](https://docs.veyon.io/en/latest/developer/webapi.html). O pacote `@veyon/api-client` converte isto em `VeyonApiError` tipada.

---

## 3. Requisitos

### 3.1. No seu computador de desenvolvimento

| Ferramenta | Versão / notas |
|------------|------------------|
| **Node.js** | `^20.19.0` **ou** `>=22.12.0` (ver `engines` no `package.json` da raiz). |
| **pnpm** | `>=9.0.0`; o repositório fixa `pnpm@9.15.9` em `packageManager`. Recomendado: [Corepack](https://nodejs.org/api/corepack.html). |
| **Git** | Para clonar o repositório. |
| SO | Windows, macOS ou Linux (para build nativo do Electron e, no desktop, módulo opcional **keytar**). |

Ativar o pnpm via Corepack (exemplo):

```bash
corepack enable
corepack prepare pnpm@9.15.9 --activate
```

### 3.2. Veyon (laboratório ou máquina de testes)

Se nunca usou o **Veyon**, pense assim:

1. **Veyon Master** — aplicação “de professor” ou consola que gere e visualize os computadores clientes. É aqui que normalmente se configura a **Web API** (porta, TLS, utilizadores permitidos).
2. **Veyon Client** (serviço no PC alvo) — agente que corre em cada máquina da sala; aceita ligações do Master e, através da Web API, pedidos autenticados.

Para desenvolver **este** repositório (`veyon-client`), precisa de:

- Pelo menos um **Master** com a **Web API** ativa e acessível na rede (ou `localhost` se o Master e o browser/Electron estiverem na mesma máquina).
- **Clientes Veyon** instalados e emparelhados com o Master conforme a [documentação oficial do Veyon](https://docs.veyon.io/).
- Saber o **URL base da API**, normalmente no formato:
  - `http://<endereço-do-master>:<porta>/api/v1`
  - Exemplo local comum em testes: `http://127.0.0.1:11080/api/v1` (a porta real depende da configuração do Master).

Confirme no Master que o plugin **Web API** está instalado, ativo e com porta/firewall corretos.

---

## 4. Instalação

### 4.1. Clonar o repositório

```bash
git clone https://github.com/SEU_USUARIO/veyon-client.git
cd veyon-client
```

(Substitua o URL pelo do seu fork ou organização.)

### 4.2. Instalar dependências (monorepo)

Na **raiz** do projeto:

```bash
pnpm install
```

Isto instala todas as workspaces (`apps/*`, `packages/*`) e liga dependências internas (`workspace:*`).

### 4.3. Variáveis de ambiente (`.env`)

O projeto **não obriga** um ficheiro `.env` na raiz para arrancar. A URL da API é introduzida na **UI** (página de ligação).

Para a **aplicação web em modo desenvolvimento**, o `apps/web/vite.config.ts` define um **proxy** opcional para evitar CORS:

| Variável | Onde | Valor por omissão | Função |
|----------|------|-------------------|--------|
| `VEYON_PROXY_TARGET` | Ambiente ao correr `pnpm --filter @veyon/web dev` | `http://127.0.0.1:11080` | Destino para o qual o Vite encaminha pedidos que começam por `/api/v1`. |

Exemplo em PowerShell (Windows):

```powershell
cd C:\caminho\para\veyon-client
$env:VEYON_PROXY_TARGET = "http://192.168.1.50:11080"
pnpm --filter @veyon/web dev
```

Exemplo em bash:

```bash
cd ~/src/veyon-client
VEYON_PROXY_TARGET=http://192.168.1.50:11080 pnpm --filter @veyon/web dev
```

Pode criar `apps/web/.env.local` (não versionado) com:

```env
VEYON_PROXY_TARGET=http://127.0.0.1:11080
```

> O Vite carrega ficheiros `.env` por defeito na pasta da app; ajuste o nome conforme a [documentação do Vite](https://vite.dev/guide/env-and-mode.html) se usar modos (`development` / `production`).

---

## 5. Configuração

### 5.1. URL do servidor Veyon (base da API)

Na interface, campo **“URL base da API”**, indique o prefixo completo até **`/api/v1`**, **sem** barra final desnecessária (a app normaliza).

Exemplos válidos:

```text
http://192.168.1.10:11080/api/v1
https://veyon-master.escola.edu/api/v1
```

### 5.2. Host alvo

O campo **“Host alvo”** é o identificador da máquina **no mundo Veyon** (nome DNS, nome NetBIOS ou IP) **tal como o Master a reconhece** — não confundir com o hostname do servidor HTTP se for um proxy.

### 5.3. Autenticação

1. Preencha **URL base** e **Host alvo**.
2. Clique em **“Obter métodos”** — o cliente faz `GET /authentication/{host}`.
3. Escolha o **método** (UUID) e preencha as credenciais pedidas (chave pública/privada, utilizador e palavra-passe, LDAP, etc., conforme o método).
4. **Ligar** — `POST /authentication/{host}`. Em caso de sucesso, o cliente guarda o **`Connection-Uid`** e o instante `validUntil` para renovação/limites.

No **Electron**, pode existir opção de gravar credenciais no cofre do SO (**keytar**). No **browser**, não use armazenamento persistente de segredos: apenas conveniência não sensível (ex.: última URL base em `sessionStorage` na sessão do separador).

### 5.4. Modo “proxy local” na Web (CORS)

Na página de ligação existe o atalho **“Usar proxy local (sem CORS)”**, que define a base da API para **`/api/v1`**. Assim, o browser fala apenas com o **servidor de desenvolvimento Vite** na mesma origem; o Vite reencaminha `/api/v1` para `VEYON_PROXY_TARGET`.

Fluxo mental:

```text
Browser  →  http://localhost:5173/api/v1/...   (mesma origem)
         →  Vite proxy
         →  http://<VEYON_PROXY_TARGET>/api/v1/...
         →  Veyon Master Web API
```

---

## 6. Rodando em desenvolvimento

### 6.1. Desktop (Electron + electron-vite)

Na raiz do repositório:

```bash
pnpm --filter @veyon/desktop dev
```

**O que faz:** compila e serve o **main**, **preload** e **renderer** com **electron-vite** e abre a janela Electron. O renderer usa **`HashRouter`** para funcionar também em empacotamento `file://`.

**Requisito:** na primeira execução após `pnpm install`, se o módulo nativo **keytar** falhar a carregar no seu SO, tente:

```bash
pnpm rebuild keytar --filter @veyon/desktop
```

(Comum quando a versão do Node/Electron não coincide com binários pré-compilados.)

### 6.2. Web (Vite + React)

```bash
pnpm --filter @veyon/web dev
```

**O que faz:** sobe o servidor Vite (porta por omissão **5173**). Abra o URL indicado no terminal (ex.: `http://localhost:5173/`). O renderer usa **`BrowserRouter`**.

**Dica:** com proxy ativo e base `/api/v1`, configure `VEYON_PROXY_TARGET` para o Master real.

### 6.3. Correr todas as workspaces em `dev` em paralelo

```bash
pnpm dev
```

Isto executa `pnpm run dev` em **todas** as packages e apps que o definem (inclui watchers de bibliotecas). Útil para alterar `@veyon/ui` e ver reflexo no desktop/web; é mais pesado do que filtrar uma só app.

### 6.4. Testes e lint (opcional durante desenvolvimento)

```bash
pnpm test
pnpm lint
pnpm typecheck
```

### 6.5. Mobile Android (Tauri 2 + Vite)

App **`@veyon/mobile`**: mesma UI que web/desktop via `@veyon/ui`, com **`HashRouter`** e bridge `window.veyonDesktop` → comandos Rust `secure_storage_*`.

```bash
pnpm mobile:dev
pnpm mobile:android:dev
```

Para laboratórios (HTTP, TLS, `TAURI_DEV_HOST`, rede Android), consulte [apps/mobile/README.md](apps/mobile/README.md).

---

## 7. Build

### 7.1. Build de todas as bibliotecas e apps

```bash
pnpm run build
```

Equivalente a `pnpm -r run build` em todas as workspaces.

### 7.2. Desktop — artefactos por sistema

Os scripts da raiz delegam no pacote `@veyon/desktop`:

| Plataforma | Comando na raiz | Resultado típico |
|------------|-----------------|-------------------|
| Todas (config `electron-builder.yml`) | `pnpm run desktop:dist` | `apps/desktop/release/` |
| Windows (NSIS x64) | `pnpm run desktop:dist:win` | Instalador `.exe` em `apps/desktop/release/` |
| macOS (DMG) | `pnpm run desktop:dist:mac` | `.dmg` em `apps/desktop/release/` |
| Linux (AppImage + deb) | `pnpm run desktop:dist:linux` | `.AppImage` e `.deb` em `apps/desktop/release/` |

Comandos equivalentes **dentro** de `apps/desktop`:

```bash
cd apps/desktop
pnpm run build
pnpm run dist
pnpm run dist:win
pnpm run dist:mac
pnpm run dist:linux
```

O ficheiro `apps/desktop/electron-builder.yml` define `productName: Veyon Client`, `appId: io.veyon.client`, destino `release/`, alvos **NSIS** (Windows), **DMG** (macOS), **AppImage** e **deb** (Linux).

### 7.3. Web — build estático

```bash
pnpm --filter @veyon/web run build
```

Saída: pasta **`apps/web/dist/`** com HTML/JS/CSS prontos para servir por qualquer servidor estático (`nginx`, `Apache`, object storage + CDN, etc.).

Pré-visualização local do build:

```bash
pnpm --filter @veyon/web run preview
```

> **Produção:** ao servir o SPA noutro domínio que o Master Veyon, **CORS** voltará a ser relevante. Use reverso proxy no mesmo domínio, ou configure o Master para CORS conforme política da sua rede.

### 7.4. Mobile Android (Tauri)

```bash
pnpm mobile:android:build
```

Saída típica nas pastas geradas por Gradle sob `apps/mobile/src-tauri/gen/android/` após a primeira build (ver `.gitignore`). Assinatura de release: [Android Code Signing](https://v2.tauri.app/distribute/sign/android/).

### 7.5. Pipeline de release (lint + test + build)

```bash
pnpm run release
```

Executa `lint`, `test`, `build:all` e `desktop:dist` (ver `package.json` da raiz). O alvo mobile não faz parte deste pipeline por omissão.

---

## 8. Estrutura do projeto

```text
veyon-client/
├── apps/
│   ├── desktop/          # Electron: main, preload, renderer (electron-vite + electron-builder)
│   ├── mobile/           # Tauri 2 + Android (Vite + React; bridge seguro nativo)
│   └── web/              # SPA React servida por Vite (proxy /api/v1 em dev)
├── packages/
│   ├── api-client/       # @veyon/api-client — Axios, tipos, domínios da Web API, testes MSW
│   ├── shared/           # @veyon/shared — rotas, stores, persistência, prefs de sessão web
│   └── ui/               # @veyon/ui — MUI, páginas, layout, rotas partilhadas
├── docs/
│   └── manual-qa-veyon-webapi.md   # Checklist manual multi-OS contra servidor Veyon real
├── package.json          # Scripts agregados e engines Node/pnpm
├── pnpm-workspace.yaml   # Workspaces + catálogo de versões de dependências
└── tsconfig.json         # Typecheck na raiz
```

Fluxo de dependências principal:

```text
apps/desktop ──┐
apps/mobile ───┼──► @veyon/ui ──► @veyon/api-client , @veyon/shared
apps/web    ───┘
              (desktop: keytar; mobile: comandos Tauri `secure_storage_*`)
```

---

## 9. Uso da aplicação

Rotas internas (ver `APP_ROUTE_PATHS` em `@veyon/shared`):

| Rota | Página |
|------|--------|
| `/` | Dashboard (resumo dos hosts ligados) |
| `/connection` | Configuração de ligação (URL, host, métodos, credenciais) |
| `/monitoring` | Monitorização (grelha de framebuffers) |
| `/remote-control` | Controlo remoto (visualização ampliada; ver nota abaixo) |
| `/actions` | Ações / features (mensagens, URLs, energia, demo, etc.) |
| `/settings` | Definições |
| `/settings/api-servers` | Biblioteca de URLs base da API (IndexedDB) |
| `/settings/private-keys` | Biblioteca de chaves AuthKeys — metadados; PEM só no desktop |

No **desktop**, as rotas usam **hash** (`#/connection`, etc.). Na **web**, são rotas HTML5 normais.

**Perfis e reconexão:** cada ligação bem-sucedida mantém o **mesmo id de perfil** (evita duplicados ao religar). Os perfis guardam o último método de autenticação (`lastAuthMethodUid`) e, para AuthKeys com entrada de biblioteca, `lastPrivateKeyEntryId`. Na **web**, o PEM **não** é persistido — deve ser colado em cada sessão. No **desktop**, o PEM pode ser guardado no cofre por entrada da biblioteca; credenciais completas podem continuar a usar `veyon:credential:{profileId}` (limpar cofre **não** apaga chaves `veyon:private-key-pem:*`).

**Religação em lote (dashboard):** dentro de cada grupo (mesmo URL base normalizado), só pode seleccionar perfis **desligados** que já tenham método gravado; todos na selecção devem partilhar o **mesmo** `lastAuthMethodUid`. Credenciais continuam **por perfil** (cofre ou PEM por entrada).

**Importação/exportação JSON** (`Definições`): inclui os campos opcionais do perfil **sem** segredos PEM.

### 9.1. “Login” (ligação à API)

Não é um login clássico à aplicação: é **autenticação na Web API do Veyon** por host. Após sucesso, o cliente mantém o `Connection-Uid` e renova conforme `validUntil`.

### 9.2. Monitorização

Após ter hosts com sessão **pronta**, a página de **monitorização** pede frames via **`GET /framebuffer`** em ciclo (intervalo configurável no ecossistema; existe constante `DEFAULT_POLL_INTERVAL_MS` em `@veyon/shared`). Isto mostra o ecrã dos alvos; não é um protocolo RDP/VNC — é **screenshot contínua** via API.

### 9.3. Controlo remoto

A Web API expõe ** framebuffer** e **bloqueio de entrada** (e outras features), não um canal completo de teclado/rato de baixa latência como VNC. A página de **controlo remoto** reflete essa capacidade: visualização e ações permitidas pela API e pelos plugins Veyon.

### 9.4. “Execução de comandos”

Não há “terminal remoto” genérico. O que existe são **features**, por exemplo:

- **Iniciar aplicação** (`StartApp`) com argumentos aceites pelo servidor.
- **Abrir sítio Web** (`OpenWebsite`).
- **Mensagem de texto** (`TextMessage`).
- **Reinício / desligar / terminar sessão** (ações destrutivas — a UI pode pedir confirmação).

A página **“Ações / Features”** agrupa estes fluxos e chama `PUT /feature/{uuid}` com `{ active, arguments? }` através de `@veyon/api-client`.

---

## 10. Segurança

- **Credenciais:** trate chaves privadas e palavras-passe como segredos. Não commite `.env` com segredos. Em CI, use segredos do fornecedor (GitHub Actions, etc.).
- **HTTPS:** em produção, prefira `https://` na URL base se o Master suportar TLS válido; valide certificados ou configure CAs empresariais no SO/browser.
- **Ações destrutivas:** `Reboot`, `PowerDown` e `UserLogoff` afetam máquinas reais — restrinja quem pode usar o Master Veyon e quem tem credenciais Web API.
- **Browser vs desktop:** no browser, **não** há o mesmo isolamento que no processo principal do Electron; evite extensões não confiáveis e não guarde palavras-passe em `localStorage` sem avaliação de risco.
- **Lista de verificação manual:** para validação contra servidor real (auth, features, framebuffer, multi-OS), veja [`docs/manual-qa-veyon-webapi.md`](./docs/manual-qa-veyon-webapi.md).

---

## 11. Troubleshooting

### 11.1. A API “não conecta”

1. **Ping / porta:** do PC de desenvolvimento, teste `http://IP:PORTA/api/v1` (ou caminho de health que o Master expuser) com `curl` ou browser.
2. **Firewall** no Master e nos clientes.
3. **URL base errada:** tem de incluir `/api/v1` se o servidor espera esse prefixo.
4. **Host alvo errado:** o valor tem de ser o identificador Veyon da máquina cliente, não o nome do servidor HTTP intermédio (salvo proxy documentado).

Exemplo rápido com `curl` (listar métodos; substitua host e URL):

```bash
curl -sS "http://127.0.0.1:11080/api/v1/authentication/NOME_OU_IP_DO_CLIENT"
```

### 11.2. Erro de CORS (apenas web)

Sintoma: no **consola** do browser, falhas em pedidos `xhr`/`fetch` para o domínio do Master.

**Soluções típicas:**

- Em **desenvolvimento:** use o **proxy Vite** (`/api/v1` + `VEYON_PROXY_TARGET`) ou um pequeno proxy reverso local.
- Em **produção:** sirva o SPA e faça proxy da API no **mesmo domínio**, ou configure o servidor Veyon para os cabeçalhos CORS aceites pela sua política (só se a documentação/configuração do Master o permitirem).

### 11.3. Autenticação a falhar

- Verifique o **UUID do método** e o **formato de `credentials`** exigido por esse método (chave PEM completa, domínio\utilizador, etc.).
- Códigos `4`, `5`, `6` na documentação: credenciais inválidas, método indisponível, falha de autenticação.
- **Relógio:** `validUntil` depende do tempo; desvios grandes NTP entre máquinas podem causar sessões inválidas.

### 11.4. Framebuffer vazio ou erro 10 / 11

- Sessão sem ecrã (utilizador desligado, headless mal suportado, ou política Veyon).
- Redimensionamento extremo (`width`/`height`) ou formato não suportado (código `9`).

### 11.5. `keytar` / módulos nativos no Windows

Se o desktop não arrancar por falha ao carregar `keytar`:

```bash
pnpm rebuild keytar --filter @veyon/desktop
```

Garanta ferramentas de build (Visual Studio Build Tools) se for necessário compilar a partir do código-fonte do módulo.

---

## 12. Contribuição

1. **Fork** e **branch** a partir da branch principal do projeto.
2. **Commits** claros; recomenda-se [**Conventional Commits**](https://www.conventionalcommits.org/):

   ```text
   feat(ui): melhorar feedback de erro na ligação
   fix(api-client): normalizar connection-uid em respostas mistas
   docs: atualizar README com proxy Vite
   chore: atualizar dependências de desenvolvimento
   ```

   Tipos frequentes: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `build`, `ci`.

3. Antes de abrir **Pull Request**:

   ```bash
   pnpm run lint
   pnpm test
   pnpm typecheck
   ```

4. Descreva no PR **o quê**, **porquê** e como reproduzir/testar (inclua versão do Veyon Master se relevante).

---

## 13. Licença

**Ainda não existe um ficheiro `LICENSE` na raiz deste repositório.** Antes de distribuir publicamente, o mantenedor deve adicionar uma licença explícita (por exemplo **MIT**, **GPL-2.0** ou outra alinhada com o Veyon e dependências). Até lá, assume-se **uso privado** conforme política da sua organização; consulte também as licenças de **Electron**, **Chromium**, **MUI** e outras dependências em `node_modules`.

---

## Ligações úteis

- [Documentação Web API — Veyon](https://docs.veyon.io/en/latest/developer/webapi.html)
- [Projeto Veyon](https://veyon.io/)
- [Electron](https://www.electronjs.org/) · [Vite](https://vite.dev/) · [MUI](https://mui.com/)
