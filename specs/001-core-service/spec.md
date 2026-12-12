# Feature Specification: Core Short-Link Service

**Feature Directory**: `specs/001-core-service`

**Created**: 2026-12-11

**Status**: Draft

**Input**: `SPEC.md`, "Slice 1: core service"

## User Scenarios & Testing *(mandatory)*

The runnable scenarios live in `features/links.feature`. The stories below explain them.

### User Story 1 - Shorten and Open a Link (Priority: P1)

A person submits a long web address, gets a short one back, and anyone who opens the short one lands on
the original page.

**Why this priority**: This is the product. Nothing else matters without it.

**Independent Test**: Create a link, open its short address and confirm the destination.

**Acceptance Scenarios**:

1. **Given** a valid web address, **When** a person creates a link, **Then** they get a 7-character code
   and a short address.
2. **Given** a link exists, **When** someone opens its short address, **Then** they are redirected to
   the original address.
3. **Given** many links are created, **When** their codes are checked, **Then** no code contains a vowel
   or a blocked substring.

---

### User Story 2 - Refuse Unsafe Addresses (Priority: P2)

A person who submits an invalid or unsafe address gets a clear error, and no link is created.

**Why this priority**: A public service must not point at private networks.

**Independent Test**: Submit each address in the rejection examples and confirm a clear error.

**Acceptance Scenarios**:

1. **Given** an address that is malformed, is not http or https, or points to a private or loopback
   address, **When** a person tries to create a link, **Then** the request is refused with a clear error.
2. **Given** a client has passed the request limit, **When** it sends another request, **Then** the
   request is refused with a clear error.

---

### User Story 3 - See Clicks (Priority: P3)

A person can see how often a short link was opened and when it was last used.

**Why this priority**: Useful, but links work without it.

**Independent Test**: Open a link once and confirm that its count is 1 and the click is listed.

**Acceptance Scenarios**:

1. **Given** a link that was opened once, **When** a person asks for its stats, **Then** the count is 1
   and the recent clicks include that visit.

### Edge Cases

- A generated code already exists: another code is generated, and the person never sees the collision.
- Someone opens, or asks for stats on, a code that does not exist: they get a clear "not found" error.
- The address is longer than the length cap: the request is refused with a clear error.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST create a short link from a web address and return its code and short address.
- **FR-002**: Codes MUST be 7 characters, randomly generated so they cannot be predicted, and drawn only
  from `BCDFGHJKLMNPQRSTVWXZ`.
- **FR-003**: Codes MUST NOT contain any substring on the blocklist.
- **FR-004**: Every code MUST be unique. A collision MUST be retried.
- **FR-005**: Opening a short address MUST temporarily redirect to the original address and record a click.
- **FR-006**: The system MUST report the click count and recent clicks for a link.
- **FR-007**: The system MUST accept only absolute http and https addresses within a length cap.
- **FR-008**: The system MUST refuse private and loopback addresses.
- **FR-009**: The system MUST limit how many requests one client IP address can make.
- **FR-010**: Errors MUST use one consistent, machine-readable format with a clear message.
- **FR-011**: The system MUST offer a health check and write structured logs.

### Key Entities

- **Link**: a code, the original address and when it was created. Each code belongs to one link.
- **Click event**: one visit to a link, with the code and the time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every scenario in `features/links.feature` passes.
- **SC-002**: In a run of 1000 created links, all codes are unique and none contains a vowel or a blocked
  substring.
- **SC-003**: Every address in the rejection examples is refused, and no link is stored for it.
- **SC-004**: A person with a clean clone can start the whole service with one command.

## Assumptions

`SPEC.md` does not settle these. Jamey confirmed them on 2026-12-11.

- The length cap is 2048 characters.
- The rate limit is 60 requests per minute per IP address, set in configuration. The 1000-link scenario
  needs a higher limit in its test configuration.
- Creating a link checks the address as written and does not look up host names. Checking the addresses a
  name resolves to belongs with the fetch tool in slice 2, where the service first makes outbound requests.
- "Recent clicks" means the latest 10.
- The `review` option, the agent and the approval flow are slice 2 and are out of scope here.
