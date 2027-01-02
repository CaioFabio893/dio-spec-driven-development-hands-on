---
title: "Final Zone"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Final Zone

A fase única da **Final Zone**.

## Saídas

- **Normal** → o final do jogo

## Chefe

Termina contra o [Egg Crusher](../bosses/egg-crusher.md).

## Conexões

- **Zona**: [Final Zone](../areas/final.md)
- **Antes**: [Scrap Brain Zone Ato 3](scrap-brain-3.md)

## Dados

```yaml
type: level
id: final-zone
name: Final Zone
area: final
kind: main
exits:
  - kind: normal
    goes-to: ending
prerequisites: [scrap-brain-3]
rewards: []
boss: true
```
