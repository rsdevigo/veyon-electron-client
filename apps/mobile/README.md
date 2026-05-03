# `@veyon/mobile` (Tauri 2 + Android)

Shell **Vite + React** que reutiliza `@veyon/ui` / `@veyon/shared`. O armazenamento de credenciais segue o mesmo contrato que o Electron (`window.veyonDesktop`), implementado em Rust com comandos `secure_storage_*`.

## Pré-requisitos

- Rust estável (`rustup`)
- [Tauri mobile](https://v2.tauri.app/start/prerequisites/): Android Studio (SDK + **NDK**), `JAVA_HOME`, `ANDROID_HOME` / `ANDROID_SDK_ROOT`, licenças SDK aceites
- A primeira compilação Android descarrega dependências pesadas; reserve tempo e espaço em disco

## Primeira configuração Android

Na pasta `apps/mobile`, na primeira máquina (ou após limpar `src-tauri/gen`), execute:

```bash
pnpm exec tauri android init
```

Siga as perguntas do CLI (pacotes SDK/NDK, identificador `io.veyon.client.mobile`, etc.). Depois disso, `pnpm mobile:android:dev` na raiz compila o Rust e arranca o WebView.

## Scripts

Na raiz do monorepo:

| Comando | Descrição |
|--------|-----------|
| `pnpm mobile:dev` | Servidor Vite na porta **5174** (sem shell nativo) |
| `pnpm mobile:android:dev` | `tauri android dev` (compila Rust + WebView) |
| `pnpm mobile:android:build` | `tauri android build` (APK/AAB conforme CLI) |

Em salas de laboratório, para um telefone/tablet na mesma rede que o PC de desenvolvimento, defina o host acessível pelo dispositivo, por exemplo:

```bash
set TAURI_DEV_HOST=192.168.1.50
pnpm mobile:android:dev
```

O `vite.config.ts` usa `TAURI_DEV_HOST` como `server.host` para o bundler aceitar ligações externas além de `localhost`.

## HTTP em redes internas (cleartext)

O Android bloqueia **HTTP não encriptado** por defeito (`usesCleartextTraffic`). Em laboratórios é comum o Master Veyon responder só em HTTP.

Depois de `pnpm mobile:android:dev` ou `tauri android init`, existe o projeto Gradle em **`apps/mobile/src-tauri/gen/android/`** (gerado localmente; está no `.gitignore`). Para permitir HTTP:

1. Adicione `android:networkSecurityConfig` ao `<application>` no manifest gerado (ou ajuste placeholders equivalentes no template Gradle do Tauri, consoante a versão).
2. Crie `res/xml/network_security_config.xml`, por exemplo:

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <domain-config cleartextTrafficPermitted="true">
    <!-- Use o hostname ou IP literal do Master (ex.: veyon.lab.local ou 192.168.50.10) -->
    <domain includeSubdomains="false">192.168.50.10</domain>
  </domain-config>
</network-security-config>
```

Restrinja sempre aos domínios/IPs necessários. Para **release**, prefira HTTPS ou um túnel TLS terminado na rede.

## HTTPS com CA interna

Se o Master usar HTTPS com uma CA corporativa ou interna, o WebView só confia nas CAs do sistema. Os utilizadores podem precisar de **instalar o certificado de CA** no perfil do dispositivo (definições de segurança / credenciais). Isto é uma nota operacional, não um substituto por código.

## Armazenamento encriptado no Android

Os valores são guardados como ciphertext AES-GCM com chave **AES no Android Keystore** (proteção por hardware quando disponível), semelhante ao nível de garantia de `EncryptedSharedPreferences`. Alvos que não são Android usam um ficheiro JSON local **apenas para desenvolvimento** (`veyon-mobile-store.json`), não para dados sensíveis em produção.
