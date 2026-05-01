# Manual QA — Veyon Web API (real server)

Use this checklist when validating `@veyon/api-client` and the apps against a **live Veyon** installation (master with Web API enabled). Repeat on each OS row where you ship desktop or web clients.

**Official API reference:** [Veyon Web API](https://docs.veyon.io/en/latest/developer/webapi.html)

**Automated suite (no Veyon required):** from the repo root run `pnpm --filter @veyon/api-client test` (Vitest + MSW). UI grouping/batch validation: `pnpm --filter @veyon/ui test`. CI should run `pnpm test` before release.

**Base URL:** `http(s)://<server>:<port>/api/v1` (example local: `http://localhost:11080/api/v1`).

**Headers:** after `POST /authentication/{host}`, all scoped calls must send **`Connection-Uid`** exactly as returned by the server (the client uses the documented header name).

---

## Legend

| Column | Meaning |
|--------|---------|
| Win | Windows (client or browser) |
| mac | macOS |
| Lin | Linux |

Mark **Pass**, **Fail**, or **N/A** (method/feature not enabled in your lab).

---

## 1. Environment

| Step | Win | mac | Lin | Notes |
|------|-----|-----|-----|-------|
| Veyon master + Web API reachable from the client machine | | | | Note host, port, HTTP vs HTTPS |
| TLS / custom CA works if HTTPS | | | | Trust store or app setting |
| Clock skew acceptable for `validUntil` / session renewal | | | | |

---

## 2. Authentication (`GET` / `POST` / `DELETE`)

| Step | Win | mac | Lin | Notes |
|------|-----|-----|-----|-------|
| `GET /authentication/{host}` lists methods enabled on the master | | | | Compare UIDs with table below |
| **AuthKeys** — `0c69b301-81b4-42d6-8fae-128cdd113314` — connect with valid key material | | | | |
| **AuthLogon** — `63611f7c-b457-42c7-832e-67d0f9281085` — domain/user + password | | | | |
| **AuthLDAP** — `6f0a491e-c1c6-4338-8244-f823b0bf8670` (Veyon ≥ 5) | | | | Only if LDAP plugin configured |
| **AuthSimple** — `73430b14-ef69-4c75-a145-ba635d1cc676` (Veyon ≥ 5) | | | | Only if simple auth configured |
| `POST` rejects wrong credentials (`error.code` 4 or 6 per server) | | | | |
| `DELETE /authentication` with `Connection-Uid` closes session; subsequent scoped calls fail until re-auth | | | | |
| Re-auth after `DELETE` succeeds with a **new** `Connection-Uid` | | | | |
| Host identifier with spaces or special characters: `GET` path encoding works | | | | Mirrors unit test for encoded host |

---

## 3. Features (`GET /feature`, `GET|PUT /feature/{uuid}`)

| Feature (UUID) | GET list appears | PUT active true | PUT active false | Win | mac | Lin | Notes |
|----------------|------------------|-----------------|------------------|-----|-----|-----|-------|
| ScreenLock `ccb535a2-1d24-4cc1-a709-8b47d2b2ac79` | | | | | | | Confirm lock/unlock semantics on target OS |
| InputDevicesLock `e4a77879-e544-4fec-bc18-e534f33b934c` | | | | | | | |
| UserLogin `7310707d-3918-460d-a949-65bd152cb958` | | | | | | | |
| UserLogoff `7311d43d-ab53-439e-a03a-8cb25f7ed526` | | | | | | | |
| Reboot `4f7d98f0-395a-4fff-b968-e49b8d0f748c` | | | | | | | **Destructive** — lab only |
| PowerDown `6f5a27a0-0e2f-496e-afcc-7aae62eede10` | | | | | | | **Destructive** — lab only |
| DemoServer `e4b6e743-1f5b-491d-9364-e091086200f4` | | | | | | | |
| FullScreenDemoClient `7b6231bd-eb89-45d3-af32-f70663b2f878` | | | | | | | |
| WindowDemoClient `ae45c3db-dc2e-4204-ae8b-374cdab8c62c` | | | | | | | |
| StartApp `da9ca56a-b2ad-4fff-8f8a-929b2927b442` | | | | | | | Requires valid `arguments` per deployment |
| OpenWebsite `8a11a75d-b3db-48b6-b9cb-f8422ddd5b0c` | | | | | | | |
| TextMessage `e75ae9c8-ac17-4d00-8f0d-019348346208` | | | | | | | |

For **ScreenLock** (and others where documented), `GET /feature/{uuid}` returns `{ active }` consistent with UI state.

---

## 4. Framebuffer (`GET /framebuffer`)

| Step | Win | mac | Lin | Notes |
|------|-----|-----|-----|-------|
| PNG (`format=png`) returns non-empty binary; image opens | | | | |
| JPEG (`format=jpeg`) returns non-empty binary | | | | |
| `width` / `height` resize output (compare dimensions or file size) | | | | |
| `compression` / `quality` affect JPEG size or behaviour | | | | |
| Error when no desktop / headless: body `error.code` **10** (Framebuffer not available) or documented equivalent | | | | |
| Rate limit / timeout behaviour if stressed (codes **7**, **8** if applicable) | | | | |

---

## 5. User and session

| Step | Win | mac | Lin | Notes |
|------|-----|-----|-----|-------|
| `GET /user` with logged-in interactive user — fields populated as per server | | | | |
| `GET /user` with no user / service session — sensible empty or partial payload | | | | |
| `GET /session` — host name, client address, uptime, etc. | | | | |

---

## 6. Multi-host / proxy (optional)

| Step | Win | mac | Lin | Notes |
|------|-----|-----|-----|-------|
| Same `baseURL`, two different `{host}` targets: two `Connection-Uid` values; no cross-leak of headers | | | | |
| After closing one connection, the other remains usable | | | | |

---

## 6b. Veyon Client UI — biblioteca, PEM e reconexão

| Step | Win | mac | Lin | Notes |
|------|-----|-----|-----|-------|
| Guardar servidor API em **Definições → Biblioteca: servidores API** e reutilizar na página **Ligação** | | | | URL normalizada (sem barra final) |
| Guardar entrada AuthKeys (nome Veyon + PEM no desktop) em **Biblioteca: chaves privadas** | | | | Web: metadata só; PEM manual a cada ligação |
| Nova ligação não duplica perfil ao religar com `?profileId=` ou fluxo **Religar** | | | | Mesmo `id` em IndexedDB |
| **Religar** com cofre desktop preenchido restaura sessão sem formulário | | | | |
| **Religar** AuthKeys web pede página de ligação para colar PEM | | | | |
| Dashboard: accordion por URL base; **Religar seleccionados** exige mesmo host API + mesmo `lastAuthMethodUid` | | | | Perfis sem método: checkbox desactivado até primeira ligação |
| **Ações**: vários hosts com checkbox + operação aplicada a todos (sucesso parcial mostra erros) | | | | |

---

## 7. Sign-off

| Role | Name | Date |
|------|------|------|
| Tester | | |
| Veyon version | | |
| Client build (git SHA or version) | | |
