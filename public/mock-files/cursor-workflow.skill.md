# Cursor AI Workflow Skill

## When to use
Use this skill whenever you start a feature from a blank file or a vague idea.

## Steps
1. Write a one-paragraph spec with acceptance criteria.
2. Ask the AI to plan files before editing anything.
3. Generate the smallest vertical slice that runs end to end.
4. Add tests and edge cases (empty, loading, error).
5. Review the diff file by file and commit in small chunks.

## Prompt template
```text
You are pair-programming with me. Ask for missing context, propose a 3-step plan,
then implement one step at a time. Keep the diff minimal and explain trade-offs.
```

## Guardrails
- Never paste secrets or API keys into the chat.
- Never accept a refactor you cannot explain in one sentence.
- If the AI loops twice on the same bug, stop and debug it yourself.
