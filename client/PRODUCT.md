# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Anyone with a long link. They arrive with one URL, usually already copied, and want a short one in seconds. A custom alias and an expiration date are secondary needs.

## Product Purpose

Turns a long URL into a short one that redirects to it. Success: the user pastes a URL, gets a short URL and copies it without having to learn anything.

## Operating Context

One page, no account. After creation the result replaces the form; "Shorten another" brings the form back. The page serves v0 of a learning project that runs only locally.

## Capabilities and Constraints

- Input: long URL (required), custom alias (optional), expiration date (optional).
- Output: the short URL, shown exactly as the server returns it, with a copy button.
- The server owns all rules. Client checks only give faster feedback.
- Long URL: `http` or `https`, up to 2048 characters.
- Alias: 3 to 32 letters, digits, `_` or `-`, starting with a letter or digit. `urls` is reserved. Aliases are case-sensitive.
- Expiration: must be in the future. The link stops working after it.
- Links cannot be edited, deleted or listed after creation.
- No auth, analytics, routing or environment config in v0.
- Stack: Vite, React, TypeScript, Tailwind CSS, shadcn/ui. Rules are in `AGENTS.md`; the API contract is in `../docs/architecture.md`.

## Brand Commitments

- Product name in the UI: Curt. Proposed by the agent at the user's request for an own name; open to change.
- "Bitly" is only the repo's working name. Do not use the real company's name, logo or look in the UI.

## Evidence on Hand

None. No users, usage numbers, testimonials or press. Do not invent any.

## Product Principles

1. The long URL comes first; everything optional stays out of its way.
2. The result is the point: make the short URL easy to read and copy.
3. Say what went wrong next to where it can be fixed, and never lose what the user typed.
4. Promise only what the server does.
