<!--
Sync Impact Report
- Version change: undefined scaffold → 1.0.0 (initial adoption; five principles and two
  governance sections established)
- Modified principles: none (initial constitution)
- Added sections: Core Principles, Security and Architecture, Development Workflow
- Removed sections: none
- Follow-up TODOs: establish the original ratification date
-->

# flex Constitution

## Core Principles

### I. Preserve Existing Login Functionality
Changes MUST preserve existing login behavior and user access unless a separately approved
specification explicitly changes it. Changes to authentication MUST document their impact on
current login flows and include coverage for those flows.

### II. Follow Established React Structure
React components MUST follow the structure and conventions already used in the repository.
New components MUST fit the existing organization and patterns so that changes remain
consistent and maintainable.

### III. Document Code
All authored or modified code MUST include documentation that explains its purpose and
non-obvious behavior. Public interfaces, significant decisions, and security-sensitive logic
MUST be documented where maintainers can find the explanation.

### IV. Use a Monolithic Architecture
The application MUST remain a monolith. New functionality MUST integrate within the existing
application rather than introduce separately deployed services or distributed components.
Internal module boundaries may be used to keep responsibilities clear.

### V. Validate and Secure User Input
Every user input MUST be validated and safely handled against SQL injection and other relevant
cyber attacks. Database access MUST use parameterized queries or equivalent safe mechanisms;
validation alone does not replace safe query construction. User supplied content MUST also be
checked for offensive content according to the product's applicable content rules. Validation
MUST be applied at appropriate trust boundaries, including server-side boundaries.

## Security and Architecture

The monolithic architecture and established project conventions are constraints for all feature
work. Security review MUST consider the data path from input through validation, storage, and
output. Sensitive data MUST be handled using established project security practices.

## Development Workflow

Changes MUST document their code and identify impacts to existing behavior, especially login.
Database migrations MUST include a documented rollback plan describing how to restore a usable
prior schema and handle data changes. Reviews MUST check compliance with these principles and
confirm that migration rollback plans are actionable.

## Governance

This constitution governs project specifications and implementation decisions. Amendments MUST
be recorded in this file, reviewed for their effect on existing principles, and assigned a
semantic version. MAJOR increments mark incompatible changes to governance, MINOR increments
add principles or materially expand requirements, and PATCH increments clarify existing
requirements without changing their intent. The last amended date MUST reflect each amendment;
the ratified date records initial adoption. Reviews MUST assess compliance with this
constitution, and any exception MUST be documented with its rationale and scope.

**Version**: 1.0.0 | **Ratified**: TODO(RATIFICATION_DATE): original adoption date unknown | **Last Amended**: 2026-12-21
