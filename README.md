# 🧰 Arkhron — QoL Essentials — Foundry VTT

[Português (Brasil)](README.md) · [English](README-EN.md) · [Español](README-ES.md) · [Русский](README-RU.md) · [Deutsch](README-DE.md) · [Français](README-FR.md) · [Italiano](README-IT.md)

Organize o ritmo da sessão com relógios, desenhos temporários e ferramentas de participação.

## ✨ Por que usar?

Marque pontos de interesse, acompanhe o tempo e organize pedidos de fala com ferramentas acessíveis na própria cena.

## 🎯 Principais recursos

- ⏱️ **Relógios da sessão** — Use temporizador, cronômetro ou contador manual com meta opcional.
- ✏️ **Lápis temporário** — Desenhe sobre a cena. O traço aparece por cinco segundos e se apaga gradualmente.
- 📍 **Ping do mestre** — Destaque o ponto marcado por quatro segundos e direcione a câmera de quem está na cena.
- ✋ **Levantar a mão** — Jogadores sinalizam que querem falar. A fila aparece junto da lista de jogadores, com retrato, ordem e tempo de espera.
- ⏸️ **Pedido de pausa** — Envie um aviso público de pausa ao chat.
- 💡 **Visão do mestre** — Clareie a cena, revele a névoa e veja todos os tokens, só na tela do mestre. Use Ctrl+G ou o botão direito no ícone de iluminação. Os tokens que não seriam vistos normalmente aparecem hachurados.
- 🖍️ **Destacar interface** — Aponte um botão, item ou mensagem na tela dos outros. Use o marcador nos controles de token ou Ctrl + clique do meio. Pelo botão direito na lista de jogadores, você destaca só para uma pessoa. O mestre escolhe a cor nas configurações.

## ⚙️ Compatibilidade

| Requisito | Versão |
| --- | --- |
| Foundry VTT | 13.341 até V14 (faixa declarada no manifesto) |
| Arkhron — QoL Essentials | 0.5.2 |
| [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) | 0.8.3 ou superior |

## 📦 Instalação

1. Na tela inicial do Foundry, abra **Módulos Adicionais → Instalar Módulo**.
2. Cole o endereço abaixo no campo **Manifest URL**.
3. Clique em **Instalar** e aguarde o download.
4. Abra o mundo e ative o **Arkhron Hub** e o **Arkhron — QoL Essentials** em **Gerenciar Módulos**.

```text
https://raw.githubusercontent.com/DMArkhron/Arkhron-QoL-Essentials/main/module.json
```

### Instalação manual

1. Baixe o [ZIP da versão 0.5.2](https://github.com/DMArkhron/Arkhron-QoL-Essentials/releases/download/v0.5.2/arkhron-qol-v0.5.2.zip).
2. Com o Foundry fechado, extraia o conteúdo para `Data/modules/arkhron-qol`.
3. Confira se o manifesto está em `Data/modules/arkhron-qol/module.json`.
4. Abra o Foundry e ative o módulo no mundo.

## 🎮 Primeiros passos

- Abra a caixa de ferramentas no Hub.
- Crie um relógio e publique-o se quiser que os jogadores o vejam no HUD.
- Habilite apenas as ferramentas desejadas nas configurações do mundo.

Os relógios usam tempo real. Alarmes são exibidos durante a sessão conectada. Testes: `node --test tests/model.test.mjs`.

## 🔄 Atualizações

Use **Atualizar** em **Módulos Adicionais** na tela inicial do Foundry. Confira a compatibilidade do manifesto e consulte as [releases](https://github.com/DMArkhron/Arkhron-QoL-Essentials/releases) quando houver notas da versão.

## 🐛 Problemas e sugestões

Abra uma [**Issue**](https://github.com/DMArkhron/Arkhron-QoL-Essentials/issues) e inclua, quando possível:

- As versões do Foundry, do sistema de jogo e do módulo.
- Os passos para reproduzir o problema.
- Uma captura de tela ou mensagem relevante.
- Os outros módulos ativos no mundo.

## 👤 Créditos

**Desenvolvido por DM Arkhron** como módulo independente para o Foundry VTT.

A visão do mestre é adaptada do [GM Vision](https://github.com/dev7355608/gm-vision), de dev7355608, sob a [licença MIT](LICENSES/GM-Vision.MIT.txt).

O destaque da interface é adaptado do [Remote Highlight UI](https://github.com/shemetz/remote-highlight-ui), de shemetz, sob a [licença MIT](LICENSES/Remote-Highlight-UI.MIT.txt).

## Licença

[Licença Arkhron de uso e distribuição gratuita v1.0](LICENSE)

Uso em mesas pagas e comissionadas é permitido. A venda de cópias e a cobrança pelo acesso ao módulo ou sistema exigem autorização. Os termos se aplicam aos materiais autorais de DM Arkhron. As licenças de terceiros e os termos das versões já distribuídas continuam aplicáveis.

[Português (Brasil)](LICENSE) · [English](LICENSES/Arkhron.en.md) · [Español](LICENSES/Arkhron.es.md) · [Русский](LICENSES/Arkhron.ru.md) · [Deutsch](LICENSES/Arkhron.de.md) · [Français](LICENSES/Arkhron.fr.md) · [Italiano](LICENSES/Arkhron.it.md)
