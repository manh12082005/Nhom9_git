# Bloomify Agent Instructions

## 1. Project overview

Bloomify is an online flower shop. Frontend: React 19 + Vite. Backend: Node.js + Express 5 (CommonJS). Database: MongoDB via Mongoose.

## 2. Read these documents first 

Before changing a feature, read in this order:

1. `.sdd/constitution.md`
2. `.sdd/requirements.md`
3. `.sdd/shared_context.md` and relevant files in `.sdd/constraints/`
4. The active slice's `.sdd/features/<slice>/spec.md`, `plan.md`, and `tasks.md` when present

If requirements conflict, pause and resolve the conflict before coding. Do not assume a missing plan or task file exists.

## 3. Workflow 

- Follow **spec → plan → tasks → code**. Do not implement a feature until its spec and plan are reviewed/approved.
- Work on one task at a time. When it is complete, update its checkbox in `tasks.md` and summarize the result before starting another task.
- If requirements, ownership, API behavior, or business rules are ambiguous, ask before making the dependent change. Record unresolved decisions in the relevant spec.
- Build each feature as a vertical slice: backend/API and data changes, React UI, Axios integration, and acceptance criteria belong to the same feature.

## 4. Repository structure

Current locations:

```text
backend/
  config/db.js       MongoDB connection
  models/            Mongoose models
  server.js          Express entry point
  seed.js            Development seed (clears existing collections first)
frontend/
  src/               React application source
.sdd/
  constitution.md    Project-wide engineering principles
  requirements.md    Product requirements and feature dependencies
  shared_context.md  Current repository/domain facts
  constraints/       Global, business, and safety constraints
  features/          Vertical-slice specs, plans, and tasks
.agents/AGENTS.md    Agent workflow instructions
```

The backend currently has no `controllers/`, `routes/`, or `services/` directories. Check the current tree and the approved plan before adding structure; do not create files in guessed locations.

## 5. Common commands

Run commands from the named app directory:

```powershell
cd frontend
npm install
npm run dev
npm run lint
npm run build
```

```powershell
cd backend
npm install
npm run dev
npm start
```

Seed only an explicitly approved disposable development database: `npm run seed` deletes existing documents in the seeded collections before inserting samples. There is currently no test script in either `package.json`; use only the verification requested by the task or user. Do not run a seed against unknown or production data.

## 6. Code conventions

- Follow `.sdd/constraints/coding-conventions.md` for naming, React, Backend, API, and code organization rules; do not duplicate that document here.
- Inspect the current repository and nearby source before creating files. Reuse existing components, utilities, services, and patterns; do not create parallel implementations.
- Follow the approved feature plan and current architecture. Do not create unapproved layers, rename files, or restructure folders. Do not refactor unrelated code to conform to a new convention.
- If existing code conflicts with a documented convention, preserve behavior, report the specific conflict, and propose a scoped resolution; do not silently rename or restructure.
- Document API request/response and error behavior in the feature plan; use one consistent contract within the slice.
- Do not add dependencies, hard-code secrets, or change a data model without an approved plan/spec.

## 7. Do not 

- Do not edit files outside the active task's scope.
- Never read, print, commit, or expose `.env` values. Keep secrets in ignored environment files; update `.env.example` with placeholders only when the task requires it.
- Do not remove or rename model fields, collections, or existing data behavior unless the approved spec/plan requires it.
- Do not add a package or restructure folders without an approved plan.
- Do not claim a feature is implemented when the source code does not support it.

## 8. After completing work

- Update the completed task checkbox in the relevant `tasks.md`.
- Add a concise entry to `.sdd/agents_changelog.md` describing the change and affected files.
- Update `.sdd/shared_context.md` when a durable project fact, architecture, or feature status changes.
- Report what changed, what acceptance criteria were verified, and any checks not run or open decisions.

## 9. Definition of Done

A task is done when its approved acceptance criteria are met, the task is checked off, and the required verification for that task has passed. Do not invent or run unrelated tests; if verification was not requested or defined by the task, state that clearly in the completion report. Update the changelog and shared context as described above when applicable.
