---
title: "Green Hill Zone Ato 2"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Green Hill Zone Ato 2

O ato 2 da **Green Hill Zone**.

## Saídas

- **Normal** → [Green Hill Zone Ato 3](green-hill-3.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Green Hill Zone](../areas/green-hill.md)
- **Antes**: [Green Hill Zone Ato 1](green-hill-1.md)

## Dados

```yaml
type: level
id: green-hill-2
name: Green Hill Zone Ato 2
area: green-hill
kind: main
exits:
  - kind: normal
    goes-to: green-hill-3
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [green-hill-1]
rewards: []
boss: false
```
