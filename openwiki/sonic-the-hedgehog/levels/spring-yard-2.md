---
title: "Spring Yard Zone Ato 2"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Spring Yard Zone Ato 2

O ato 2 da **Spring Yard Zone**.

## Saídas

- **Normal** → [Spring Yard Zone Ato 3](spring-yard-3.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Spring Yard Zone](../areas/spring-yard.md)
- **Antes**: [Spring Yard Zone Ato 1](spring-yard-1.md)

## Dados

```yaml
type: level
id: spring-yard-2
name: Spring Yard Zone Ato 2
area: spring-yard
kind: main
exits:
  - kind: normal
    goes-to: spring-yard-3
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [spring-yard-1]
rewards: []
boss: false
```
