# Arkhron — QoL Essentials v0.3.2

English is the default interface language for new users. Existing language preferences are preserved.

## Table tools

- **Temporary pencil:** activate the pencil in Arkhron Hub, drag with the left mouse button on the canvas, and release to share the drawing with users on the same scene for five seconds. The line remains opaque for three seconds, then fades smoothly over two seconds. Escape or clicking the pencil again exits drawing mode. Strokes are not stored as scene documents.
- **GM ping:** existing GM pings receive a four-second high-contrast highlight and pull the cameras of connected users viewing the same scene. A GM-only action in the QoL menu also places a ping with a single click on the map.
- **Safety pause:** sends a public chat request to pause the table, without asking for a reason. The GM retains control of Foundry's actual pause state.
- **Raise hand:** all users toggle their hand and a visible hand indicator appears near the user list. The GM has a separate speaking queue action to acknowledge users.
- All four tools can be enabled independently in world settings. They are available through the third toolbar column in Arkhron Hub 0.8.3 or later.

Foundry VTT V14. Universal, incluindo OSE, DCC, Old Dragon, D&D e Fabula Ultima. Requer Arkhron Hub 0.6.0 ou superior.

## Relógios da sessão

- Temporizador regressivo com duração em minutos e segundos; presets de 1, 3, 5, 10 e 15 minutos.
- Cronômetro crescente, iniciar, pausar, retomar, reiniciar e zerar.
- Contador manual com valor inicial, passo e meta opcional (ex.: turnos de exploração 0/6).
- Vários relógios simultâneos; alarme visual e sonoro ao atingir a meta ou esgotar a duração. O som depende da interação prévia com o navegador e das preferências do cliente.
- Relógios privados por padrão: o mestre pode publicar ou ocultar cada relógio. Públicos são sincronizados pelo tempo do servidor, exibidos no HUD e no painel dos jogadores. Privados aparecem somente no navegador do mestre, armazenados por mundo.
- Arraste cada relógio HUD pelo título com o ícone de alça. Posições independentes por usuário, mundo e navegador, preservadas ao recarregar. Use o botão Posições no painel para restaurar o layout.
- Jogadores podem ocultar o HUD nas configurações, mas acessar os relógios pelo Hub.

## Instalação

Instale pelo manifest:

```
https://raw.githubusercontent.com/DMArkhron/Arkhron-QoL-Essentials/main/module.json
```

Ou baixe o [ZIP v0.3.2](dist/arkhron-qol-v0.3.2.zip) e extraia `arkhron-qol` em `Data/modules`. Atualize e habilite Arkhron Hub, depois habilite QoL Essentials. Clique no dragão do Hub e no ícone da caixa de ferramentas para abrir a terceira coluna. Não há botões em outras barras de ferramentas.

O tempo é real, não depende de combate ou do calendário. Temporizadores continuam contando após recarregar a página. Alarmes são disparados durante a sessão conectada; não notificam fora do Foundry. Para evitar sobrescritas simultâneas, recomenda-se um mestre operando os relógios públicos por vez.

## Testes

`node --test tests/model.test.mjs`. Validação visual e de sincronização multiusuário no Foundry ainda necessária.

## Licença

MIT — consulte LICENSE.

## Idioma / Language

Em Configurações do jogo → Configurar módulos, escolha o idioma individual deste módulo: Português (Brasil), English, Español, Русский, Deutsch, Français ou Italiano. Recarregue o mundo quando solicitado. Nomes e conteúdo criados pelo mestre são preservados.
