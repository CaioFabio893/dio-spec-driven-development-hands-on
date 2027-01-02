---
title: "Labyrinth Zone Ato 2"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Labyrinth Zone Ato 2

O ato 2 da **Labyrinth Zone**.

## Saídas

- **Normal** → [Labyrinth Zone Ato 3](labyrinth-3.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Labyrinth Zone](../areas/labyrinth.md)
- **Antes**: [Labyrinth Zone Ato 1](labyrinth-1.md)

## Dados

```yaml
type: level
id: labyrinth-2
name: Labyrinth Zone Ato 2
area: labyrinth
kind: main
exits:
  - kind: normal
    goes-to: labyrinth-3
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [labyrinth-1]
rewards: []
boss: false
```
