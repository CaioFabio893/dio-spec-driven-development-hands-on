---
title: "Green Hill Zone Ato 1"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Green Hill Zone Ato 1

O ato 1 da **Green Hill Zone**.

## Saídas

- **Normal** → [Green Hill Zone Ato 2](green-hill-2.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Green Hill Zone](../areas/green-hill.md)

## Dados

```yaml
type: level
id: green-hill-1
name: Green Hill Zone Ato 1
area: green-hill
kind: main
exits:
  - kind: normal
    goes-to: green-hill-2
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: []
rewards: []
boss: false
```
