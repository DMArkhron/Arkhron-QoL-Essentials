# Changelog

## 0.5.2
- Raised hands redesigned: a queue above the player list with portrait, player color, order and waiting time. The next person to speak stands out.
- The GM can lower any hand from the queue, and players can lower their own.

## 0.5.1
- World setting for the interface highlight color. Changes apply right away on every screen, without reloading.

## 0.5.0
- Interface highlighting: point out a button, item or message on other people's screens. Use the highlighter in the token controls, Ctrl + middle-click, or an optional keybinding.
- The highlight opens the right sidebar or sheet tab, scrolls to the element and follows it. It turns red for the sender when someone does not have that element on screen.
- Highlight for a single person from the player list. World settings for turning it off and for who can send; client settings for receiving, modifier keys and right-click.
- Stays off, with a warning, while the Remote Highlight UI module is active.
- Adapted from Remote Highlight UI 2.3.7 by shemetz (MIT). libWrapper is not required.

## 0.4.0
- GM vision: brightens the scene, reveals the fog of war and shows every token, on the GM's screen only. Tokens that would not normally be visible get a hatched overlay.
- Toggle with Ctrl+G (editable in Configure Controls), by right-clicking the lighting icon, or with `toggleGMVision()` in the module API. World setting to turn the feature off.
- Stays off, with a warning, while the GM Vision module is active.
- Rendering code adapted from GM Vision 2.0.5 by dev7355608 (MIT).

## 0.3.3
- Temporary pencil and manual GM ping release the canvas when another scene or Hub tool is selected.

## 0.3.2
- Pencil fades from second three to second five; responsive speaking queue window. Requires Hub 0.8.3.

## 0.3.1
- GM ping lasts four seconds and pulls the same-scene cameras.
- Separate raise/lower hand and GM speaking queue actions; visible raised-hand indicator.
- Single QoL Hub menu (Hub 0.8.1).

## 0.3.0
- Temporary map drawings, enhanced GM pings, safety pause and speaking queue.
- Independent world settings and seven languages; requires Hub 0.8.0.

## 0.2.2
- English is the default language for new users; existing preferences remain unchanged.

## 0.2.1
- Adicionados Deutsch, Français e Italiano, completando os sete idiomas obrigatórios do ecossistema Arkhron.
- Preferências de idioma existentes preservadas.

## 0.2.0
- Português, English, Español e Русский; idioma independente por cliente.
