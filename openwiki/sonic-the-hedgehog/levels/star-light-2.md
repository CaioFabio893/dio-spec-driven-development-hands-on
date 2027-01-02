---
title: "Star Light Zone Ato 2"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Star Light Zone Ato 2

O ato 2 da **Star Light Zone**.

## Saídas

- **Normal** → [Star Light Zone Ato 3](star-light-3.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Star Light Zone](../areas/star-light.md)
- **Antes**: [Star Light Zone Ato 1](star-light-1.md)

## Dados

```yaml
type: level
id: star-light-2
name: Star Light Zone Ato 2
area: star-light
kind: main
exits:
  - kind: normal
    goes-to: star-light-3
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [star-light-1]
rewards: []
boss: false
```
