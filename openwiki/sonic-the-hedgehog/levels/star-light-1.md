---
title: "Star Light Zone Ato 1"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Star Light Zone Ato 1

O ato 1 da **Star Light Zone**. A parede do começo quebra com o Spin Attack e esconde até quatro monitores, entre eles um **Invincible**.

## Saídas

- **Normal** → [Star Light Zone Ato 2](star-light-2.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Star Light Zone](../areas/star-light.md)
- **Antes**: [Labyrinth Zone Ato 3](labyrinth-3.md)
- **Item**: [invincible](../power-ups/invincible.md)

## Dados

```yaml
type: level
id: star-light-1
name: Star Light Zone Ato 1
area: star-light
kind: main
exits:
  - kind: normal
    goes-to: star-light-2
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [labyrinth-3]
rewards: [invincible]
boss: false
```
