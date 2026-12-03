# Arkhron — QoL Essentials v0.1.0

Foundry VTT V14. Universal, incluindo OSE, DCC, Old Dragon, D&D e Fabula Ultima. Requer Arkhron Hub 0.3.0 ou superior.

## Relógios da sessão

- Temporizador regressivo com duração em minutos e segundos; presets de 1, 3, 5, 10 e 15 minutos.
- Cronômetro crescente, iniciar, pausar, retomar, reiniciar e zerar.
- Contador manual com valor inicial, passo e meta opcional (ex.: turnos de exploração 0/6).
- Vários relógios simultâneos; alarme visual e sonoro ao atingir a meta ou esgotar a duração. O som depende da interação prévia com o navegador e das preferências do cliente.
- Público: sincronizado pelo tempo do servidor, exibido no HUD e no painel dos jogadores. Privado: somente no navegador do mestre, armazenado por mundo.
- Jogadores podem ocultar o HUD nas configurações, mas acessar os relógios pelo Hub.

## Instalação

Instale pelo manifest:

```
https://raw.githubusercontent.com/DMArkhron/Arkhron-QoL-Essentials/main/module.json
```

Ou baixe o [ZIP v0.1.0](dist/arkhron-qol-v0.1.0.zip) e extraia `arkhron-qol` em `Data/modules`. Atualize e habilite Arkhron Hub, depois habilite QoL Essentials. Clique no dragão do Hub, depois no ícone de ampulheta. Não há botões em outras barras de ferramentas.

O tempo é real, não depende de combate ou do calendário. Temporizadores continuam contando após recarregar a página. Alarmes são disparados durante a sessão conectada; não notificam fora do Foundry. Para evitar sobrescritas simultâneas, recomenda-se um mestre operando os relógios públicos por vez.

## Testes

`node --test tests/model.test.mjs`. Validação visual e de sincronização multiusuário no Foundry ainda necessária.

## Licença

MIT — consulte LICENSE.
