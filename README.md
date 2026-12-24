# F-NOTAS - Guia de Instalação e Execução Local no Windows

Aplicativo web responsivo de captura de notas fiscais com IA, arquivamento automatizado no Google Drive (pasta F-NOTAS com subpastas IMAGENS e PLANILHAS) e painel completo de gestão fiscal e financeira.

---

## ⚡ Inicialização Rápida no Windows (1 Clique)

Se você já possui o **Node.js** instalado no Windows:

1. Extraia o conteúdo do projeto em uma pasta (ex: `C:\F-NOTAS`).
2. Dê um **duplo clique no arquivo `iniciar-windows.bat`** (ou execute `iniciar-windows.ps1` no PowerShell).
3. O script verificará o ambiente, instalará as dependências se necessário e iniciará o servidor.
4. Abra seu navegador em:
   - **No Computador:** `http://localhost:3000`
   - **No Celular (mesma rede Wi-Fi):** `http://IP_DO_SEU_COMPUTADOR:3000` *(ex: http://192.168.1.50:3000)*

---

## 📋 Passo a Passo Manual no Windows

### 1. Pré-requisitos
- **Node.js (versão 20 LTS ou superior):**
  - Baixe e instale a partir de [https://nodejs.org/](https://nodejs.org/) (marque a opção para adicionar ao PATH).
  - Para verificar se está instalado, abra o Prompt de Comando (`cmd`) e digite:
    ```cmd
    node -v
    npm -v
    ```

### 2. Configurar o arquivo `.env`
No Prompt de Comando, dentro da pasta do projeto, crie o `.env`:
```cmd
copy .env.example .env
```
Abra o `.env` no Bloco de Notas ou VS Code:
```env
PORT=3000
NODE_ENV=development
GEMINI_API_KEY=sua_chave_gemini_aqui
APP_URL=http://localhost:3000
HOST=0.0.0.0
```
> **Nota sobre a IA:** Se você informar a `GEMINI_API_KEY` (obtida gratuitamente em [https://aistudio.google.com/](https://aistudio.google.com/)), o sistema usará o modelo oficial Gemini para OCR em tempo real. Se não informar de imediato, o F-NOTAS ativará o modelo estruturado de demonstração para você testar todas as telas sem bloqueio.

### 3. Instalar as dependências
```cmd
npm install
```

### 4. Iniciar o servidor
```cmd
npm run dev
```
O console exibirá:
```
==================================================
🚀 F-NOTAS Servidor Ativo com Sucesso!
💻 Acesso no Computador: http://localhost:3000
📱 Acesso no Celular (Wi-Fi): http://0.0.0.0:3000 (ou IP da sua máquina)
==================================================
```

---

## 📱 Como Usar no Celular via Wi-Fi para Fotografar Notas

1. Conecte seu celular na **mesma rede Wi-Fi** do computador Windows.
2. Descubra o IP local do seu computador Windows:
   - Abra o Prompt de Comando e digite `ipconfig`.
   - Procure por `Endereço IPv4` (exemplo: `192.168.1.15`).
3. No navegador do seu celular (Chrome ou Safari), acerte o endereço:
   - `http://192.168.1.15:3000`
4. O F-NOTAS abrirá diretamente na tela otimizada **Mobile First**:
   - Toque no botão grande **"Fotografar nota fiscal"**.
   - A câmera nativa do seu smartphone será acionada para capturar o cupom fiscal ou DANFE.
   - Veja a pré-visualização, adicione páginas extras se desejar e toque em **"Extrair Dados da Nota com IA"**.
   - Os dados serão processados pelo servidor local no computador e enviados para o Google Drive!

---

## 🔒 Autenticação Google e Google Drive no Windows

- O projeto já inclui o arquivo `firebase-applet-config.json` configurado com os escopos autorizados de **Google Drive** (`drive.file`) e **Google Sheets** (`spreadsheets`).
- Por padrão, o Firebase Authentication autoriza origens `localhost` e `127.0.0.1`. Portanto, ao acessar no PC em `http://localhost:3000`, o botão **"Entrar com Google"** funciona diretamente via popup oficial Google OAuth 2.0.
- Ao autenticar:
  - O sistema localiza ou cria automaticamente a pasta raiz **F-NOTAS** no seu Google Drive.
  - Cria a subpasta **IMAGENS** (para salvar fotos e arquivos originais).
  - Cria a subpasta **PLANILHAS** (com a planilha mestre que recebe as linhas de dados fiscais extraídos).
  - Cada nota aprovada vincula o registro na planilha ao arquivo na pasta IMAGENS.

---

## 🛠️ Tecnologias e Arquitetura

| Camada | Tecnologia | Função |
| :--- | :--- | :--- |
| **Front-end** | React 19 + TypeScript + Vite 8 | Interface responsiva, Mobile First para fotos e Desktop para gestão |
| **Estilização** | Tailwind CSS v4 | Design moderno, sem pills genéricas, alto contraste |
| **Back-end** | Node.js + Express + `tsx` | Servidor full-stack, processamento de imagens até 50MB e proxy de IA |
| **Inteligência Artificial** | `@google/genai` (Gemini API) | Extração de OCR, detecção de itens, CNPJ, tributos e totais |
| **Autenticação & Drive** | Firebase Auth + Google Drive/Sheets REST API | Google OAuth 2.0 client-side e sincronização com Drive |
| **Leitura de QR Code** | `jsqr` | Scanner em tempo real no navegador |
| **Persistência Local** | LocalStorage estruturado | Banco local de produtos, estoque, títulos financeiros e auditoria |

---

## 📦 Comandos Disponíveis

- `npm run dev`: Inicia o servidor full-stack de desenvolvimento na porta 3000.
- `npm run build`: Compila os assets do Vite para a pasta `dist`.
- `npm start`: Inicia o servidor em modo de produção.
- `npm run lint`: Valida o TypeScript em todo o projeto (`tsc --noEmit`).

---

## ❓ Resolução de Problemas Comuns no Windows

1. **"node não é reconhecido como um comando interno"**
   - Instale o Node.js em [nodejs.org](https://nodejs.org/) e reinicie o Prompt de Comando.
2. **Porta 3000 já em uso:**
   - Mude a porta no arquivo `.env` para `PORT=3001` e acesse em `http://localhost:3001`.
3. **Firewall do Windows bloqueando o celular no Wi-Fi:**
   - Na primeira vez que iniciar o Node.js, o Windows Firewall exibirá um pop-up perguntando se permite conexões. Marque **"Redes privadas"** e clique em **Permitir**.
